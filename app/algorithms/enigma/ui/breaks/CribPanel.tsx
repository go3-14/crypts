// Crib dragging, by hand (D-03). The learner types a crib, slides it along the ciphertext with the Crib position
// Slider, and marks every position as possible or ruled out. The panel uses the crib engine (cribPositions) for
// every status and count, so no number is typed here. The true position of a crib is never ruled out, because
// a letter never encrypts to itself.
import { useId, useState, type ChangeEvent } from "react";
import { Slider } from "@base-ui/react/slider";
import {
  CRIB_MAX,
  cribPositions,
  type CribPositions,
} from "../../attacks/cribDrag";
import { enigmaLetters } from "../../../../engine/enigma";
import { CribMarks } from "./CribMarks";
import { CribStrip } from "./CribStrip";
import "./CribBreaks.css";

export const DEFAULT_CRIB = "THE";
// Page Up and Page Down move the crib position by this many letters.
const LARGE_STEP = 10;

// The value text the Slider reads, and the visible copy under it. The position is 0-based.
export function cribValueText(position: number, length: number): string {
  return `Crib starts at letter ${position + 1}. It covers letters ${position + 1} to ${position + length}.`;
}

export function clashCountText(clashes: number): string {
  return clashes > 0
    ? `${clashes} clashes here. This position is ruled out.`
    : "No clashes here. This position is possible.";
}

export interface CribPanelProps {
  // The ciphertext the crib slides along. The panel reads its letters only.
  ciphertext: string;
}

export function CribPanel({ ciphertext }: CribPanelProps) {
  const letters = enigmaLetters(ciphertext);
  const [crib, setCrib] = useState(DEFAULT_CRIB);
  const [position, setPosition] = useState(0);
  // The crib and the text the marks were made for. A change to either closes the table.
  const [markedFor, setMarkedFor] = useState<string | null>(null);
  const [markMessage, setMarkMessage] = useState<string | null>(null);
  const idBase = useId();
  const fieldId = `${idBase}-crib`;
  const helperId = `${idBase}-helper`;

  const result: CribPositions = cribPositions(letters, crib);
  const markKey = `${crib}|${letters.length}`;
  const marksOpen = markedFor === markKey;
  // The THE count is the engine's allowed count for the default crib: the places it is still possible.
  const theResult = cribPositions(letters, DEFAULT_CRIB);
  const theCount = theResult.status === "ok" ? theResult.allowed.length : 0;

  function onCribChange(event: ChangeEvent<HTMLInputElement>) {
    setCrib(event.target.value.replace(/[^A-Za-z]/g, "").toUpperCase());
    setMarkMessage(null);
  }

  function onMark() {
    if (result.status !== "ok" || result.length > letters.length) {
      setMarkedFor(null);
      setMarkMessage(
        result.status === "ok"
          ? "The crib is longer than the ciphertext. Shorten the crib."
          : "Enter a crib first. Nothing to mark.",
      );
      return;
    }
    setMarkMessage(null);
    setMarkedFor(markKey);
  }

  return (
    <section
      id="demo-crib-dragging"
      className="crib-panel"
      aria-labelledby={`${idBase}-heading`}
    >
      <h3 id={`${idBase}-heading`} className="heading crib-panel__heading">
        Crib dragging, by hand
      </h3>
      <p className="crib-panel__intro">
        A crib is a word you think is in the message. Slide it along the
        ciphertext. At any position where a crib letter matches the ciphertext
        letter above it, that position is ruled out, because the message letter
        at that position can never be the letter the machine printed.
      </p>

      <div className="crib-panel__field">
        <label htmlFor={fieldId} className="crib-panel__label">
          Crib
        </label>
        <input
          id={fieldId}
          className="crib-panel__input mono"
          type="text"
          value={crib}
          onChange={onCribChange}
          maxLength={CRIB_MAX}
          autoComplete="off"
          spellCheck={false}
          aria-describedby={helperId}
        />
        <p id={helperId} className="crib-panel__helper label-muted">
          {`A word or phrase you expect in the message. The default THE occurs in the practice text at ${theCount} places, and one of them is the true position.`}
        </p>
      </div>

      {result.status === "refused" ? (
        <p className="crib-panel__state label-muted">{result.message}</p>
      ) : result.length > letters.length ? (
        <p className="crib-panel__state label-muted">
          The crib is longer than the ciphertext. Shorten the crib.
        </p>
      ) : (
        <CribPlacement
          letters={letters}
          crib={crib}
          result={result}
          position={position}
          onPosition={setPosition}
        />
      )}

      <div className="crib-panel__actions">
        <button type="button" className="crib-panel__button" onClick={onMark}>
          Mark every position
        </button>
      </div>
      {markMessage !== null ? (
        <p className="crib-panel__state label-muted" role="status">
          {markMessage}
        </p>
      ) : null}
      {marksOpen && result.status === "ok" ? (
        <CribMarks
          total={letters.length - result.length + 1}
          allowed={result.allowed}
          eliminated={result.eliminated}
          onClear={() => setMarkedFor(null)}
        />
      ) : null}
    </section>
  );
}

interface CribPlacementProps {
  letters: string;
  crib: string;
  result: Extract<CribPositions, { status: "ok" }>;
  position: number;
  onPosition: (position: number) => void;
}

// The Slider, the value text, the strip and the position result. Shown only for a crib that fits the text.
function CribPlacement({
  letters,
  crib,
  result,
  position,
  onPosition,
}: CribPlacementProps) {
  const maxPosition = letters.length - result.length;
  const current = Math.min(position, maxPosition);
  const clashes =
    result.eliminated.find((entry) => entry.position === current)?.clashes ?? 0;
  const valueText = cribValueText(current, result.length);

  return (
    <div className="crib-panel__placement">
      <Slider.Root
        className="crib-panel__slider"
        min={0}
        max={maxPosition}
        step={1}
        largeStep={LARGE_STEP}
        value={current}
        onValueChange={(value) => {
          const next = typeof value === "number" ? value : (value[0] ?? 0);
          onPosition(next);
        }}
      >
        <Slider.Label className="crib-panel__label">Crib position</Slider.Label>
        <Slider.Control className="crib-panel__control">
          <Slider.Track className="crib-panel__track">
            <Slider.Indicator className="crib-panel__indicator" />
            <Slider.Thumb
              className="crib-panel__thumb"
              getAriaValueText={(_formatted, value) =>
                cribValueText(value, result.length)
              }
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <p className="crib-panel__value" aria-hidden="true">
        {valueText}
      </p>
      <CribStrip ciphertext={letters} crib={crib} position={current} />
      <p className="crib-panel__result label-muted">
        {clashCountText(clashes)}
      </p>
    </div>
  );
}
