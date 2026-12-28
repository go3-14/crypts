// The staged ciphertext-only search (How it breaks, D-04 and D-05). Stage 1 finds the rotor order and start
// positions; stage 2 climbs up to 4 plugboard pairs. Each stage shows its own result, and the limits come from the
// committed reliability and timing files. The run goes through the shared attack hook to the registry key
// enigma/staged-search, so the search runs in a worker and can be cancelled. The page owns the break source and
// passes in the practice settings, which the check uses and which never reach the DOM before a match or a
// confirmed give-up.
import { useEffect, useId, useRef, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { NumberField } from "@base-ui/react/number-field";
import { formatEnigmaKeyForm } from "../../keyForm";
import type { EnigmaSettings } from "../../../../engine/enigma";
import { useAttack } from "../../../../workers/useAttack";
import {
  AttackRunner,
  type AttackMode,
} from "../../../../ui/attacks/AttackRunner";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import { ReplayPanel } from "../../../../ui/attacks/ReplayPanel";
import { ScoreCurve } from "../../../../ui/analysis/ScoreCurve";
import type { BreakSourceValue } from "../../../../ui/attacks/BreakSource";
import {
  ENIGMA_QUADGRAM_META,
  loadEnigmaQuadgramBinary,
} from "../../attacks/quadgramTable";
import type {
  EnigmaRestartScore,
  EnigmaSearchRefusal,
  EnigmaSearchResult,
} from "../../attacks/stageSearch";
import { StageOneTable } from "./StageTables";
import { stageOf } from "./stageSnapshot";
import {
  CAP_INVALID,
  CHECK_LABEL,
  CHECK_MATCH,
  CHECK_MISS,
  INTRO,
  LIMITS_HEADING,
  NO_RUN,
  PLUG_CAP_DEFAULT,
  PLUG_CAP_MAX,
  PLUG_FIELD_LABEL,
  PREVIEW_PREFIX,
  REPLAY_INTRO,
  RINGS_NOTE,
  RUN_LABEL,
  SEARCH_SEED,
  STAGE_ONE_HEADING,
  STAGE_ONE_RUNNING,
  STAGE_TWO_HEADING,
  STAGE_TWO_INTRO,
  STAGE_TWO_NOT_STARTED,
  capInputLine,
  cancelledText,
  curveOf,
  limitSentences,
  matchesPractice,
  previewOfBest,
  reliabilityNote,
  replayBoardText,
  stageBarOf,
  stageOneIntro,
  stageOneProgress,
  stageOneResult,
  stageTwoProgress,
  stageTwoResult,
  stageTwoTried,
  STAGE_ONE_ORDERS,
  stoppedText,
} from "./stagedView";
import "./StagedSearchPanel.css";

export const STAGED_ATTACK_KEY = "enigma/staged-search";
// Shown when the quadgram table cannot be fetched. The learner presses Run again to retry.
export const LOAD_FAILED_COPY =
  "The English score table did not load. Press Run to try again.";

export interface StagedSearchPanelProps {
  // The ciphertext the break works on: the practice text, or the learner's input.
  ciphertext: string;
  source: BreakSourceValue;
  // The number of plugboard pairs in the learner's own settings, for the input cap line.
  inputPairs: number;
  // The hidden practice settings. Read only by the check and the reveal.
  practice: EnigmaSettings;
  // True after the learner confirms the give-up on the page.
  givenUp: boolean;
}

type CheckState = "match" | "miss" | null;

// The number entered in the plugboard field, when it is a whole number from 0 to 4; null otherwise.
export function capOf(value: number | null): number | null {
  if (value === null || !Number.isInteger(value)) return null;
  if (value < 0 || value > PLUG_CAP_MAX) return null;
  return value;
}

export function StagedSearchPanel({
  ciphertext,
  source,
  inputPairs,
  practice,
  givenUp,
}: StagedSearchPanelProps) {
  const idBase = useId();
  const attack = useAttack();
  const state = attack.state;
  const letters = ciphertext.replace(/[^A-Za-z]/g, "").toUpperCase();
  const [capField, setCapField] = useState<number | null>(PLUG_CAP_DEFAULT);
  const cap = capOf(capField);
  const [check, setCheck] = useState<CheckState>(null);
  const [restarts, setRestarts] = useState<EnigmaRestartScore[]>([]);
  // The learner's choice of the Limits panel. Until they choose, it opens once a search has finished.
  const [limitsChoice, setLimitsChoice] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  // False after unmount. The table fetch is async, so a run that resolves after the learner edited the text must
  // not start a worker that nothing will terminate.
  const mountedRef = useRef(false);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const snapshot = stageOf(state.progress?.snapshot ?? null);
  const finished =
    state.status === "done" && state.result !== null
      ? (state.result as EnigmaSearchResult | EnigmaSearchRefusal)
      : null;
  const result =
    finished !== null && finished.status === "done" ? finished : null;
  const refusal =
    finished !== null && finished.status === "refused" ? finished : null;

  // The live restarts of stage 2. Each progress event for a restart adds one point to the curve.
  useEffect(() => {
    const entry = state.progress?.snapshot as
      | {
          stage?: number;
          candidate?: number;
          restart?: number;
          bestScore?: number;
        }
      | undefined;
    if (
      entry === undefined ||
      entry.stage !== 2 ||
      entry.candidate === undefined ||
      entry.restart === undefined
    ) {
      return;
    }
    const next: EnigmaRestartScore = {
      candidate: entry.candidate,
      restart: entry.restart,
      score: entry.bestScore ?? 0,
    };
    setRestarts((previous) => [...previous, next]);
  }, [state.progress]);

  const reading = reliabilityNote(letters.length);
  const runnable = letters.length > 0 && cap !== null && !loading;
  const disabledReason =
    letters.length === 0
      ? "Enter ciphertext first. Nothing to search."
      : cap === null
        ? CAP_INVALID
        : null;

  const curveSource: readonly EnigmaRestartScore[] =
    result !== null ? result.restarts : restarts;
  const curve = curveOf(curveSource);
  // The stage 2 count is read from the latest snapshot, so the text and the bar count the same candidates.
  const tried = stageTwoTried(snapshot);
  const stageTwoRunning = state.status === "running" && snapshot?.stage === 2;
  // The give-up reveals the practice key and its preview only for the practice text. On the learner's own text the
  // practice key means nothing, so the give-up never shows it there.
  const givenUpHere = givenUp && source === "practice";
  const revealed = check === "match" || givenUpHere;
  // The preview decrypts with the pairs the search found, so it is the text the search actually recovered.
  const preview = result !== null ? previewOfBest(letters, result.best) : null;

  async function onRun() {
    if (!runnable || cap === null) return;
    setCheck(null);
    setRestarts([]);
    setLoadFailed(false);
    setLoading(true);
    let binary: Uint8Array;
    try {
      binary = await loadEnigmaQuadgramBinary();
    } catch {
      if (mountedRef.current) {
        setLoading(false);
        setLoadFailed(true);
      }
      return;
    }
    if (!mountedRef.current) return;
    setLoading(false);
    attack.start(STAGED_ATTACK_KEY, {
      ciphertext: letters,
      seed: SEARCH_SEED,
      binary,
      meta: ENIGMA_QUADGRAM_META,
      cap,
    });
  }

  const modes: AttackMode[] = [
    {
      id: "staged",
      label: "Staged search",
      controls: (
        <>
          <div className="staged__cap">
            <label className="field-label" htmlFor={`${idBase}-plug`}>
              {PLUG_FIELD_LABEL}
            </label>
            <NumberField.Root
              id={`${idBase}-plug`}
              value={capField}
              min={0}
              max={PLUG_CAP_MAX}
              disabled={loading || state.status === "running"}
              onValueChange={(next) => setCapField(next)}
            >
              <NumberField.Group className="number-field__group">
                <NumberField.Decrement
                  className="number-field__step"
                  aria-label="Fewer pairs"
                >
                  −
                </NumberField.Decrement>
                <NumberField.Input className="number-field__input mono" />
                <NumberField.Increment
                  className="number-field__step"
                  aria-label="More pairs"
                >
                  +
                </NumberField.Increment>
              </NumberField.Group>
            </NumberField.Root>
          </div>
          <p className="staged__rings label-muted">{RINGS_NOTE}</p>
          <ReliabilityNote lead={reading.lead} body={reading.body} />
        </>
      ),
    },
  ];

  const progressLabel =
    state.status === "running"
      ? snapshot?.stage === 2
        ? stageTwoProgress(tried)
        : snapshot?.stage === 1
          ? stageOneProgress(snapshot.orderIndex ?? 0)
          : STAGE_ONE_RUNNING
      : null;
  // The bar counts the stage the text names: rotor orders in stage 1, candidates in stage 2.
  const barProgress = state.status === "running" ? stageBarOf(snapshot) : null;

  return (
    <section
      id="demo-staged-search"
      className="staged"
      aria-labelledby={`${idBase}-heading`}
    >
      <h3 id={`${idBase}-heading`} className="heading staged__heading">
        Staged ciphertext-only search
      </h3>
      <p className="staged__intro">{INTRO}</p>
      {source === "input" && inputPairs > PLUG_CAP_MAX ? (
        <p className="staged__cap-line label-muted">
          {capInputLine(inputPairs)}
        </p>
      ) : null}

      <AttackRunner
        title={null}
        modes={modes}
        selectedMode="staged"
        onModeChange={() => {}}
        runnable={runnable}
        disabledReason={loadFailed ? LOAD_FAILED_COPY : disabledReason}
        state={state}
        progressLabel={progressLabel}
        barProgress={barProgress}
        progressUnit="orders"
        copy={{
          runLabel: RUN_LABEL,
          emptyHeading: "",
          emptyBody: NO_RUN,
          resultNoun: "candidates",
        }}
        cancelledText={(current) => {
          const at = stageOf(current.progress?.snapshot ?? null);
          // Stage 2 reports its candidates after the stage 1 orders, so its count is added on from the orders.
          return at?.stage === 2
            ? cancelledText(2, STAGE_ONE_ORDERS + stageTwoTried(at))
            : cancelledText(1, current.progress?.done ?? 0);
        }}
        stoppedText={stoppedText}
        resultCount={result !== null ? result.candidates.length : null}
        onRun={() => {
          void onRun();
        }}
        onCancel={() => attack.cancel()}
      />

      {refusal !== null ? (
        <p className="staged__refusal label-muted">{refusal.message}</p>
      ) : null}

      <section className="staged__stage" aria-labelledby={`${idBase}-stage1`}>
        <h4 id={`${idBase}-stage1`} className="heading staged__stage-heading">
          {STAGE_ONE_HEADING}
        </h4>
        <p className="staged__stage-intro">{stageOneIntro()}</p>
        {result !== null ? (
          <>
            <p className="staged__result">
              {stageOneResult(result.candidates)}
            </p>
            <StageOneTable letters={letters} candidates={result.candidates} />
          </>
        ) : null}
      </section>

      <section className="staged__stage" aria-labelledby={`${idBase}-stage2`}>
        <h4 id={`${idBase}-stage2`} className="heading staged__stage-heading">
          {STAGE_TWO_HEADING}
        </h4>
        <p className="staged__stage-intro">{STAGE_TWO_INTRO}</p>
        {result === null && !stageTwoRunning ? (
          <p className="staged__progress label-muted">
            {STAGE_TWO_NOT_STARTED}
          </p>
        ) : null}
        {stageTwoRunning ? (
          <p className="staged__progress">{stageTwoProgress(tried)}</p>
        ) : null}
        {curve.points.length > 0 ? (
          <ScoreCurve
            points={curve.points}
            markers={curve.markers}
            bestScore={curve.bestScore}
            title="Score by restart"
            xLabel="Restarts run"
            markerLabel="Candidate"
          />
        ) : null}
        {result !== null ? (
          <p className="staged__result">{stageTwoResult(result)}</p>
        ) : null}
      </section>

      {revealed && preview !== null ? (
        <p className="staged__preview">
          {PREVIEW_PREFIX} <span className="mono">{preview}</span>.
        </p>
      ) : null}
      {givenUpHere ? (
        <p className="staged__reveal">
          {`The practice key is ${formatEnigmaKeyForm(practice)}.`}
        </p>
      ) : null}

      {result !== null && source === "practice" ? (
        <div className="staged__check">
          <button
            type="button"
            className="attack-btn attack-btn--secondary"
            onClick={() =>
              setCheck(
                matchesPractice(result.best, practice) ? "match" : "miss",
              )
            }
          >
            {CHECK_LABEL}
          </button>
          {check === "match" ? (
            <p className="staged__check-result">
              {`${CHECK_MATCH} The practice key is ${formatEnigmaKeyForm(practice)}.`}
            </p>
          ) : null}
          {check === "miss" ? (
            <p className="staged__check-result">{CHECK_MISS}</p>
          ) : null}
        </div>
      ) : null}

      {result !== null && result.replay.length > 1 ? (
        <ReplayPanel
          intro={REPLAY_INTRO}
          unit={{ one: "board", many: "boards" }}
          lastIndex={result.replay.length - 1}
          noteAt={(index) =>
            `Board ${index + 1} of ${result.replay.length}: ${result.replay[index]?.pairs || "no pairs"}.`
          }
          renderStep={(index) => {
            const board = result.replay[index];
            if (board === undefined) return null;
            return (
              <p className="staged__board mono">
                {replayBoardText(index, board)}
              </p>
            );
          }}
        />
      ) : null}

      <div className="notes">
        <Collapsible.Root
          open={limitsChoice ?? result !== null}
          onOpenChange={(open) => setLimitsChoice(open)}
          className="note staged__limits"
        >
          <Collapsible.Trigger className="note__trigger">
            {LIMITS_HEADING}
          </Collapsible.Trigger>
          <Collapsible.Panel className="note__body" keepMounted>
            <ul className="staged__limits-list">
              {limitSentences().map((sentence) => (
                <li key={sentence}>{sentence}</li>
              ))}
            </ul>
          </Collapsible.Panel>
        </Collapsible.Root>
      </div>
    </section>
  );
}
