// The width and order search panel of How it breaks (UI-SPEC section 6, Search). It runs the product's search
// (registry key columnar-transposition/column-anagramming) through the shared runner, shows the reliability for the
// length without naming the hidden width, ranks the widths, checks the top width against the practice keyword, and
// replays the best climbed restart. The learner picks the scorer: quadgrams (the default, with the table) or letter
// pairs (no table). The practice keyword is shown only after a matching check.
import { useEffect, useMemo, useRef, useState } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  AttackRunner,
  type AttackMode,
} from "../../../../ui/attacks/AttackRunner";
import { DemoAnchor } from "../../../../ui/attacks/AttackMap";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import {
  RankedTable,
  type RankedCandidate,
} from "../../../../ui/attacks/RankedTable";
import {
  ReplayPanel,
  type ReplayUnit,
} from "../../../../ui/attacks/ReplayPanel";
import { useAttack, type AttackState } from "../../../../workers/useAttack";
import {
  columnarDecrypt,
  columnarOrderFromKeyword,
} from "../../../../engine/columnar";
import { lettersOf } from "../../../../engine/vigenere";
import { ANALYSIS_CHAR_LIMIT } from "../../../../engine/limits";
import {
  COLUMNAR_CLIMB_RESTARTS,
  columnMove,
  columnSwap,
  keywordForOrder,
  type BestRestart,
  type ColumnarAnagramResult,
  type ColumnarScorer,
  type WidthEntry,
} from "../../attacks/anagramSearch";
import {
  columnarReliabilityCopy,
  columnarScorerComparison,
} from "../../reliability";
import { COLUMNAR_QUADGRAM_META, loadColumnarTable } from "../quadgramTable";
import "./ColumnSearchPanel.css";

// The job's name in the registry, and the seed every run uses, so a run on the same text gives the same result.
const ATTACK = "columnar-transposition/column-anagramming";
const SEARCH_SEED = 2026;
const SHOWN_ROWS = 10;
const PREVIEW_LETTERS = 32;

const MODE_ID = "width-and-order";
const MODES: readonly AttackMode[] = [
  { id: MODE_ID, label: "Widths 2 to 12", controls: null },
];
const REPLAY_UNIT: ReplayUnit = { one: "move", many: "moves" };
// The intro names the restart count from the search, so the copy and the search cannot drift apart. It does not name
// the widest width searched in full: that width is the practice width here, and the intro shows no width before a run.
const INTRO = `The search tries every width from 2 to 12. Up to a fixed width it tries every order. Above that width it climbs with ${COLUMNAR_CLIMB_RESTARTS} restarts. Each climb step moves one column to any place or swaps two columns.`;
const LIMITS =
  "The search does not always find the order, even when the width is known. The reliability note gives both rates for the length you are testing.";
// The two scorers, in the order of the Playfair page's switch. The names and the words for each score are these.
export const SCORER_LABEL: Readonly<Record<ColumnarScorer, string>> = {
  quadgram: "Quadgrams (recommended)",
  digram: "Letter pairs only",
};
const SCORE_NAME: Readonly<Record<ColumnarScorer, string>> = {
  quadgram: "Quadgram",
  digram: "Letter pair",
};
const SCORE_NOTE: Readonly<Record<ColumnarScorer, string>> = {
  quadgram:
    "The quadgram score of the decrypted text. Higher reads more like English. Scores compare readings of the same text only.",
  digram:
    "The letter pair score of the decrypted text. Higher reads more like English. Scores compare readings of the same text only.",
};
const RUNNER_COPY = {
  runLabel: "Run the width and order search",
  progressLabel: "Trying widths and orders",
  resultNoun: "widths and orders",
  emptyHeading: "No search run yet. Press Run to start.",
  emptyBody: "",
};
const RANKED_COPY = {
  keyColumn: "Order",
  matchedLabel: "Matches the practice key",
  noMatchText: () => "",
};

// The key numbers of an order, one per column in column order, as the grid under the columns shows them.
export function keyNumbersOf(order: readonly number[]): string {
  const numbers = new Array<number>(order.length).fill(0);
  order.forEach((column, place) => {
    numbers[column] = place + 1;
  });
  return numbers.join(" ");
}

