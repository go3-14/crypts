// The attack runner shell. It shows the mode toggle, the run and cancel controls, the progress and
// every state of an attack. It receives the attack state and calls the start and cancel callbacks;
// it does not create workers or timers itself, so the page owns the attack lifecycle.
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { AttackState } from "../../workers/useAttack";
import { Icon } from "../Icon";
import "./attacks.css";

export type AttackMode = {
  id: string;
  label: string;
  controls: ReactNode;
};

// The words the runner shows. An algorithm passes its own; these are neutral defaults.
export type AttackRunnerCopy = {
  // Shown while the run has not reported progress yet.
  progressLabel: string;
  // What a finished run counts, as in "4 candidates shown".
  resultNoun: string;
  // The text under the empty-state heading, before any run.
  emptyBody: string;
  // The empty-state heading. Defaults to "No attack run yet". Empty draws no heading.
  emptyHeading: string;
  // The run button label. Defaults to "Run attack".
  runLabel: string;
  // Words added after the cancelled line, as in "The best square so far is shown.". Empty by default.
  partialNote: string;
};

const DEFAULT_COPY: AttackRunnerCopy = {
  progressLabel: "Working",
  resultNoun: "results",
  emptyBody: "Run the attack to see its results here.",
  emptyHeading: "No attack run yet",
  runLabel: "Run attack",
  partialNote: "",
};
const UNSUPPORTED_COPY =
  "This browser cannot run the attack in the background. The visuals still work.";
const GENERIC_STOP_COPY = "The attack stopped.";

// Thousands separators for counts, as in "1,240 of 4,000". Fixed, so the copy does not depend on locale.
export function groupThousands(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export type AttackRunnerProps = {
  // The heading of the run area. Null draws no heading, for a page that heads the section itself.
  title?: string | null;
  modes: readonly AttackMode[];
  // The accessible name of the mode group. Defaults to "Attack".
  modeLabel?: string;
  selectedMode: string;
  onModeChange: (mode: string) => void;
  runnable: boolean;
  disabledReason: string | null;
  state: AttackState;
  progressLabel?: string | null;
  // The count the bar shows, when the page's own count is the one its text reads (for example one stage of a
  // staged search). Null or absent: the bar reads the state's overall progress.
  barProgress?: { done: number; total: number } | null;
  notice?: string | null;
  // What the progress counts, for the cancelled line: "keys tried", "steps" and so on.
  progressUnit?: string;
  // The key of the top result, read out when the run finishes. Null when there is none.
  topResult?: string | null;
  onRun: (mode: string) => void;
  onCancel: () => void;
  renderResult?: (state: AttackState) => ReactNode;
  // Number of candidates shown when the run finished, or null when the page shows none.
  resultCount?: number | null;
  copy?: Partial<AttackRunnerCopy>;
  reliability?: ReactNode | null;
  footer?: ReactNode | null;
  // The line for a cancelled run. Default: "Partial. Cancelled after {done} of {total} {unit}."
  cancelledText?: (state: AttackState) => string;
  // The line for a failed run, given the worker's message. Default: the stopped copy with a retry sentence.
  stoppedText?: (message: string | null) => string;
};

// The error copy. The hook reports a generic message when the worker itself stops, so that case
// does not repeat the words "The attack stopped" inside the sentence.
export function stoppedCopy(message: string | null): string {
  const reason =
    message === null || message === GENERIC_STOP_COPY
      ? "the worker stopped unexpectedly"
      : message.replace(/\.\s*$/, "");
  return `The attack stopped: ${reason}. Your input is unchanged. Run it again.`;
}

function percent(done: number, total: number): number {
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (done / total) * 100));
}

// The words for the polite announcement of a status change. Lower case "finished" and "failed" keep the
// announcement apart from the visible status line, so a test or a reader can tell them apart.
function announcementFor(
  status: AttackState["status"],
  detail: {
    message: string | null;
    resultCount: number | null;
    resultNoun: string;
    topResult: string | null;
  },
): string {
  if (status === "running") {
    return "Attack started.";
  }
  if (status === "done") {
    const finished =
      detail.resultCount === null
        ? "Attack finished."
        : `Attack finished. ${detail.resultCount} ${detail.resultNoun} shown.`;
    return detail.topResult !== null
      ? `${finished} Top result: ${detail.topResult}.`
      : finished;
  }
  if (status === "cancelled") {
    return "Attack cancelled.";
  }
  if (status === "error") {
    const reason =
      detail.message === null || detail.message === GENERIC_STOP_COPY
        ? "the worker stopped unexpectedly"
        : detail.message.replace(/\.\s*$/, "");
    return `Attack failed: ${reason}.`;
  }
  return "";
}

