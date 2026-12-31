// The learner changes bits of a ciphertext and watches the decrypted message change. The page passes the decrypt
// function, so the key stays on the page and is never shown here.
import { useId, useState } from "react";
import { flipBit } from "../../attacks/reusedPad";
import { useRovingGrid } from "../views/useRovingGrid";
import { byteString, hexByte } from "./byteText";
import type { FlipCopy } from "./types";
import "../attacks/attacks.css";
import "./reused-pad.css";
import "./bit-flipper.css";

const BITS = [7, 6, 5, 4, 3, 2, 1, 0];
// How many changed bytes the summary spells out.
const LISTED = 4;

export interface BitFlipperProps {
  ciphertext: Uint8Array;
  decrypt: (ciphertext: Uint8Array) => Uint8Array;
  goal?: string;
  copy: FlipCopy;
}

export function BitFlipper(props: BitFlipperProps) {
  // Another ciphertext starts again.
  return (
    <Flipper key={Array.from(props.ciphertext, hexByte).join("")} {...props} />
  );
}

function changeSummary(before: Uint8Array, after: Uint8Array): string {
  const changes = Array.from(after, (byte, i) => ({
    byte,
    i,
    old: before[i] ?? byte,
  })).filter(({ byte, old }) => byte !== old);
  if (changes.length === 0) return "No byte is changed.";
  const listed = changes
    .slice(0, LISTED)
    .map(
      ({ byte, i, old }) =>
        `byte ${i + 1}, from ${byteString([old])} to ${byteString([byte])}`,
    );
  if (changes.length > LISTED) {
    listed.push(`and ${changes.length - LISTED} more`);
  }
  const count =
    changes.length === 1
      ? "1 byte is changed"
      : `${changes.length} bytes are changed`;
  return `${count}: ${listed.join("; ")}.`;
}

function Flipper({ ciphertext, decrypt, goal, copy }: BitFlipperProps) {
  const headingId = useId();
  const [current, setCurrent] = useState(ciphertext);
  const [selected, setSelected] = useState(0);
  const [goalMet, setGoalMet] = useState(false);
  const original = decrypt(ciphertext);
  const decrypted = decrypt(current);
  const grid = useRovingGrid({
    rows: 1,
    cols: current.length,
    current: { row: 0, col: selected },
    onCurrentChange: (_row, col) => setSelected(col),
  });
  const chosen = current[selected];

  function flip(bitIndex: number) {
    const next = flipBit(current, selected, bitIndex);
    setCurrent(next);
    if (goal !== undefined && byteString(decrypt(next)) === goal) {
      setGoalMet(true);
    }
  }

  return (
    <section className="pad-tool" aria-labelledby={headingId}>
      <h3 id={headingId} className="heading pad-tool__heading">
        {copy.heading}
      </h3>
      <p className="pad-tool__text">{copy.intro}</p>
      {copy.goalText !== undefined ? (
        <p className="pad-tool__text">{copy.goalText}</p>
      ) : null}

      <p className="pad-tool__label">Ciphertext bytes</p>
      <div {...grid.frameProps} aria-label="Ciphertext bytes">
        <div role="row" className="pad-flip__bytes mono">
          {Array.from(current, (byte, i) => {
            const changed = byte !== ciphertext[i];
            return (
              <button
                {...grid.cellProps(0, i)}
                key={i}
                type="button"
                aria-label={`Byte ${i + 1}, ${hexByte(byte)}${changed ? ", changed" : ""}`}
                aria-selected={i === selected}
                className={[
                  "pad-flip__byte",
                  changed ? "pad-flip__byte--changed" : "",
                  i === selected ? "pad-flip__byte--selected" : "",
                ].join(" ")}
                onClick={() => setSelected(i)}
              >
                {hexByte(byte)}
              </button>
            );
          })}
        </div>
      </div>

      {chosen !== undefined ? (
        <fieldset className="pad-flip__bits">
          <legend className="pad-tool__label">
            {`Bits of byte ${selected + 1}. Press one to flip it.`}
          </legend>
          {BITS.map((bitIndex) => {
            const value = (chosen >> bitIndex) & 1;
            return (
              <button
                key={bitIndex}
                type="button"
                className="attack-btn attack-btn--secondary mono pad-flip__bit"
                aria-label={`Byte ${selected + 1}, bit ${bitIndex}, value ${value}`}
                onClick={() => flip(bitIndex)}
              >
                {value}
              </button>
            );
          })}
        </fieldset>
      ) : null}

      <p className="pad-tool__reading pad-tool__text" data-testid="decrypted">
        {"Decrypted message: "}
        <span className="mono">{byteString(decrypted)}</span>
      </p>
      <p className="pad-tool__note">{changeSummary(original, decrypted)}</p>
      <p className="pad-tool__status" role="status">
        {goalMet ? copy.goalReached : ""}
      </p>
      <div className="pad-tool__actions">
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          onClick={() => {
            setCurrent(ciphertext);
            setGoalMet(false);
          }}
        >
          Reset
        </button>
      </div>
    </section>
  );
}
