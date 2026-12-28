// The hand rail count field (How it breaks, item 2). The learner types a rail count from 2 to 10, and the
// page shows what the ciphertext reads as with that count. The page does not mark the result, the learner
// judges it. A value outside 2 to 10 is shown as typed, is never clamped, and shows no result.
import { useId } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { RAIL_MAX, RAIL_MIN, railDecrypt } from "../../../../engine/railfence";
import "./RailBreaks.css";

export const HAND_RANGE_COPY = "Enter a whole number from 2 to 10.";
export const PREVIEW_LETTERS = 32;

// A value the engine accepts: a whole number from RAIL_MIN to RAIL_MAX.
export function isHandRailCount(value: number | null): value is number {
  return (
    value !== null &&
    Number.isInteger(value) &&
    value >= RAIL_MIN &&
    value <= RAIL_MAX
  );
}

// The first letters of the text read with the count. Only called with a valid count.
export function handPreview(ciphertext: string, rails: number): string {
  return railDecrypt(ciphertext, rails).slice(0, PREVIEW_LETTERS);
}

type Props = {
  // The ciphertext the break works on.
  ciphertext: string;
  // The count the learner typed. Null when the field is blank.
  rails: number | null;
  onRailsChange: (value: number | null) => void;
};

export function HandRail({ ciphertext, rails, onRailsChange }: Props) {
  const idBase = useId();
  const inputId = `${idBase}-rails`;
  const messageId = `${idBase}-message`;
  const valid = isHandRailCount(rails);
  const invalid = rails !== null && !valid;

  return (
    <div className="rail-hand">
      <div className="rail-hand__field">
        <label className="rail-hand__label" htmlFor={inputId}>
          Try a rail count
        </label>
        <NumberField.Root
          id={inputId}
          className="rail-hand__number"
          min={RAIL_MIN}
          max={RAIL_MAX}
          allowOutOfRange
          value={rails}
          onValueChange={(value) => onRailsChange(value)}
        >
          <NumberField.Decrement
            className="rail-hand__step"
            aria-label="Decrease rail count"
          >
            −
          </NumberField.Decrement>
          <NumberField.Input
            className={
              invalid
                ? "rail-hand__input rail-hand__input--invalid"
                : "rail-hand__input"
            }
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? messageId : undefined}
          />
          <NumberField.Increment
            className="rail-hand__step"
            aria-label="Increase rail count"
          >
            +
          </NumberField.Increment>
        </NumberField.Root>
        {invalid && (
          <p id={messageId} className="rail-hand__message">
            {HAND_RANGE_COPY}
          </p>
        )}
      </div>
      {valid && (
        <p className="rail-hand__result">
          With {rails} rails the text reads:{" "}
          <span className="mono rail-hand__preview">
            {handPreview(ciphertext, rails)}
          </span>
          .
        </p>
      )}
    </div>
  );
}
