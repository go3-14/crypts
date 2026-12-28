// The Playfair square search (How it breaks, UI-SPEC section 3). The panel shows the scorer choice, the fixed
// budget and the text length the search needs before the run, then runs the annealing search in the attack
// worker through the shared runner. The results are a ranking of squares, a score curve, the best square, a
// check of the top square against the practice key, and a replay of the new bests. The practice key stays out
// of the DOM until a matching check or the page's confirmed give-up.
import { useEffect, useRef, useState } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  PLAYFAIR_SEARCH_LETTER_LIMIT,
  ciphertextCodes,
  playfairIterations,
} from "../../../../engine/playfair-search";
import { playfairDecrypt } from "../../../../engine/playfair";
import {
  AttackRunner,
  groupThousands,
  type AttackMode,
} from "../../../../ui/attacks/AttackRunner";
import {
  RankedTable,
  type RankedCandidate,
} from "../../../../ui/attacks/RankedTable";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import { ReplayPanel } from "../../../../ui/attacks/ReplayPanel";
import { ScoreCurve } from "../../../../ui/analysis/ScoreCurve";
import type { CurveMarker, CurvePoint } from "../../../../ui/analysis/curve";
import { useAttack, type AttackState } from "../../../../workers/useAttack";
import { PLAYFAIR_LETTER_ITERATION_BUDGET } from "../../attacks/budget";
import { isRotatedPracticeSquare } from "../../rotation";
import {
  PLAYFAIR_BEST_LOG_LIMIT,
  type PlayfairSearchResult,
  type PlayfairSnapshot,
} from "../../attacks/searchJob";
import {
  loadPlayfairTable,
  type PlayfairTableBytes,
} from "../../attacks/quadgramTable";
import {
  measuredLengthAtOrBelow,
  minimumMeasuredLength,
  reliabilityFor,
  usuallyWorksFrom,
  type PlayfairScorer,
} from "../../reliability";
import { medianMsAt } from "../../timing";
import { PlayfairSquare } from "../PlayfairSquare";
import "./SquareSearchPanel.css";

// The registry keys the worker runs. The keys are the ones attacks/index.ts registers.
export const PLAYFAIR_ATTACK_KEY: Readonly<Record<PlayfairScorer, string>> = {
  quadgram: "playfair/quadgram-anneal",
  digram: "playfair/letter-pair-scoring",
};

// The seed of every search, so a run and its result do not depend on the visitor.
export const PLAYFAIR_SEARCH_SEED = 2026;
// The text length the budget line names. The seconds come from the same length in timing.json.
export const BUDGET_LINE_LENGTH = 300;
// How many ranked squares the table lists.
const RANKED_LIMIT = 10;
const PREVIEW_LETTERS = 32;

export const SCORER_LABEL: Readonly<Record<PlayfairScorer, string>> = {
  quadgram: "Quadgrams (recommended)",
  digram: "Letter pairs only",
};
export const SCORE_HELPER =
  "Letter pairs only uses the same fixed iteration count as quadgrams, for the same text length. Its rate is shown above the run, and it is measured on that count.";
export const STARTING_COPY =
  "Starting the search. The quadgram table loads first.";
export const EMPTY_HEADING = "No search run yet. Press Run to start.";
export const RUN_LABEL = "Run the square search";
export const PARTIAL_NOTE = "The best square so far is shown.";
export const PRACTICE_MATCH_COPY =
  "Matches the practice key. Two squares that decrypt the same text both count.";
export const PRACTICE_MISS_COPY =
  "This square does not decrypt the practice text. The key stays hidden.";
export const ROTATED_COPY =
  "This square is the practice square with its rows or columns rotated. It decrypts every pair the same way.";
export const CHECK_LABEL = "Check the top square";
export const EXPLANATION_COPY =
  "A square can score well and still differ from the key in a few letters. The check compares decrypted text, not squares.";
export const REPLAY_INTRO =
  "Each new best square raised the score. Steps that lowered the score are not shown.";
export const TABLE_ERROR_COPY =
  "The English score table did not load. Press Run to try again.";
export const CAP_NOTICE = `The log is capped at ${PLAYFAIR_BEST_LOG_LIMIT} new bests, so later bests are not shown.`;
export const ONE_BEST_COPY =
  "There is only one new best, so there is no step to replay.";

const BAND_SENTENCE = {
  "usually-works": "Usually works.",
  marginal: "Marginal.",
  "often-fails": "Often fails.",
  "not-measured": "Not measured.",
} as const;