function sameOrder(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

// The climbed entry with the highest score. Null when no width was climbed.
function bestClimbOf(entries: readonly WidthEntry[]): WidthEntry | null {
  let best: WidthEntry | null = null;
  for (const entry of entries) {
    if (entry.replay === null) continue;
    if (best === null || entry.score > best.score) best = entry;
  }
  return best;
}

// The best restart of the best climb is the replay. Null when no width was climbed.
export function replayOf(entries: readonly WidthEntry[]): BestRestart | null {
  return bestClimbOf(entries)?.replay ?? null;
}

// The sentence above the replay when the top width was tried in full. Such a width has no climb, so the replay is
// the best climb at another width, and the sentence says so. Null when the top width was climbed, or no width was.
export function replayNoteOf(
  entries: readonly WidthEntry[],
  top: WidthEntry | null,
): string | null {
  const best = bestClimbOf(entries);
  if (best === null || top === null || top.replay !== null) return null;
  return `Width ${top.width} was tried in full, so it has no climb to replay. This is the best climb, at width ${best.width}.`;
}

function resultOf(state: AttackState): ColumnarAnagramResult | null {
  return state.status === "done"
    ? (state.result as ColumnarAnagramResult | null)
    : null;
}

export interface ColumnSearchPanelProps {
  // The ciphertext the learner breaks. Its letters are what the search reads.
  ciphertext: string;
  // The hidden practice keyword. Its length is the practice width. It is used for the check only and is shown only
  // after a matching check.
  // The practice keyword, for the check. Null when the break reads the learner's own ciphertext: there is no key to
  // check against, so no check is offered.
  practiceKeyword: string | null;
}

export function ColumnSearchPanel({
  ciphertext,
  practiceKeyword,
}: ColumnSearchPanelProps) {
  const attack = useAttack();
  const { preload, start, cancel, reset, state } = attack;
  const [check, setCheck] = useState<"none" | "match" | "miss">("none");
  const [tableFailed, setTableFailed] = useState(false);
  const [scorer, setScorer] = useState<ColumnarScorer>("quadgram");
  // Counts the Run presses and scorer changes. A table load that ends after a later press or change starts nothing,
  // so an old scorer never runs after the learner has chosen another.
  const launchToken = useRef(0);

  // The search never receives more than ANALYSIS_CHAR_LIMIT letters, whatever the page passes (B-06). The count
  // under the input and the letters the job scores are the same letters.
  const searched = useMemo(
    () => lettersOf(ciphertext).slice(0, ANALYSIS_CHAR_LIMIT),
    [ciphertext],
  );
  const letters = searched.length;
  const practiceOrder = useMemo(
    () =>
      practiceKeyword === null
        ? null
        : columnarOrderFromKeyword(practiceKeyword),
    [practiceKeyword],
  );
  const reliability = useMemo(
    () => columnarReliabilityCopy(letters, scorer),
    [letters, scorer],
  );
  const comparison = useMemo(
    () => columnarScorerComparison(letters),
    [letters],
  );

  // The worker and the table are made before Run is pressed, in an effect and never in render. A table load that
  // ends after the panel has unmounted starts no search (B-15).
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    preload();
    loadColumnarTable().catch(() => setTableFailed(true));
    return () => {
      alive.current = false;
    };
  }, [preload]);

  const result = useMemo(() => resultOf(state), [state]);
  const entries = useMemo(() => result?.entries ?? [], [result]);
  const rows: RankedCandidate[] = entries
    .slice(0, SHOWN_ROWS)
    .map((entry, index) => ({
      rank: index + 1,
      key: keyNumbersOf(entry.order),
      score: entry.score,
      preview: entry.preview.slice(0, PREVIEW_LETTERS),
    }));
  const widthByRank = new Map(
    entries
      .slice(0, SHOWN_ROWS)
      .map((entry, index) => [index + 1, entry.width]),
  );
  const top = result?.top ?? null;
  const replay = useMemo(() => replayOf(entries), [entries]);
  const replayNote = useMemo(() => replayNoteOf(entries, top), [entries, top]);

  function run(): void {
    // A new run clears an earlier check, since the top width may have changed.
    setCheck("none");
    launchToken.current += 1;
    const token = launchToken.current;
    if (scorer === "digram") {
      // Letter pairs need no table, so the run starts at once.
      setTableFailed(false);
      start(ATTACK, {
        ciphertext: searched,
        seed: SEARCH_SEED,
        scorer: "digram",
      });
      return;
    }
    loadColumnarTable()
      .then((binary) => {
        if (!alive.current || token !== launchToken.current) return;
        setTableFailed(false);
        start(ATTACK, {
          ciphertext: searched,
          seed: SEARCH_SEED,
          scorer: "quadgram",
          binary,
          meta: COLUMNAR_QUADGRAM_META,
        });
      })
      .catch(() => {
        if (alive.current && token === launchToken.current) {
          setTableFailed(true);
        }
      });
  }

  function changeScorer(next: ColumnarScorer): void {
    if (next === scorer) return;
    // A setting that changes the result clears the result, the check and any running search (CR-02). A table load
    // still in flight belongs to the old scorer, so its run is dropped.
    launchToken.current += 1;
    setCheck("none");
    reset();
    setScorer(next);
  }

  function checkTop(): void {
    if (top === null || practiceKeyword === null || practiceOrder === null) {
      return;
    }
    const matches =
      top.width === practiceKeyword.length &&
      sameOrder(top.order, practiceOrder);
    setCheck(matches ? "match" : "miss");
  }

  return (
    <div className="columnar-search">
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
      <p className="columnar-search__intro">{INTRO}</p>
      <ReliabilityNote lead={reliability.lead} body={reliability.body} />
      {comparison === null ? null : (
        <p className="columnar-search__compare">{comparison}</p>
      )}
      <DemoAnchor rowIds={["anagram-columns"]}>
        <AttackRunner
          title="Search the widths and orders"
          copy={RUNNER_COPY}
          modes={MODES}
          selectedMode={MODE_ID}
          onModeChange={() => {}}
          runnable={letters > 0 && (scorer === "digram" || !tableFailed)}
          disabledReason={
            scorer === "quadgram" && tableFailed
              ? "The table could not be loaded. Try again."
              : null
          }
          state={state}
          progressUnit="orders tried"
          topResult={rows[0]?.key ?? null}
          onRun={run}
          onCancel={cancel}
          resultCount={result === null ? null : rows.length}
          renderResult={() =>
            result === null ? null : (
              <>
                <RankedTable
                  candidates={rows}
                  matchedRank={null}
                  closestRank={null}
                  closestCorrect={null}
                  keyLength={0}
                  copy={RANKED_COPY}
                  scoreNote={SCORE_NOTE[scorer]}
                  direction="higher"
                  sourceColumn={{
                    label: "Width",
                    value: (candidate) =>
                      String(widthByRank.get(candidate.rank) ?? ""),
                  }}
                  practiceKeyRow={
                    check === "match" ? { rank: 1, revealed: true } : undefined
                  }
                />
                {top !== null && (
                  <p className="columnar-search__result">
                    {`The best reading uses width ${top.width}. Its score is ${top.score.toFixed(1)}.`}
                  </p>
                )}
                <p className="columnar-search__limits">{LIMITS}</p>
                {practiceKeyword !== null && (
                  <div className="columnar-search__check">
                    <button
                      type="button"
                      className="attack-btn attack-btn--secondary"
                      disabled={top === null}
                      onClick={checkTop}
                    >
                      Check the top width
                    </button>
                    {check === "match" && (
                      <p className="columnar-search__message" role="status">
                        {`Matches the practice key. The practice keyword is ${practiceKeyword}.`}
                      </p>
                    )}
                    {check === "miss" && (
                      <p className="columnar-search__message" role="status">
                        This is not the practice key. The key stays hidden.
                      </p>
                    )}
                  </div>
                )}
                {replay !== null && replayNote !== null && (
                  <p className="columnar-search__replay-note">{replayNote}</p>
                )}
                {replay !== null && (
                  <ColumnReplay
                    ciphertext={ciphertext}
                    scorer={scorer}
                    replay={replay}
                    width={
                      entries.find((entry) => entry.replay === replay)?.width ??
                      0
                    }
                  />
                )}
              </>
            )
          }
        />
      </DemoAnchor>
    </div>
  );
}

