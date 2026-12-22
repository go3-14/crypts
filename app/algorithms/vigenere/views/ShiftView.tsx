import type { Step } from "../../../trace/types";
import { readLetter } from "./TabulaRecta";
import "./views.css";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const COLUMNS = Array.from({ length: 26 }, (_, i) => i);

export interface ShiftViewProps {
  step: Step;
  // The latest letter step at or before the current step, or null before the first letter.
  letterStep: Step | null;
}

// Two rows of 26 letters. The top row is the plaintext alphabet with the current plaintext letter
// outlined. The bottom row is the same alphabet shifted by the key letter, so the letter under the
// outlined column is the ciphertext letter.
export function ShiftView({ step, letterStep }: ShiftViewProps) {
  const reading = readLetter(letterStep);
  if (reading === null) {
    return (
      <section className="shift-view" aria-label="Shift view">
        <p className="shift-view__label">No letter processed yet.</p>
      </section>
    );
  }
  const { keyValue, keyLetter, plainValue } = reading;
  const lastLetter = step !== letterStep;
  const shiftText = `shift ${keyValue} (${keyLetter})`;
  const label = lastLetter
    ? `Last letter: ${shiftText}.`
    : `Shift ${keyValue} (${keyLetter}). Intermediate value: ${keyValue}.`;

  return (
    <section className="shift-view" aria-label="Shift view">
      <div
        className="shift-view__row shift-view__row--plain"
        aria-hidden="true"
      >
        {COLUMNS.map((col) => (
          <span
            key={`plain-${col}`}
            className={
              col === plainValue
                ? "shift-view__cell shift-view__cell--current shift-view__cell--plain"
                : "shift-view__cell"
            }
          >
            {LETTERS.charAt(col)}
          </span>
        ))}
      </div>
      <div
        className="shift-view__row shift-view__row--cipher"
        aria-hidden="true"
      >
        {COLUMNS.map((col) => (
          <span
            key={`cipher-${col}`}
            className={
              col === plainValue
                ? "shift-view__cell shift-view__cell--current shift-view__cell--cipher"
                : "shift-view__cell"
            }
          >
            {LETTERS.charAt((col + keyValue) % 26)}
          </span>
        ))}
      </div>
      <p className="shift-view__label">
        <span className="shift-view__marker" aria-hidden="true">
          {"\u25A1"}
        </span>
        {label}
      </p>
    </section>
  );
}