// Shows the search budget, the time, and the length sentence. The copy is the UI-SPEC copy, with the numbers
// read from the budget and the timing file.
export function budgetLine(): string {
  const iterations = playfairIterations(
    BUDGET_LINE_LENGTH,
    PLAYFAIR_LETTER_ITERATION_BUDGET,
  );
  const ms = medianMsAt(BUDGET_LINE_LENGTH, "quadgram");
  const seconds = ms === null ? "not measured" : (ms / 1000).toFixed(1);
  return `The budget is one fixed number of iterations for each scorer, not a time. At ${BUDGET_LINE_LENGTH} letters the page uses ${groupThousands(iterations)} iterations, which took ${seconds} seconds in the measured browser. Cancel stops it at any point and keeps the best square so far.`;
}

// The length sentence for one scorer. The length is the shortest measured length from which every longer
// measured length reads Usually works.
export function lengthSentence(scorer: PlayfairScorer): string {
  const n = usuallyWorksFrom(scorer, PLAYFAIR_LETTER_ITERATION_BUDGET);
  if (n === null) {
    return "No measured length reads Usually works for this scorer, so the search may not recover the square.";
  }
  return `The search usually recovers the square from ${n} letters, the shortest measured length at which the rate reads Usually works. Shorter text is less reliable, and the note below gives the measured rate.`;
}

// The reliability body for a text of `letters` letters, read from the measured row at or below that length.
export function reliabilityBody(
  scorer: PlayfairScorer,
  letters: number,
): string {
  const budget = PLAYFAIR_LETTER_ITERATION_BUDGET;
  const measured = measuredLengthAtOrBelow(scorer, letters, budget);
  if (measured === null) {
    const minimum = minimumMeasuredLength(scorer, budget) ?? 0;
    return `Not measured below ${minimum} letters. The search runs anyway.`;
  }
  const reading = reliabilityFor(scorer, measured, budget);
  if (
    reading.status !== "measured" ||
    reading.texts === null ||
    reading.successes === null
  ) {
    return `Not measured at ${measured} letters. The search runs anyway.`;
  }
  const counts =
    scorer === "quadgram"
      ? `At ${measured} letters, with quadgram scoring and the fixed budget, the square was recovered in ${reading.successes} of ${reading.texts} runs.`
      : `At ${measured} letters, with letter-pair scoring on the same fixed iteration count, the square was recovered in ${reading.successes} of ${reading.texts} runs.`;
  return `${counts} ${BAND_SENTENCE[reading.band]}`;
}

// Why a run cannot start, or null when it can. The messages match the engine's refusals.
export function disabledReason(ciphertext: string): string | null {
  const codes = ciphertextCodes(ciphertext);
  if (codes.length === 0) return "Enter some ciphertext to break.";
  if (codes.length > PLAYFAIR_SEARCH_LETTER_LIMIT) {
    return `The search takes at most ${PLAYFAIR_SEARCH_LETTER_LIMIT} letters.`;
  }
  if (codes.length % 2 !== 0)
    return "Ciphertext needs an even number of letters.";
  return null;
}

// The square a state shows: the final one when the run finished, or the best so far when it was cancelled.
// Null when there is no square yet.
function snapshotOf(state: AttackState): {
  snapshot: PlayfairSnapshot;
  square: string | null;
  score: number | null;
  done: boolean;
} | null {
  if (state.status === "done") {
    const result = state.result as PlayfairSearchResult;
    return {
      snapshot: result,
      square: result.square,
      score: result.score,
      done: true,
    };
  }
  if (state.status === "cancelled") {
    const snapshot = state.progress?.snapshot as
      PlayfairSnapshot | null | undefined;
    if (snapshot === null || snapshot === undefined) return null;
    const last = snapshot.bests[snapshot.bests.length - 1] ?? null;
    return {
      snapshot,
      square: last?.square ?? null,
      score: last?.score ?? null,
      done: false,
    };
  }
  return null;
}

// Unique squares, best score first, with their decrypts. The final square of a finished run is always among them,
// even when the replay log was capped.
export function rankedSquares(
  ciphertext: string,
  snapshot: PlayfairSnapshot,
  final: { square: string; score: number } | null,
): RankedCandidate[] {
  const pool = snapshot.bests.map((best) => ({
    square: best.square,
    score: best.score,
  }));
  if (final !== null) pool.push(final);
  const seen = new Map<string, number>();
  for (const entry of pool) {
    const previous = seen.get(entry.square);
    if (previous === undefined || entry.score > previous) {
      seen.set(entry.square, entry.score);
    }
  }
  return [...seen.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, RANKED_LIMIT)
    .map(([square, score], index) => ({
      rank: index + 1,
      key: square,
      score,
      preview: playfairDecrypt(ciphertext, square).slice(0, PREVIEW_LETTERS),
    }));
}

