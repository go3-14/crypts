// The attack runner shell. It shows the mode toggle, the run and cancel controls, the progress and
// every state of an attack. It receives the attack state and calls the start and cancel callbacks;
// it does not create workers or timers itself, so the page owns the attack lifecycle.
import type { KeyboardEvent, ReactNode } from "react";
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

const DEFAULT_PROGRESS_LABEL = "Scoring key lengths: 0 of 20";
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
  title?: string;
  modes: readonly AttackMode[];
  selectedMode: string;
  onModeChange: (mode: string) => void;
  runnable: boolean;
  disabledReason: string | null;
  state: AttackState;
  progressLabel?: string | null;
  notice?: string | null;
  // What the progress counts, for the cancelled line: "keys tried", "steps" and so on.
  progressUnit?: string;
  onRun: (mode: string) => void;
  onCancel: () => void;
  renderResult?: (state: AttackState) => ReactNode;
  // Number of candidates shown when the run finished, or null when the page shows none.
  resultCount?: number | null;
  reliability?: ReactNode | null;
  footer?: ReactNode | null;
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

export function AttackRunner({
  title = "Run an attack on this ciphertext",
  modes,
  selectedMode,
  onModeChange,
  runnable,
  disabledReason,
  state,
  progressLabel = null,
  notice = null,
  progressUnit = "steps",
  onRun,
  onCancel,
  renderResult,
  resultCount = null,
  reliability = null,
  footer = null,
}: AttackRunnerProps) {
  const running = state.status === "running";
  const progress = state.progress;
  const done = progress?.done ?? 0;
  const total = progress?.total ?? 0;
  const barWidth = percent(done, total);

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

  return (
    <section className="attack-runner" onKeyDown={handleKeyDown}>
      <h2 className="attack-runner__title">{title}</h2>

      <ToggleGroup
        aria-label="Attack"
        className="attack-toggle"
        value={[selectedMode]}
        onValueChange={handleModeChange}
      >
        {modes.map((mode) => (
          <Toggle key={mode.id} value={mode.id} className="attack-toggle__item">
            {mode.label}
          </Toggle>
        ))}
      </ToggleGroup>

      {activeMode !== undefined && (
        <div className="attack-runner__controls">{activeMode.controls}</div>
      )}

      <div className="attack-runner__row">
        <button
          type="button"
          className="attack-btn"
          disabled={!runnable || running}
          aria-busy={running ? true : undefined}
          onClick={() => onRun(selectedMode)}
        >
          {running ? "Running" : "Run attack"}
        </button>
        {running && (
          <button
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
            {progressLabel ?? progress?.label ?? DEFAULT_PROGRESS_LABEL}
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
            <h3>No attack run yet</h3>
            <p>
              Run the attack to rank candidate keys for this text. Results
              appear here.
            </p>
          </div>
        )}

        {state.status === "done" && (
          <>
            <p className="attack-runner__status">
              {resultCount === null
                ? "Finished."
                : `Finished. ${resultCount} candidates shown.`}
            </p>
            {renderResult?.(state)}
            {reliability}
          </>
        )}

        {state.status === "cancelled" && (
          <>
            <p className="attack-runner__status">
              {`Partial. Cancelled after ${groupThousands(done)} of ${groupThousands(total)} ${progressUnit}.`}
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
            {stoppedCopy(state.message)}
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
