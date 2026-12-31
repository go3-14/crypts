// Both messages as far as they are known. Each byte is a pair of cells, one per message, and the pairs wrap onto
// new lines, so a long message never needs a sideways scroll. An unknown byte is an empty dashed cell.
import type { KnownBytes } from "../../attacks/reusedPad";
import { byteCell, byteString } from "./byteText";

// "2 of 4 bytes known. ab, 2 unknown." Runs of unknown bytes are counted, not read out one by one.
function describe(name: string, bytes: readonly (number | null)[]): string {
  const parts: string[] = [];
  let i = 0;
  while (i < bytes.length) {
    const start = i;
    const unknown = bytes[start] === null;
    while (i < bytes.length && (bytes[i] === null) === unknown) i++;
    const run = bytes.slice(start, i).filter((byte) => byte !== null);
    parts.push(unknown ? `${i - start} unknown` : byteString(run));
  }
  const count = bytes.filter((byte) => byte !== null).length;
  return `${name}: ${count} of ${bytes.length} bytes known. ${parts.join(", ")}.`;
}

export interface RecoveredMessagesProps {
  known: KnownBytes;
  firstName: string;
  secondName: string;
  // The bytes the crib covers now.
  cribFrom: number;
  cribTo: number;
}

export function RecoveredMessages({
  known,
  firstName,
  secondName,
  cribFrom,
  cribTo,
}: RecoveredMessagesProps) {
  const cell = (byte: number | null | undefined) =>
    byte === null || byte === undefined ? (
      <span className="pad-known__cell" />
    ) : (
      <span className="pad-known__cell pad-known__cell--known">
        {byteCell(byte)}
      </span>
    );

  return (
    <div className="pad-known">
      <p className="pad-tool__note">
        {`In each pair, the top cell is ${firstName} and the bottom cell is ${secondName}. A dashed cell is still unknown. The bar marks where the crib is now.`}
      </p>
      <div className="pad-known__pairs mono" aria-hidden="true">
        {known.first.map((byte, i) => (
          <span
            key={i}
            className={
              i >= cribFrom && i < cribTo
                ? "pad-known__pair pad-known__pair--crib"
                : "pad-known__pair"
            }
          >
            {cell(byte)}
            {cell(known.second[i])}
          </span>
        ))}
      </div>
      <p className="visually-hidden" data-testid="known-first">
        {describe(firstName, known.first)}
      </p>
      <p className="visually-hidden" data-testid="known-second">
        {describe(secondName, known.second)}
      </p>
    </div>
  );
}
