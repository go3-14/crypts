// The three-round view of the square attack: the XOR sums of the state after rounds 1, 2 and 3 for the
// page block. The sums come from sumsForRound, so the grid and the count line are computed, not typed.
import { useMemo, useState } from "react";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import { sumsForRound } from "../attacks/sums";
import { RoleMarker } from "../../../ui/attacks/Markers";
import "../../../ui/attacks/attacks.css";
import "./attacks.css";

const ROUNDS = [1, 2, 3] as const;
type SumsRound = (typeof ROUNDS)[number];

export interface SumsViewProps {
  /** The 16-byte AES key. Named keyBytes because React reserves the prop name key. */
  keyBytes: Uint8Array;
  /** The 16-byte page block whose byte 0 is varied. */
  block: Uint8Array;
}

function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

// Rows and columns of the grid follow the state layout: byte index = row + 4 * column.
const SIDE = 4;

export function SumsView({ keyBytes, block }: SumsViewProps) {
  const [round, setRound] = useState<SumsRound>(3);
  const result = useMemo(
    () => sumsForRound(keyBytes, block, round),
    [keyBytes, block, round],
  );

  function handleRoundChange(values: string[]) {
    const next = Number(values[0]);
    const match = ROUNDS.find((candidate) => candidate === next);
    if (match !== undefined) setRound(match);
  }

  const cells: number[] = [];
  for (let row = 0; row < SIDE; row++) {
    for (let column = 0; column < SIDE; column++) {
      cells.push(row + SIDE * column);
    }
  }

  return (
    <div className="sums-view">
      <h3 className="sums-view__heading">Why the sums balance</h3>
      <p className="sums-view__body">
        Fix every byte of the input except byte 0. Let byte 0 take all 256
        values. For each byte of the state, XOR the 256 results together.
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
        {cells.map((index) => {
          const sum = result.sums[index] ?? 0;
          const zero = sum === 0;
          return (
            <li
              key={index}
              className={
                zero ? "sums-cell role-cell role-cell--state" : "sums-cell"
              }
              aria-label={`Byte ${index}, ${index + 1} of 16, sum ${hexByte(sum)}${zero ? ", sums to 00" : ""}`}
            >
              <span className="sums-cell__index" aria-hidden="true">
                {index}
              </span>
              <span className="sums-cell__value">{hexByte(sum)}</span>
              {zero && <RoleMarker kind="hollow-square" />}
            </li>
          );
        })}
      </ol>

      <p className="sums-view__count">
        {`Bytes that sum to 00: ${result.zeroCount} of 16.`}
      </p>
      <p className="sums-view__caption">
        The sums are 00 after one, two and three full rounds, for any key and
        block. That is the balanced-sum property the attack uses. It is not
        claimed beyond three full rounds: after round 4&apos;s SubBytes the sums
        are not 00 in general.
      </p>
    </div>
  );
}
