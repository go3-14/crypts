// The substitution search controls and status (plan 03-24, UI-SPEC "Search for the key"): the restarts
// field, Run, Cancel, the progress line and the finished, stopped and unavailable states. The run itself
// lives in the page's useSearchRun, so the results panel (plan 03-25) reads the same state. Run never starts
// the search on the main thread: the controller sends it to the worker.
import { useId, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { NumberField } from "@base-ui/react/number-field";
import {
  DEFAULT_RESTARTS,
  MAX_RESTARTS,
  MIN_RESTARTS,
  SEARCH_TEXT_LETTER_LIMIT,
} from "../../../engine/substitution-search";
import {
  isBusy,
  totalSwaps,
  UNAVAILABLE_REASON,
  type SearchRun,
} from "../searchRun";
import {
  percentWords,
  restartStudyRows,
  substitutionReliability,
  substitutionReliabilityCopy,
} from "../reliability";
import { ReliabilityNote } from "../../../ui/attacks/ReliabilityNote";
import "../../../ui/analysis/leak.css";
import "../../../ui/attacks/attacks.css";
import "../page.css";

// The search scores four-letter groups, so a text with fewer letters has nothing to score (plan 03-25). A text
// of four letters or more is never blocked.
const SEARCH_MIN_LETTERS = 4;
const TOO_SHORT_REASON =
  "Run search needs at least four letters in the break text, because the score reads four-letter groups.";

export interface SearchRunnerProps {
  readonly run: SearchRun;
  // The letters in the break text, before the scoring cap. Above the cap the note says so.
  readonly letterCount: number;
  readonly onRun: (restarts: number) => void;
  readonly onStop: () => void;
}

// The line under the progress bar. Its width is the share of restarts finished, so the bar moves in steps and
// never claims a finer progress than the worker has reported.
function barPercent(run: SearchRun): number {
  if (run.status === "finished") return 100;
  if (run.requestedRestarts === 0) return 0;
  return Math.round((run.restarts.length / run.requestedRestarts) * 100);
}

function Progress({ run }: { run: SearchRun }) {
  const percent = barPercent(run);
  return (
    <div
      className="search-runner__bar"
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- the bar is a styled div with its own width
      role="progressbar"
      aria-label="Search progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div
        className="search-runner__bar-fill"
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

function Status({ run }: { run: SearchRun }) {
  if (run.status === "idle") {
    return (
      <div className="search-runner__empty">
        <h4 className="search-runner__heading">No search run yet</h4>
        <p>
          Run the search to climb toward a key that scores well. The curve and
          the best key appear here while it runs.
        </p>
      </div>
    );
  }
  if (run.status === "loading") {
    return (
      <>
        <p>Starting the search.</p>
        <Progress run={run} />
      </>
    );
  }
  if (run.status === "running") {
    const progress = run.progress;
    return (
      <>
        <p>
          {progress === null
            ? "Starting the search."
            : `Restart ${progress.restart} of ${progress.restarts}. Swaps tried: ${progress.swapsDone}.`}
        </p>
        {progress === null ? null : (
          <p>Best score so far: {progress.bestScore.toFixed(1)}.</p>
        )}
        <Progress run={run} />
      </>
    );
  }
  if (run.status === "finished" && run.finished !== null) {
    return (
      <>
        <p>
          {`Finished. ${run.finished.restarts} restarts, ${totalSwaps(run.restarts)} swaps tried.`}
        </p>
        <Progress run={run} />
      </>
    );
  }
  if (run.status === "stopped" || run.status === "error") {
    return (
      <p>
        {`The search stopped: ${run.reason ?? "the search did not finish"}. Your input is unchanged. Run it again.`}
      </p>
    );
  }
  return null;
}

// The restart study: one row per text length and one column per restart count, so the gain from more restarts
// reads across a row.
function RestartStudy() {
  const rows = restartStudyRows();
  const counts = [...new Set(rows.map((row) => row.restarts))];
  const lengths = [...new Set(rows.map((row) => row.letters))];
  return (
    <>
      <p>
        {`Texts recovered, out of the first ${rows[0]?.texts ?? 0} texts behind the note above. More restarts help most when the text is long enough to score well but one climb often gets stuck.`}
      </p>
      <div className="leak-table-wrap">
        <table
          className="leak-table leak-table--compact"
          aria-label="Restart study"
        >
          <thead>
            <tr>
              <th scope="col">Letters</th>
              {counts.map((count) => (
                <th key={count} scope="col">{`${count} restarts`}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lengths.map((letters) => (
              <tr key={letters}>
                <td data-label="Letters">{letters}</td>
                {counts.map((count) => {
                  const row = rows.find(
                    (item) =>
                      item.letters === letters && item.restarts === count,
                  );
                  return (
                    <td key={count} data-label={`${count} restarts`}>
                      {row === undefined
                        ? "Not measured"
                        : `${row.successes} of ${row.texts}, ${percentWords(row.rate)}`}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function SearchRunner({
  run,
  letterCount,
  onRun,
  onStop,
}: SearchRunnerProps) {
  const idBase = useId();
  const [restarts, setRestarts] = useState(DEFAULT_RESTARTS);
  const busy = isBusy(run.status);
  const unavailable = run.status === "unavailable";
  const tooShort = letterCount < SEARCH_MIN_LETTERS;
  const truncated = letterCount > SEARCH_TEXT_LETTER_LIMIT;
  const reasonId = `${idBase}-reason`;
  // Why Run is off, when it is off for a reason the learner can read. The worker reason comes first.
  const reason = unavailable
    ? UNAVAILABLE_REASON
    : tooShort
      ? TOO_SHORT_REASON
      : null;
  // The expected rate for this text and restart count, read from the committed measurement. It never
  // disables Run (CONTEXT D-10).
  const reliability = substitutionReliabilityCopy(
    substitutionReliability(letterCount, restarts),
  );

  return (
    <div className="search-runner">
      <h3 className="leak-part__heading">Search for the key</h3>
      <p>
        The search tries swaps of two cipher letters and keeps each swap that
        makes the text read more like English. It starts from random keys,
        restarts when it stops improving, and keeps the best key. Your locked
        guesses stay fixed.
      </p>
      <p className="label-muted">
        The score is the sum of log10 probabilities of each four-letter group in
        the decrypted text. Higher, meaning less negative, reads more like
        English. Scores compare keys for the same text only.
      </p>
      {truncated ? (
        <p className="search-runner__note">
          {`The search scores the first ${SEARCH_TEXT_LETTER_LIMIT} letters of your text. Your text has ${letterCount} letters. The key it finds is applied to all of them.`}
        </p>
      ) : null}

      <ReliabilityNote lead={reliability.lead} body={reliability.body} />

      <Collapsible.Root className="note">
        <Collapsible.Trigger className="note__trigger">
          What more restarts change
        </Collapsible.Trigger>
        <Collapsible.Panel className="note__body" keepMounted>
          <RestartStudy />
        </Collapsible.Panel>
      </Collapsible.Root>

      <div className="search-runner__controls">
        <div className="number-field">
          <label className="field-label" htmlFor={`${idBase}-restarts`}>
            Restarts
          </label>
          <NumberField.Root
            id={`${idBase}-restarts`}
            value={restarts}
            min={MIN_RESTARTS}
            max={MAX_RESTARTS}
            disabled={busy || unavailable}
            onValueChange={(next) => {
              if (next !== null) {
                setRestarts(
                  Math.min(
                    MAX_RESTARTS,
                    Math.max(MIN_RESTARTS, Math.round(next)),
                  ),
                );
              }
            }}
          >
            <NumberField.Group className="number-field__group">
              <NumberField.Decrement
                className="number-field__step"
                aria-label="Fewer restarts"
              >
                −
              </NumberField.Decrement>
              <NumberField.Input className="number-field__input mono" />
              <NumberField.Increment
                className="number-field__step"
                aria-label="More restarts"
              >
                +
              </NumberField.Increment>
            </NumberField.Group>
          </NumberField.Root>
        </div>
        <button
          type="button"
          className="attack-btn"
          disabled={busy || reason !== null}
          aria-describedby={reason === null ? undefined : reasonId}
          onClick={() => onRun(restarts)}
        >
          {busy ? "Running" : "Run search"}
        </button>
        {busy ? (
          <button
            type="button"
            className="attack-btn attack-btn--secondary"
            onClick={onStop}
          >
            Cancel search
          </button>
        ) : null}
      </div>
      {reason === null ? null : (
        <p id={reasonId} className="search-runner__note">
          {reason}
        </p>
      )}

      <div className="search-runner__status" aria-live="polite">
        <Status run={run} />
      </div>
    </div>
  );
}