export function AttackRunner({
  title = "Run an attack",
  copy: copyOverrides = {},
  modes,
  modeLabel = "Attack",
  selectedMode,
  onModeChange,
  runnable,
  disabledReason,
  state,
  progressLabel = null,
  barProgress = null,
  notice = null,
  progressUnit = "steps",
  topResult = null,
  onRun,
  onCancel,
  renderResult,
  resultCount = null,
  reliability = null,
  footer = null,
  cancelledText,
  stoppedText,
}: AttackRunnerProps) {
  const copy: AttackRunnerCopy = { ...DEFAULT_COPY, ...copyOverrides };
  const running = state.status === "running";
  const progress = state.progress;
  const done = progress?.done ?? 0;
  const total = progress?.total ?? 0;
  const bar = barProgress ?? { done, total };
  const barWidth = percent(bar.done, bar.total);

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === "Escape" && running) {
      onCancel();
    }
  }

  function handleModeChange(values: string[]) {
    const next = values[0];
    if (next === undefined) return;
    onModeChange(next);
  }

  const activeMode = modes.find((mode) => mode.id === selectedMode);

  // Focus stays in the run area. Run is disabled while a run goes, so focus moves to Cancel when this
  // learner started the run, and back to Run when it ends (unless the learner has moved elsewhere).
  const sectionRef = useRef<HTMLElement>(null);
  const runRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const launchedHere = useRef(false);
  useEffect(() => {
    if (running) {
      if (launchedHere.current) {
        cancelRef.current?.focus();
      }
      return;
    }
    if (!launchedHere.current) {
      return;
    }
    launchedHere.current = false;
    const active = document.activeElement;
    if (
      active === null ||
      active === document.body ||
      (sectionRef.current?.contains(active) ?? false)
    ) {
      runRef.current?.focus();
    }
  }, [running]);

  // One polite live region for the start, the finish with its top result, a cancel and a failure. The
  // progress ticks are not announced. The text is recomputed only when the status changes, during
  // render, so no state is set from an effect.
  const resultNoun = copy.resultNoun;
  const [announcedStatus, setAnnouncedStatus] = useState(state.status);
  const [announcement, setAnnouncement] = useState("");
  if (announcedStatus !== state.status) {
    setAnnouncedStatus(state.status);
    setAnnouncement(
      announcementFor(state.status, {
        message: state.message,
        resultCount,
        resultNoun,
        topResult,
      }),
    );
  }

  return (
    <section
      ref={sectionRef}
      className="attack-runner"
      onKeyDown={handleKeyDown}
    >
      <output
        className="visually-hidden"
        aria-live="polite"
        data-announce="attack"
      >
        {announcement}
      </output>
      {title === null ? null : (
        <h2 className="attack-runner__title">{title}</h2>
      )}

      {/* One mode leaves nothing to choose, so the choice is drawn only for two or more. */}
      {modes.length > 1 && (
        <ToggleGroup
          aria-label={modeLabel}
          className="attack-toggle"
          value={[selectedMode]}
          onValueChange={handleModeChange}
        >
          {modes.map((mode) => (
            <Toggle
              key={mode.id}
              value={mode.id}
              className="attack-toggle__item"
            >
              {mode.label}
            </Toggle>
          ))}
        </ToggleGroup>
      )}

      {activeMode !== undefined && (
        <div className="attack-runner__controls">{activeMode.controls}</div>
      )}

      <div className="attack-runner__row">
        <button
          ref={runRef}
          type="button"
          className="attack-btn"
          disabled={!runnable || running}
          aria-busy={running ? true : undefined}
          onClick={() => {
            launchedHere.current = true;
            onRun(selectedMode);
          }}
        >
          {running ? "Running" : copy.runLabel}
        </button>
        {running && (
          <button
            ref={cancelRef}
            type="button"
            className="attack-btn attack-btn--secondary"
            onClick={onCancel}
          >
            Cancel attack
          </button>
        )}
        {!runnable && disabledReason !== null && (
          <p className="attack-runner__reason">{disabledReason}</p>
        )}
      </div>

      {running && (
        <div className="attack-runner__progress">
          <p className="attack-runner__label">
            {progressLabel ?? progress?.label ?? copy.progressLabel}
          </p>
          <div
            className="attack-runner__track"
            role="progressbar"
            aria-label="Attack progress"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(barWidth)}
          >
            <div
              className="attack-runner__fill"
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>
      )}

      {notice !== null && (
        <p className="attack-runner__notice" role="status">
          {notice}
        </p>
      )}

      <div className="attack-runner__result">
        {state.status === "idle" && (
          <div className="attack-runner__empty">
            {copy.emptyHeading === "" ? null : <h3>{copy.emptyHeading}</h3>}
            {copy.emptyBody === "" ? null : <p>{copy.emptyBody}</p>}
          </div>
        )}

        {state.status === "done" && (
          <>
            <p className="attack-runner__status">
              {resultCount === null
                ? "Finished."
                : `Finished. ${resultCount} ${copy.resultNoun} shown.`}
            </p>
            {renderResult?.(state)}
            {reliability}
          </>
        )}

        {state.status === "cancelled" && (
          <>
            <p className="attack-runner__status">
              {cancelledText !== undefined
                ? cancelledText(state)
                : `Partial. Cancelled after ${groupThousands(done)} of ${groupThousands(total)} ${progressUnit}.${copy.partialNote === "" ? "" : ` ${copy.partialNote}`}`}
            </p>
            {renderResult?.(state)}
            {reliability}
          </>
        )}

        {state.status === "error" && (
          <p
            className="attack-runner__status attack-runner__danger"
            role="alert"
          >
            {stoppedText !== undefined
              ? stoppedText(state.message)
              : stoppedCopy(state.message)}
          </p>
        )}

        {state.status === "unsupported" && (
          <p
            className="attack-runner__status attack-runner__danger"
            role="alert"
          >
            <Icon name="error" size={16} /> {UNSUPPORTED_COPY}
          </p>
        )}

        {footer}
      </div>
    </section>
  );
}
