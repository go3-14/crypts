// The bytes around the crib in three aligned rows: the XOR of the two ciphertexts, the crib, and what the other
// message would say. It scrolls inside its own box.
import { useLayoutEffect, useRef } from "react";
import { byteCell, byteName, hexByte } from "./byteText";

// How many XOR bytes are shown on each side of the crib.
const SIDE = 8;

export interface ByteStripProps {
  xor: Uint8Array;
  crib: Uint8Array;
  revealed: Uint8Array;
  position: number;
}

export function ByteStrip({ xor, crib, revealed, position }: ByteStripProps) {
  const from = Math.max(0, position - SIDE);
  const to = Math.min(xor.length, position + crib.length + SIDE);
  const boxRef = useRef<HTMLDivElement>(null);

  // On a narrow screen the rows are wider than the box. Each move brings the start of the crib back into view,
  // just after the row names. Only this box scrolls, never the page.
  useLayoutEffect(() => {
    const box = boxRef.current;
    const cell = box?.querySelector<HTMLElement>(".pad-strip__cell--crib");
    const name = box?.querySelector("th");
    if (!box || !cell || !name) return;
    box.scrollLeft +=
      cell.getBoundingClientRect().left -
      box.getBoundingClientRect().left -
      name.offsetWidth -
      cell.offsetWidth;
  }, [position, crib.length]);

  const columns = Array.from({ length: to - from }, (_, i) => from + i);

  const textRow = (name: string, bytes: Uint8Array, role: string) => (
    <tr>
      <th scope="row">{name}</th>
      {columns.map((column) => {
        const byte = bytes[column - position];
        return byte === undefined ? (
          <td key={column} />
        ) : (
          <td
            key={column}
            aria-label={byteName(byte)}
            className={`pad-strip__cell pad-strip__cell--${role}`}
          >
            {byteCell(byte)}
          </td>
        );
      })}
    </tr>
  );

  return (
    <div
      ref={boxRef}
      className="pad-strip"
      role="group"
      aria-label="Bytes around the crib"
      // A long crib can be wider than the box, so the keyboard must be able to scroll it.
      tabIndex={0}
    >
      <table
        className="pad-strip__table"
        aria-label="The crib at this position"
      >
        <tbody>
          <tr>
            <th scope="row">XOR</th>
            {columns.map((column) => (
              <td key={column} className="pad-strip__cell">
                {hexByte(xor[column] ?? 0)}
              </td>
            ))}
          </tr>
          {textRow("Crib", crib, "crib")}
          {textRow("Other message", revealed, "revealed")}
        </tbody>
      </table>
    </div>
  );
}
