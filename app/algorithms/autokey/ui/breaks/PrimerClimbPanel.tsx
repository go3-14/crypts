// The primer hill climb panel of How it breaks (plan 04-27, UI-SPEC section 1 "Primer hill climb"). It runs the
// registry job autokey/primer-hill-climb in the shared runner, shows the reliability before the run, ranks the
// primers, checks the top primer against the practice primer, and replays the best restart. The practice primer
// is passed only to the check and is never rendered; it appears only after a matching check.
import { useId, useMemo, useState } from "react";
import { NumberField } from "@base-ui/react/number-field";
import {
  AttackRunner,
  type AttackMode,
} from "../../../../ui/attacks/AttackRunner";
import { ReliabilityNote } from "../../../../ui/attacks/ReliabilityNote";
import { ReplayPanel } from "../../../../ui/attacks/ReplayPanel";
import { useAttack, type AttackState } from "../../../../workers/useAttack";
import { lettersOf } from "../../../../engine/vigenere";
import { nearestMeasuredCopy, reliabilityFor } from "../../reliability";
import {
  PRIMER_REPLAY_STEPS,
  PRIMER_RESTARTS,
  PRIMER_PREVIEW_LETTERS,
  type PrimerHillClimbResult,
  type PrimerReplay,
  type PrimerReplayStep,
  type RankedPrimer,
} from "../../attacks/primerHillClimb";
import {
  BELOW_MEASURED_COPY,
  BAND_WORDS,
  MIN_MEASURED_LETTERS,
  NO_RUN_BODY,
  NO_RUN_HEADING,
  RELIABILITY_LEAD,
  TABLE_FAILED_COPY,
  TABLE_LOADING_COPY,
  useQuadgramTable,
} from "./shared";
import "./AutokeyBreaks.css";

// The seed of every climb in the panel, so the same text and length always give the same run.
export const PRIMER_SEED = 2026;
const RANK_LIMIT = 10;
const LENGTH_MIN = 1;
const LENGTH_MAX = 12;
// Five letters: the default for the three attacks, so the practice primer is not given away.
const DEFAULT_ONE_LENGTH = 5;

const ALL = "all";
const ONE = "one";
type LengthMode = typeof ALL | typeof ONE;

// The UI-SPEC copy of this panel. Each sentence is copied word for word.
const TOGGLE_HELPER =
  "Try every length runs one climb for each length from 1 to 12, and ranks all the results together. You do not need to know the length.";
const MATCH_COPY = (primer: string) =>
  `Matches the practice key. The primer is ${primer}.`;
const MISS_COPY = "This is not the practice primer. The key stays hidden.";
const REPLAY_INTRO = "Each accepted letter change raised the score.";
const LENGTH_ERROR = "Enter a primer length from 1 to 12.";
const LIMITS_COPY =
  "The primer hill climb is the first attack on this page. Its rates come from many random samples of the book, and each rate names its length. The word attack depends on the word. The per-chain test is the contrast for short primers: it is toy-only, and its reliability note says how far it works.";

function isValidLength(length: number | null): length is number {
  return (
    length !== null &&
    Number.isInteger(length) &&
    length >= LENGTH_MIN &&
    length <= LENGTH_MAX
  );
}

// The reliability sentence above Run, from the committed file only (lookup in ../../reliability.ts).
export function primerReliabilityBody(
  mode: LengthMode,
  length: number | null,
  letters: number,
): string {
  if (letters < MIN_MEASURED_LETTERS) return BELOW_MEASURED_COPY;
  if (mode === ONE) {
    if (!isValidLength(length)) return LENGTH_ERROR;
    const row = reliabilityFor("primer-hill-climb", length, letters);
    if (
      row.status === "measured" &&
      row.successes !== null &&
      row.texts !== null
    ) {
      return `At ${letters} letters with a primer of ${length} letters, the search found the exact primer in ${row.successes} of ${row.texts} runs, with ${PRIMER_RESTARTS} restarts. ${BAND_WORDS[row.band]}.`;
    }
    return (
      nearestMeasuredCopy("primer-hill-climb", length, letters) ??
      `Not measured for ${letters} letters with a primer of ${length} letters. The search runs anyway.`
    );
  }
  const row = reliabilityFor("primer-hill-climb-try-all", null, letters);
  if (
    row.status === "measured" &&
    row.successes !== null &&
    row.texts !== null
  ) {
    return `At ${letters} letters, with every primer length from 1 to 12, the exact primer was ranked first in ${row.successes} of ${row.texts} runs. ${BAND_WORDS[row.band]}.`;
  }
  return `Not measured for ${letters} letters with every primer length from 1 to 12. The search runs anyway.`;
}