export function curveOf(snapshot: PlayfairSnapshot): {
  points: CurvePoint[];
  markers: CurveMarker[];
} {
  const last = snapshot.curve.length - 1;
  const points: CurvePoint[] = snapshot.curve.map((point, index) =>
    index === 0 || index === last
      ? { x: point.x, y: point.y, corner: true }
      : { x: point.x, y: point.y },
  );
  return { points, markers: [{ x: 0, restart: 1 }] };
}

export interface SquareSearchPanelProps {
  // The ciphertext the search breaks. Only its letters count.
  ciphertext: string;
  // The practice keyword, given only when the break uses the practice ciphertext. It is compared, never shown,
  // until a matching check. The page shows it after a confirmed give-up.
  practiceKeyword: string | null;
}

export function SquareSearchPanel({
  ciphertext,
  practiceKeyword,
}: SquareSearchPanelProps) {
  const [scorer, setScorer] = useState<PlayfairScorer>("quadgram");
  const [starting, setStarting] = useState(false);
  const [tableFailed, setTableFailed] = useState(false);
  const [check, setCheck] = useState<"none" | "match" | "miss">("none");
  const attack = useAttack();
  const { state, preload, start, cancel, reset } = attack;
  const tableRef = useRef<PlayfairTableBytes | null>(null);
  const alive = useRef(true);
  // Counts the Run presses and scorer changes. A table load that finishes after a later press or change is stale
  // and starts nothing, so an old scorer never runs after the learner has chosen another (B-04).
  const launchToken = useRef(0);

  // The worker and the quadgram table are made on mount, never during render. Run then starts at once.
  useEffect(() => {
    alive.current = true;
    preload();
    loadPlayfairTable().then(
      (bytes) => {
        tableRef.current = bytes;
      },
      () => {
        setTableFailed(true);
      },
    );
    return () => {
      alive.current = false;
    };
  }, [preload]);

  const letters = ciphertextCodes(ciphertext).length;
  const reason = disabledReason(ciphertext);
  const runnable = reason === null;
  const outcome = snapshotOf(state);
  const snapshot = outcome?.snapshot ?? null;
  const bestSquare = outcome?.square ?? null;
  const rows =
    snapshot === null
      ? []
      : rankedSquares(
          ciphertext,
          snapshot,
          outcome?.done === true &&
            bestSquare !== null &&
            outcome.score !== null
            ? { square: bestSquare, score: outcome.score }
            : null,
        );

  function launch(): void {
    if (!runnable) return;
    setCheck("none");
    launchToken.current += 1;
    const token = launchToken.current;
    const attackKey = PLAYFAIR_ATTACK_KEY[scorer];
    const send = (bytes: PlayfairTableBytes | null) => {
      if (!alive.current || token !== launchToken.current) return;
      const params =
        scorer === "quadgram"
          ? {
              ciphertext,
              seed: PLAYFAIR_SEARCH_SEED,
              scorer: "quadgram",
              binary: bytes?.binary,
              meta: bytes?.meta,
            }
          : { ciphertext, seed: PLAYFAIR_SEARCH_SEED, scorer: "digram" };
      start(attackKey, params);
    };
    if (scorer === "digram" || tableRef.current !== null) {
      send(tableRef.current);
      return;
    }
    setStarting(true);
    setTableFailed(false);
    loadPlayfairTable().then(
      (bytes) => {
        tableRef.current = bytes;
        if (token !== launchToken.current) return;
        setStarting(false);
        send(bytes);
      },
      () => {
        if (token !== launchToken.current) return;
        setStarting(false);
        setTableFailed(true);
      },
    );
  }

  function changeScorer(next: PlayfairScorer): void {
    if (next === scorer) return;
    // A setting that changes the result clears the results and stops a running search (CR-02).
    // A table load still in flight belongs to the old scorer, so its run is dropped and Run is enabled again.
    launchToken.current += 1;
    setStarting(false);
    reset();
    setCheck("none");
    setScorer(next);
  }

  function checkTop(): void {
    if (bestSquare === null || practiceKeyword === null) return;
    const same =
      playfairDecrypt(ciphertext, bestSquare) ===
      playfairDecrypt(ciphertext, practiceKeyword);
    setCheck(same ? "match" : "miss");
  }

  const revealed = practiceKeyword !== null && check === "match";
  // The best square can be the practice square with its rows or columns rotated. It then matches the check
  // and says so, because the learner would otherwise read the match as a coincidence.
  const rotated =
    bestSquare !== null &&
    practiceKeyword !== null &&
    isRotatedPracticeSquare(bestSquare, practiceKeyword);
  const reliability = reliabilityBody(scorer, letters);
  const modes: readonly AttackMode[] = [
    { id: scorer, label: SCORER_LABEL[scorer], controls: null },
  ];
  const notice = starting
    ? STARTING_COPY
    : tableFailed && state.status === "idle"
      ? TABLE_ERROR_COPY
      : null;

  function renderResult(current: AttackState) {
    const found = snapshotOf(current);
    if (found === null) return null;
    const curve = curveOf(found.snapshot);
    const bests = found.snapshot.bests;
    const last = bests.length - 1;
    return (
      <>
        {rows.length > 0 && (
          <RankedTable
            candidates={rows}
            matchedRank={null}
            closestRank={null}
            closestCorrect={null}
            keyLength={0}
            copy={{
              keyColumn: "Square",
              matchedLabel: "Matches the practice key",
              noMatchText: () => "",
            }}
            scoreNote="Higher reads more like English. Scores compare squares for the same text only."
            direction="higher"
          />
        )}
        <ScoreCurve
          points={curve.points}
          markers={curve.markers}
          bestScore={found.score}
          title="Best score by step"
          xLabel="Steps"
          yLabel="Best score so far"
          emptyCopy="The curve appears here once the search has scored a step."
          markerLabel="Restart"
        />
        {bestSquare !== null && (
          <div className="square-search__best">
            <p className="square-search__label">Best square</p>
            <PlayfairSquare square={bestSquare.split("")} />
          </div>
        )}
        {practiceKeyword !== null && (
          <div className="square-search__check">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              disabled={bestSquare === null}
              onClick={checkTop}
            >
              {CHECK_LABEL}
            </button>
            {check === "match" && (
              <p className="square-search__message" role="status">
                {PRACTICE_MATCH_COPY}
              </p>
            )}
            {check === "match" && rotated && (
              <p className="square-search__message" role="status">
                {ROTATED_COPY}
              </p>
            )}
            {check === "miss" && (
              <p className="square-search__message" role="status">
                {PRACTICE_MISS_COPY}
              </p>
            )}
            {revealed && (
              <p className="square-search__message" role="status">
                {`The practice key is ${practiceKeyword}.`}
              </p>
            )}
          </div>
        )}
        <p className="square-search__explain">{EXPLANATION_COPY}</p>
        {bests.length > 0 && (
          <ReplayPanel
            intro={REPLAY_INTRO}
            notices={found.snapshot.bestsCapped ? [CAP_NOTICE] : []}
            unit={{ one: "new best", many: "new bests" }}
            lastIndex={last}
            emptyText={ONE_BEST_COPY}
            noteAt={(index) => {
              const best = bests[index];
              return best === undefined
                ? ""
                : `Best ${index + 1} of ${bests.length}. Score ${best.score.toFixed(2)} after ${best.steps} steps.`;
            }}
            renderStep={(index) => {
              const best = bests[index];
              return best === undefined ? null : (
                <PlayfairSquare square={best.square.split("")} />
              );
            }}
          />
        )}
      </>
    );
  }

  return (
    <div className="square-search">
      <ToggleGroup
        aria-label="Score guesses with"
        className="control-group"
        value={[scorer]}
        onValueChange={(values) => {
          const next = values[0];
          if (next === "quadgram" || next === "digram") changeScorer(next);
        }}
      >
        <Toggle value="quadgram" className="control-group__item">
          {SCORER_LABEL.quadgram}
        </Toggle>
        <Toggle value="digram" className="control-group__item">
          {SCORER_LABEL.digram}
        </Toggle>
      </ToggleGroup>
      <p className="square-search__helper label-muted">{SCORE_HELPER}</p>
      <p className="square-search__budget label-muted">{budgetLine()}</p>
      <p className="square-search__length">{lengthSentence(scorer)}</p>
      <ReliabilityNote lead="Reliability" body={reliability} />
      <AttackRunner
        title={null}
        copy={{
          progressLabel: STARTING_COPY,
          resultNoun: "squares",
          emptyHeading: EMPTY_HEADING,
          emptyBody: "",
          runLabel: RUN_LABEL,
          partialNote: PARTIAL_NOTE,
        }}
        modes={modes}
        selectedMode={scorer}
        onModeChange={() => {}}
        runnable={runnable && !starting}
        disabledReason={reason}
        state={state}
        progressUnit="steps"
        topResult={rows[0]?.key ?? null}
        notice={notice}
        onRun={launch}
        onCancel={cancel}
        renderResult={renderResult}
        resultCount={
          state.status === "done" || state.status === "cancelled"
            ? rows.length
            : null
        }
      />
    </div>
  );
}
