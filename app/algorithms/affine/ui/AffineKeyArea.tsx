import { useId } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { Icon } from "../../../ui/Icon";
import "./affine-key.css";

// The affine key area: the fields a and b, each 0 to 25, with the helper line and the message for each
// field. The page owns the values. A value outside the range is shown as typed and is never clamped
// (UI-SPEC C31). The messages come from the copy in the UI-SPEC affine section.

export const RANGE_COPY = "Enter a whole number from 0 to 25.";
export const HELPER_COPY =
  "a must have no common factor with 26. Valid values are 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25.";
const VALID_A_COPY = "Valid: a has no common factor with 26.";
const MIN = 0;
const MAX = 25;

// Whether a typed value is a whole number from 0 to 25. A blank field is not a value.
export function isInRange(value: number | null): value is number {
  return (
    value !== null && Number.isInteger(value) && value >= MIN && value <= MAX
  );
}

function gcd(x: number, y: number): number {
  let a = Math.abs(x);
  let b = Math.abs(y);
  while (b !== 0) {
    const rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

export type FieldState =
  | { status: "range"; message: string }
  | { status: "factor"; message: string }
  | { status: "valid"; message: string }
  | { status: "ok"; message: null };

// The state of the field a. An a that is in range but shares a factor with 26 is named, and the page
// draws the collisions for it. Only a valid a gets the valid line.
export function multiplierState(a: number | null): FieldState {
  if (!isInRange(a)) {
    return { status: "range", message: RANGE_COPY };
  }
  if (gcd(a, 26) !== 1) {
    return {
      status: "factor",
      message: `a = ${a} is not valid. a must have no common factor with 26. The picture shows what goes wrong, and no ciphertext is made with this key.`,
    };
  }
  return { status: "valid", message: VALID_A_COPY };
}

// The state of the field b. b has no factor rule, so only the range can refuse it.
export function shiftState(b: number | null): FieldState {
  if (!isInRange(b)) {
    return { status: "range", message: RANGE_COPY };
  }
  return { status: "ok", message: null };
}

function FieldMessage({ id, state }: { id: string; state: FieldState }) {
  if (state.message === null) return null;
  const isError = state.status === "range" || state.status === "factor";
  return (
    <p
      id={id}
      className={
        isError
          ? "affine-key__message affine-key__message--error"
          : "affine-key__message"
      }
    >
      {isError && <Icon name="error" size={16} />}
      {state.message}
    </p>
  );
}

export function AffineKeyArea({
  a,
  b,
  onAChange,
  onBChange,
}: {
  a: number | null;
  b: number | null;
  onAChange: (value: number | null) => void;
  onBChange: (value: number | null) => void;
}) {
  const idBase = useId();
  const aId = `${idBase}-a`;
  const bId = `${idBase}-b`;
  const helperId = `${idBase}-helper`;
  const aMessageId = `${idBase}-a-message`;
  const bMessageId = `${idBase}-b-message`;
  const aState = multiplierState(a);
  const bState = shiftState(b);
  const aInvalid = aState.status === "range" || aState.status === "factor";
  const bInvalid = bState.status === "range";

  return (
    <div className="affine-key">
      <div className="affine-key__fields">
        <div className="affine-key__field">
          <label className="affine-key__label" htmlFor={aId}>
            a (multiplier)
          </label>
          <NumberField.Root
            className="affine-key__number"
            min={MIN}
            max={MAX}
            allowOutOfRange
            value={a}
            onValueChange={(value) => onAChange(value)}
          >
            <NumberField.Decrement
              className="affine-key__step"
              aria-label="Decrease a"
            >
              −
            </NumberField.Decrement>
            <NumberField.Input
              id={aId}
              className={
                aInvalid
                  ? "affine-key__input affine-key__input--invalid"
                  : "affine-key__input"
              }
              aria-invalid={aInvalid || undefined}
              aria-describedby={[helperId, aState.message ? aMessageId : null]
                .filter((x): x is string => x !== null)
                .join(" ")}
            />
            <NumberField.Increment
              className="affine-key__step"
              aria-label="Increase a"
            >
              +
            </NumberField.Increment>
          </NumberField.Root>
        </div>
        <div className="affine-key__field">
          <label className="affine-key__label" htmlFor={bId}>
            b (shift)
          </label>
          <NumberField.Root
            className="affine-key__number"
            min={MIN}
            max={MAX}
            allowOutOfRange
            value={b}
            onValueChange={(value) => onBChange(value)}
          >
            <NumberField.Decrement
              className="affine-key__step"
              aria-label="Decrease b"
            >
              −
            </NumberField.Decrement>
            <NumberField.Input
              id={bId}
              className={
                bInvalid
                  ? "affine-key__input affine-key__input--invalid"
                  : "affine-key__input"
              }
              aria-invalid={bInvalid || undefined}
              aria-describedby={bState.message ? bMessageId : undefined}
            />
            <NumberField.Increment
              className="affine-key__step"
              aria-label="Increase b"
            >
              +
            </NumberField.Increment>
          </NumberField.Root>
        </div>
      </div>
      <p id={helperId} className="affine-key__helper">
        {HELPER_COPY}
      </p>
      <FieldMessage id={aMessageId} state={aState} />
      <FieldMessage id={bMessageId} state={bState} />
    </div>
  );
}