// The result sentence. The next best is left out when there is only one candidate.
export function resultLine(ranked: readonly RankedPrimer[]): string {
  const [first, second] = ranked;
  if (first === undefined) return "";
  const head = `The best primer is ${first.primer}, length ${first.length}. Its score is ${first.score.toFixed(1)}.`;
  if (second === undefined) return head;
  return `${head} The next best is ${second.primer}, with ${second.score.toFixed(1)}.`;
}

// The letters of the primer after the first index changes, so the replay can draw any step.
export function primerAfter(
  start: string,
  steps: readonly PrimerReplayStep[],
  index: number,
): string {
  const letters = start.split("");
  for (let i = 0; i < index; i++) {
    const step = steps[i];
    if (step !== undefined) letters[step.position] = step.letter;
  }
  return letters.join("");
}

function PrimerRanking({ ranked }: { ranked: readonly RankedPrimer[] }) {
  const rows = ranked.slice(0, RANK_LIMIT);
  return (
    <div className="ranked-table-wrap">
      <table className="ranked-table" aria-label="Ranked primers">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">Length</th>
            <th scope="col">Primer</th>
            <th scope="col">
              Score
              <span className="autokey-breaks__colnote">
                Higher is closer to English
              </span>
            </th>
            <th scope="col">Preview</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={row.rank}>
              <td
                data-label="Rank"
                className={index === 0 ? "ranked-table__top" : undefined}
              >
                {row.rank}
                {index === 0 && (
                  <>
                    {" "}
                    <span className="ranked-table__label ranked-table__label--top">
                      Top
                    </span>
                  </>
                )}
              </td>
              <td data-label="Length" className="mono">
                {row.length}
              </td>
              <td data-label="Primer" className="mono role-state-text">
                {row.primer}
              </td>
              <td data-label="Score" className="mono">
                {row.score.toFixed(1)}
              </td>
              <td
                data-label="Preview"
                className="mono autokey-breaks__preview-cell"
              >
                {row.preview.slice(0, PRIMER_PREVIEW_LETTERS)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ReplayPrimer({
  replay,
  index,
}: {
  replay: PrimerReplay;
  index: number;
}) {
  const primer = primerAfter(replay.startPrimer, replay.steps, index);
  const step = index > 0 ? replay.steps[index - 1] : undefined;
  const score = step !== undefined ? step.score : replay.startScore;
  return (
    <div className="autokey-breaks__replay">
      <p
        className="autokey-breaks__letters mono"
        aria-label={`Primer ${primer}`}
      >
        {primer.split("").map((letter, position) => (
          <span
            key={position}
            className={
              step !== undefined && step.position === position
                ? "autokey-breaks__letter autokey-breaks__letter--changed"
                : "autokey-breaks__letter"
            }
          >
            {letter}
          </span>
        ))}
      </p>
      <p className="autokey-breaks__score">Score {score.toFixed(1)}</p>
    </div>
  );
}

export interface PrimerClimbPanelProps {
  readonly ciphertext: string;
  // The practice primer. It is compared with the top primer by the check and is never rendered. Null when
  // the break reads the learner's own ciphertext, so there is no hidden primer and no check.
  readonly practicePrimer: string | null;
}

export function PrimerClimbPanel({
  ciphertext,
  practicePrimer,
}: PrimerClimbPanelProps) {
  const lengthId = useId();
  const letters = useMemo(() => lettersOf(ciphertext).length, [ciphertext]);
  const { table, failed } = useQuadgramTable();
  const { state, start, cancel } = useAttack();
  const [mode, setMode] = useState<LengthMode>(ALL);
  const [oneLength, setOneLength] = useState<number | null>(DEFAULT_ONE_LENGTH);
  const [check, setCheck] = useState<string | null>(null);

  const lengthOk = mode === ALL || isValidLength(oneLength);
  const runnable = table !== null && lengthOk && letters > 0;
  const disabledReason = failed
    ? TABLE_FAILED_COPY
    : table === null
      ? TABLE_LOADING_COPY
      : !lengthOk
        ? LENGTH_ERROR
        : null;

  // The reliability note sits inside the card, above the Run button, under either length choice.
  const reliability = (
    <ReliabilityNote
      lead={RELIABILITY_LEAD}
      body={primerReliabilityBody(
        mode,
        isValidLength(oneLength) ? oneLength : null,
        letters,
      )}
    />
  );

  const modes: AttackMode[] = [
    {
      id: ALL,
      label: "Try every length",
      controls: (
        <>
          <p className="autokey-breaks__helper">{TOGGLE_HELPER}</p>
          {reliability}
        </>
      ),
    },
    {
      id: ONE,
      label: "One length",
      controls: (
        <div className="autokey-breaks__field">
          <label className="autokey-breaks__label" htmlFor={lengthId}>
            Length of the primer
          </label>
          <NumberField.Root
            id={lengthId}
            className="autokey-breaks__number"
            min={LENGTH_MIN}
            max={LENGTH_MAX}
            value={oneLength}
            onValueChange={(value) => setOneLength(value)}
          >
            <NumberField.Decrement
              className="autokey-breaks__step"
              aria-label="Decrease the primer length"
            >
              −
            </NumberField.Decrement>
            <NumberField.Input className="autokey-breaks__input" />
            <NumberField.Increment
              className="autokey-breaks__step"
              aria-label="Increase the primer length"
            >
              +
            </NumberField.Increment>
          </NumberField.Root>
          {reliability}
        </div>
      ),
    },
  ];

  function onRun(selected: string) {
    setCheck(null);
    if (table === null) return;
    const lengths =
      selected === ONE && isValidLength(oneLength) ? [oneLength] : undefined;
    start("autokey/primer-hill-climb", {
      ciphertext,
      seed: PRIMER_SEED,
      binary: table.binary,
      meta: table.meta,
      ...(lengths !== undefined ? { lengths } : {}),
    });
  }

  function renderResult(current: AttackState) {
    const result = current.result as PrimerHillClimbResult | null;
    if (result === null || result === undefined) return null;
    const top = result.ranked[0];
    const replay = result.replay;
    return (
      <>
        <PrimerRanking ranked={result.ranked} />
        <p className="autokey-breaks__result">{resultLine(result.ranked)}</p>
        {practicePrimer !== null && (
          <div className="autokey-breaks__check">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => {
                const matches =
                  lettersOf(result.bestPrimer) === lettersOf(practicePrimer);
                setCheck(matches ? MATCH_COPY(result.bestPrimer) : MISS_COPY);
              }}
            >
              Check the top primer
            </button>
            {check !== null && (
              <p className="autokey-breaks__check-line" role="status">
                {check}
              </p>
            )}
          </div>
        )}
        {top !== undefined && (
          <ReplayPanel
            intro={REPLAY_INTRO}
            notes={[`The best restart, at primer length ${replay.length}.`]}
            notices={
              replay.truncated
                ? [
                    `The log stops at ${PRIMER_REPLAY_STEPS} steps. The restart made ${replay.total} changes in all.`,
                  ]
                : []
            }
            unit={{ one: "change", many: "changes" }}
            lastIndex={replay.steps.length}
            noteAt={(index) =>
              `Primer ${primerAfter(replay.startPrimer, replay.steps, index)} after ${index} of ${replay.steps.length} changes.`
            }
            renderStep={(index) => (
              <ReplayPrimer replay={replay} index={index} />
            )}
            emptyText="No letter change raised the score in the best restart."
          />
        )}
      </>
    );
  }

  const result =
    state.status === "done" || state.status === "cancelled"
      ? (state.result as PrimerHillClimbResult | null)
      : null;
  const resultCount =
    state.status === "done" && result !== null
      ? Math.min(result.ranked.length, RANK_LIMIT)
      : null;

  return (
    <div
      id="demo-primer-hill-climb"
      className="autokey-breaks autokey-breaks--primer"
    >
      <AttackRunner
        title="Primer hill climb"
        modes={modes}
        modeLabel="Primer length"
        selectedMode={mode}
        onModeChange={(next) => setMode(next === ONE ? ONE : ALL)}
        runnable={runnable}
        disabledReason={disabledReason}
        state={state}
        progressUnit="restarts"
        topResult={
          state.status === "done" && result !== null
            ? (result.ranked[0]?.primer ?? null)
            : null
        }
        onRun={onRun}
        onCancel={cancel}
        renderResult={renderResult}
        resultCount={resultCount}
        copy={{
          runLabel: "Run the primer search",
          resultNoun: "primers",
          progressLabel: "Climbing",
          emptyHeading: NO_RUN_HEADING,
          emptyBody: NO_RUN_BODY,
        }}
      />
    </div>
  );
}

// The limits paragraph under the three attacks (UI-SPEC section 1).
export function AutokeyLimits() {
  return <p className="autokey-breaks__limits">{LIMITS_COPY}</p>;
}
