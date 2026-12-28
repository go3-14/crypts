// The rail count field in the input panel (the key area). It is a NumberField labelled "Rails", from 2 to 10,
// with a helper line and the error copy. A value outside the range is shown as typed and is never clamped:
// the page keeps the last valid count for its output.
import { useId } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { RAIL_MAX, RAIL_MIN } from "../../../engine/railfence";
import "./RailKeyArea.css";

export const RAIL_HELPER_COPY =
  "The number of rails. Each rail is one row of the zigzag.";
export const RAIL_RANGE_COPY = "Enter a whole number from 2 to 10.";
export const RAIL_EMPTY_COPY = "Enter a number of rails to encrypt.";

export function isRailValue(value: number | null): value is number {
  return (
    value !== null &&
    Number.isInteger(value) &&
    value >= RAIL_MIN &&
    value <= RAIL_MAX
  );
}

type Props = {
  value: number | null;
  onChange: (value: number | null) => void;
};

export function RailKeyArea({ value, onChange }: Props) {
  const idBase = useId();
  const inputId = `${idBase}-rails`;
  const helperId = `${idBase}-helper`;
  const messageId = `${idBase}-message`;
  const empty = value === null;
  const invalid = value !== null && !isRailValue(value);
  const message = empty ? RAIL_EMPTY_COPY : invalid ? RAIL_RANGE_COPY : null;

  return (
    <div className="rail-key">
      <div className="rail-key__field">
        <label className="rail-key__label" htmlFor={inputId}>
          Rails
        </label>
        <NumberField.Root
          id={inputId}
          className="rail-key__number"
          min={RAIL_MIN}
          max={RAIL_MAX}
          allowOutOfRange
          value={value}
          onValueChange={(next) => onChange(next)}
        >
          <NumberField.Decrement
            className="rail-key__step"
            aria-label="Decrease rails"
          >
            −
          </NumberField.Decrement>
          <NumberField.Input
            className={
              message === null
                ? "rail-key__input"
                : "rail-key__input rail-key__input--invalid"
            }
            aria-invalid={message === null ? undefined : true}
            aria-describedby={
              message === null ? helperId : `${helperId} ${messageId}`
            }
          />
          <NumberField.Increment
            className="rail-key__step"
            aria-label="Increase rails"
          >
            +
          </NumberField.Increment>
        </NumberField.Root>
        <p id={helperId} className="rail-key__helper">
          {RAIL_HELPER_COPY}
        </p>
        {message !== null && (
          <p id={messageId} className="rail-key__message">
            {message}
          </p>
        )}
      </div>
    </div>
  );
}
