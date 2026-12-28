// The Hill key area in the input panel: one NumberField for each entry of the key, arranged as the matrix. The page
// owns the values. A value outside 0 to 25 is shown as typed and is never clamped, and a blank field is not a value.
// The frame takes the danger border when the key has no inverse, and the helper and error lines name the range.
import { NumberField } from "@base-ui/react/number-field";
import type { HillSize } from "../../../engine/hill";
import "./HillKeyArea.css";

export const HILL_RANGE_COPY = "Enter a whole number from 0 to 25.";
export const HILL_HELPER_COPY = "Whole numbers from 0 to 25.";
const MIN = 0;
const MAX = 25;

// The entries of a key as the page holds them: a whole number, or null for a blank field.
export type KeyEntries = (number | null)[][];

// Whether an entry is a whole number from 0 to 25. A blank entry is not.
export function isEntryInRange(value: number | null): value is number {
  return (
    value !== null && Number.isInteger(value) && value >= MIN && value <= MAX
  );
}

export interface HillKeyAreaProps {
  size: HillSize;
  entries: KeyEntries;
  // True when the key has no inverse. The frame then gets the danger border.
  noInverse: boolean;
  onEntryChange: (row: number, column: number, value: number | null) => void;
}

export function HillKeyArea({
  size,
  entries,
  noInverse,
  onEntryChange,
}: HillKeyAreaProps) {
  const rangeInvalid = entries.some((row) =>
    row.some((value) => !isEntryInRange(value)),
  );
  return (
    <div className="hill-key">
      <div
        role="group"
        aria-label={`Key matrix, ${size} by ${size}`}
        className={
          noInverse || rangeInvalid
            ? "hill-key__frame hill-key__frame--invalid"
            : "hill-key__frame"
        }
        style={{ gridTemplateColumns: `repeat(${size}, 72px)` }}
      >
        {entries.map((row, r) =>
          row.map((value, c) => {
            const invalid = !isEntryInRange(value);
            return (
              <NumberField.Root
                key={`${r}-${c}`}
                className="hill-key__number"
                min={MIN}
                max={MAX}
                allowOutOfRange
                value={value}
                onValueChange={(next) => onEntryChange(r, c, next)}
              >
                <NumberField.Input
                  aria-label={`Row ${r + 1}, column ${c + 1}`}
                  aria-invalid={invalid || undefined}
                  className={
                    invalid
                      ? "hill-key__input hill-key__input--invalid"
                      : "hill-key__input"
                  }
                />
              </NumberField.Root>
            );
          }),
        )}
      </div>
      <p className="hill-key__helper">{HILL_HELPER_COPY}</p>
      {rangeInvalid && (
        <p className="hill-key__message hill-key__message--error">
          {HILL_RANGE_COPY}
        </p>
      )}
    </div>
  );
}
