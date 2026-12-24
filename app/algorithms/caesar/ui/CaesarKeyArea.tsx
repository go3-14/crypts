import { useId } from "react";
import { Slider } from "@base-ui/react/slider";
import { caesarEncrypt } from "../../../engine/monoalphabetic";
import { ShiftWheel } from "./ShiftWheel";
import "./shift.css";

// The Caesar key: the shift wheel, the Shift Slider and its step buttons, with the helper line. The
// page passes it to the input panel's key area slot. There is no text key field for this cipher.

const MIN_SHIFT = 0;
const MAX_SHIFT = 25;
// Page Up and Page Down move the shift by this many places (UI-SPEC, Shift wheel rules).
const LARGE_STEP = 5;
// The reference letter for the value text. H becomes K is the working example's starting pair.
const REFERENCE_LETTER = "H";

function letterOfShift(shift: number): string {
  return String.fromCharCode(65 + shift);
}

// The value text the Slider reads: the shift, its letter, and one reference pair.
export function shiftValueText(shift: number): string {
  const pair = caesarEncrypt(REFERENCE_LETTER, shift);
  return `Shift ${shift} (${letterOfShift(shift)}). ${REFERENCE_LETTER} becomes ${pair}.`;
}

function clampShift(value: number): number {
  return Math.min(MAX_SHIFT, Math.max(MIN_SHIFT, value));
}

export function CaesarKeyArea({
  shift,
  onShiftChange,
}: {
  shift: number;
  onShiftChange: (shift: number) => void;
}) {
  const helperId = useId();

  return (
    <div className="caesar-key">
      <ShiftWheel shift={shift} />
      <div className="caesar-key__controls">
        <div className="caesar-key__row">
          <Slider.Root
            className="caesar-key__slider"
            value={shift}
            min={MIN_SHIFT}
            max={MAX_SHIFT}
            step={1}
            largeStep={LARGE_STEP}
            onValueChange={(value) => {
              if (typeof value === "number") {
                onShiftChange(clampShift(value));
              }
            }}
          >
            <Slider.Label className="caesar-key__label">Shift</Slider.Label>
            <Slider.Control className="caesar-key__control">
              <Slider.Track className="caesar-key__track">
                <Slider.Indicator className="caesar-key__indicator" />
                <Slider.Thumb
                  className="caesar-key__thumb"
                  aria-describedby={helperId}
                  getAriaValueText={(_formatted, value) =>
                    shiftValueText(value)
                  }
                />
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
        </div>
        <div className="caesar-key__row">
          <button
            type="button"
            className="caesar-key__step"
            aria-label="Decrease shift"
            onClick={() => onShiftChange(clampShift(shift - 1))}
          >
            −
          </button>
          <button
            type="button"
            className="caesar-key__step"
            aria-label="Increase shift"
            onClick={() => onShiftChange(clampShift(shift + 1))}
          >
            +
          </button>
        </div>
        {/* The Slider already reads this value aloud, so the visible copy is hidden from a screen reader. */}
        <p className="caesar-key__value" aria-hidden="true">
          {shiftValueText(shift)}
        </p>
        <p className="caesar-key__helper" id={helperId}>
          One shift from 0 to 25. Each letter moves this many places.
        </p>
      </div>
    </div>
  );
}