// The replay of the best restart. Step 0 is the order the restart began with; each later step is one accepted move.
function ColumnReplay({
  ciphertext,
  scorer,
  replay,
  width,
}: {
  ciphertext: string;
  scorer: ColumnarScorer;
  replay: BestRestart;
  width: number;
}) {
  const orders = useMemo(() => {
    const out: number[][] = [replay.start.slice()];
    for (const move of replay.moves) {
      const previous = out[out.length - 1] ?? [];
      out.push(applyMove(previous, move));
    }
    return out;
  }, [replay]);
  const scoreAt = (index: number): number =>
    index === 0
      ? replay.startScore
      : (replay.moves[index - 1]?.score ?? replay.startScore);
  return (
    <ReplayPanel
      intro="Each accepted column move raised the score."
      notes={[
        `Width ${width}, restart ${replay.restart} of ${COLUMNAR_CLIMB_RESTARTS}.`,
      ]}
      unit={REPLAY_UNIT}
      lastIndex={replay.moves.length}
      noteAt={(index) => {
        if (index === 0) return "Start: the order the restart began with.";
        const move = replay.moves[index - 1];
        if (move === undefined) return "";
        const change =
          move.kind === "move"
            ? `Column at place ${move.from + 1} moves to place ${move.to + 1}.`
            : `Columns at places ${move.from + 1} and ${move.to + 1} swap.`;
        return `Move ${index} of ${replay.moves.length}. ${change}`;
      }}
      renderStep={(index) => {
        const order = orders[index] ?? [];
        const reading = columnarDecrypt(ciphertext, keywordForOrder(order));
        return (
          <p className="columnar-search__replay-step">
            <span className="mono">{reading.slice(0, PREVIEW_LETTERS)}</span>{" "}
            {`${SCORE_NAME[scorer]} score ${scoreAt(index).toFixed(1)}.`}
          </p>
        );
      }}
    />
  );
}

// The order after one recorded move, by the same functions the search used to make it.
function applyMove(
  order: readonly number[],
  move: BestRestart["moves"][number],
): number[] {
  return move.kind === "swap"
    ? columnSwap(order, move.from, move.to)
    : columnMove(order, move.from, move.to);
}
