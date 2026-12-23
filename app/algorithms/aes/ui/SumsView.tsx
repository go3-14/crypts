// The balanced-sum view of the square attack: for the page block with byte 0 taking all 256 values, the
// XOR sum of each state byte after rounds 1 to 4, and the class of each byte over the 256 values. The
// sums and classes come from sumsForRound, so the grid and the sentences are computed, not typed.
import { useMemo, useState } from "react";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { sumsForRound, type ByteClass } from "../attacks/sums";
import "../../../ui/attacks/attacks.css";
import "./attacks.css";

const ROUNDS = [1, 2, 3, 4] as const;
type SumsRound = (typeof ROUNDS)[number];

export interface SumsViewProps {
  /** The 16-byte AES key. Named keyBytes because React reserves the prop name key. */
  keyBytes: Uint8Array;
  /** The 16-byte plaintext whose byte 0 is varied. In Decrypt the page passes the decryption it shows (C-1). */
  plaintext: Uint8Array;
  /** The line shown in Decrypt, or null in Encrypt (analysisNote.ts). */
  analysisNote?: string | null;
}

const CLASS_WORD: Readonly<Record<ByteClass, string>> = {
  same: "same",
  "all-256": "all 256",
  mixed: "mixed",
};

function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

// Rows and columns of the grid follow the state layout: byte index = row + 4 * column.
const SIDE = 4;
const CELLS: number[] = [];
for (let row = 0; row < SIDE; row++) {
  for (let column = 0; column < SIDE; column++) {
    CELLS.push(row + SIDE * column);
  }
}

// One plain sentence per round. The counts are read from the classes of that round.
function roundSentence(
  round: SumsRound,
  counts: Record<ByteClass, number>,
): string {
  switch (round) {
    case 1:
      return `After round 1, ${counts["all-256"]} bytes take every value once and ${counts.same} stay the same: every value once sums to 00, and the same value 256 times sums to 00.`;
    case 2:
      return `After round 2, ${counts["all-256"]} bytes take every value once, and MixColumns only XORs multiples of balanced bytes, so the sums stay 00.`;
    case 3:
      return `After round 3, ${counts.mixed} bytes are mixed, yet they still sum to 00, because MixColumns only XORs multiples of balanced bytes.`;
    case 4:
      return "After full round 4, the sums are no longer 00 in general, because round 4's S-box breaks the balance. That is why more rounds stop this version of the attack. A single byte can be 00 by chance.";
  }
}

export function SumsView({
  keyBytes,
  plaintext,
  analysisNote = null,
}: SumsViewProps) {
  const [round, setRound] = useState<SumsRound>(3);
  const result = useMemo(
    () => sumsForRound(keyBytes, plaintext, round),
    [keyBytes, plaintext, round],
  );

  function handleRoundChange(values: string[]) {
    const next = Number(values[0]);
    const match = ROUNDS.find((candidate) => candidate === next);
    if (match !== undefined) setRound(match);
  }

  const counts: Record<ByteClass, number> = { same: 0, "all-256": 0, mixed: 0 };
  for (const byteClass of result.classes) counts[byteClass] += 1;

  return (
    <div className="sums-view">
      <h3 className="sums-view__heading">Why the sums balance</h3>
      {analysisNote === null ? null : (
        <p className="aes-analysis-note">{analysisNote}</p>
      )}
      <p className="sums-view__body">
        Fix every byte of the plaintext except byte 0. Let byte 0 take all 256
        values. For each byte of the state, look at the 256 values it takes, and
        XOR them together to get its sum.
      </p>

      <ToggleGroup
        aria-label="After round"
        className="attack-toggle"
        value={[String(round)]}
        onValueChange={handleRoundChange}
      >
        {ROUNDS.map((candidate) => (
          <Toggle
            key={candidate}
            value={String(candidate)}
            className="attack-toggle__item"
          >
            {`After round ${candidate}`}
          </Toggle>
        ))}
      </ToggleGroup>

      <ol
        className="sums-grid"
        aria-label={`XOR sums of the state after round ${round}, by byte`}
      >
        {CELLS.map((index) => {
          const sum = result.sums[index] ?? 0;
          const byteClass = result.classes[index] ?? "mixed";
          return (
            <li
              key={index}
              className="sums-cell"
              aria-label={`Byte ${index}, ${index + 1} of 16: takes ${CLASS_WORD[byteClass]}, sum ${hexByte(sum)}`}
            >
              <span className="sums-cell__index" aria-hidden="true">
                {index}
              </span>
              <span className="sums-cell__class">{CLASS_WORD[byteClass]}</span>
              <span className="sums-cell__value">{hexByte(sum)}</span>
            </li>
          );
        })}
      </ol>

      <p className="sums-view__count">
        {`Bytes that sum to 00: ${result.zeroCount} of 16.`}
      </p>
      <p className="sums-view__caption">{roundSentence(round, counts)}</p>
    </div>
  );
}
