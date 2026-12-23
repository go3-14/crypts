import { useMemo, useState } from "react";
import { NumberField } from "@base-ui/react/number-field";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { NR_BY_KEY_SIZE, type AesKeySize } from "../../../engine/aes";
import {
  avalancheRounds,
  STATE_BITS,
  type AvalancheFlip,
} from "../../../engine/avalanche";
import { BitsView } from "../../../ui/views/BitsView";
import { useRovingGrid } from "../../../ui/views/useRovingGrid";

// Flip one bit and watch it spread (PLAY-06, D-12). The view reads only the engine's per-round
// flags. Its copy is the Copywriting Contract for the avalanche view, and the counts it shows are
// the same numbers the grids, the table and the announcement use.

export interface AvalancheProps {
  // The cipher key, 16, 24 or 32 bytes. Named cipherKey because React reserves the prop name key.
  cipherKey: Uint8Array;
  // The 16-byte input block.
  block: Uint8Array;
  keySize: AesKeySize;
}

type Target = AvalancheFlip["target"];

// The round 0 note. It follows the count from the engine, so it is never typed by hand. Only the
// two cases a single flip can produce have a note. Any other count shows the count alone.
function round0Note(changes: number): string | null {
  if (changes === 1) {
    return "Round 0 changes exactly one bit: the flipped bit, because round 0 is only an XOR.";
  }
  if (changes === 0) {
    return "Round 0 changes no bits: this key bit is not part of round key 0.";
  }
  return null;
}

function bitWord(count: number): string {
  return count === 1 ? "bit" : "bits";
}

// The flags of one round as 0 and 1 values, for the bit grids.
function flagsOf(changed: Uint8Array): (0 | 1)[] {
  return Array.from(changed, (flag) => (flag === 1 ? 1 : 0));
}

export function Avalanche({ cipherKey, block, keySize }: AvalancheProps) {
  const [target, setTarget] = useState<Target>("input");
  const [bit, setBit] = useState(0);
  // The round the enlarged grid shows, and the round the arrows have moved to. Enter or Space
  // selects the round the arrows are on.
  const [selected, setSelected] = useState(0);
  const [focused, setFocused] = useState(0);

  // The input is a 128-bit block. A key has one bit for each key bit, so 127, 191 or 255.
  const limit = target === "input" ? block.length * 8 - 1 : keySize - 1;
  // A bit past the limit is clamped here as well as by the field, so the engine never sees one.
  const shownBit = Math.min(Math.max(bit, 0), limit);
  const roundCount = NR_BY_KEY_SIZE[keySize] + 1;
  const roundIndex = Math.min(selected, roundCount - 1);

  const result = useMemo(
    () => avalancheRounds(cipherKey, block, { target, bit: shownBit }),
    [cipherKey, block, target, shownBit],
  );

  const grid = useRovingGrid({
    rows: 1,
    cols: roundCount,
    current: { row: 0, col: Math.min(focused, roundCount - 1) },
    onCurrentChange: (_row, col) => setFocused(col),
    onActivate: (_row, col) => {
      setSelected(col);
      setFocused(col);
    },
  });

  if (!result.ok) {
    return (
      <section className="avalanche" aria-labelledby="avalanche-title">
        <h3 id="avalanche-title">Flip one bit and watch it spread</h3>
        <p role="alert">{result.error}</p>
      </section>
    );
  }

  const rounds = result.rounds;
  const chosen = rounds[roundIndex];
  const first = rounds[0];
  if (chosen === undefined || first === undefined) {
    throw new RangeError("the engine returned no rounds");
  }
  const note = round0Note(result.round0Changes);

  return (
    <section className="avalanche" aria-labelledby="avalanche-title">
      <h3 id="avalanche-title">Flip one bit and watch it spread</h3>

      <div className="avalanche__controls">
        <span>Flip</span>
        <ToggleGroup
          aria-label="Flip"
          value={[target]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "input" || next === "key") {
              setTarget(next);
              setBit(0);
            }
          }}
        >
          <Toggle value="input">Input</Toggle>
          <Toggle value="key">Key</Toggle>
        </ToggleGroup>

        <span>Bit</span>
        <NumberField.Root
          min={0}
          max={limit}
          value={bit}
          onValueChange={(value) => {
            if (value !== null && Number.isInteger(value)) {
              setBit(value);
            }
          }}
        >
          <NumberField.Decrement aria-label="Decrease bit">
            -
          </NumberField.Decrement>
          <NumberField.Input aria-label="Bit" />
          <NumberField.Increment aria-label="Increase bit">
            +
          </NumberField.Increment>
        </NumberField.Root>
      </div>

      <p>{`Round 0 changes ${first.count} ${bitWord(first.count)}`}</p>
      {note === null ? null : <p>{note}</p>}

      <p role="status" aria-live="polite">
        {`Flipped ${target} bit ${shownBit}. ${chosen.count} of ${STATE_BITS} bits changed after round ${roundIndex}.`}
      </p>

      <div
        {...grid.frameProps}
        aria-label="Changed bits by round"
        className="avalanche__rounds"
      >
        <div role="row" className="avalanche__round-row">
          {rounds.map((round) => {
            const cellProps = grid.cellProps(0, round.round);
            const selectedRound = round.round === roundIndex;
            return (
              <div
                key={round.round}
                {...cellProps}
                className={
                  selectedRound
                    ? "avalanche__round avalanche__round--selected"
                    : "avalanche__round"
                }
                aria-label={`Round ${round.round}: ${round.count} of ${STATE_BITS} bits changed.`}
                aria-selected={selectedRound}
                onClick={() => {
                  setSelected(round.round);
                  setFocused(round.round);
                }}
              >
                <span aria-hidden="true">
                  <BitsView
                    rows={8}
                    cols={16}
                    size="small"
                    cells={flagsOf(round.changed)}
                    label={`Round ${round.round} picture`}
                  />
                </span>
                <span>{`${round.count} of ${STATE_BITS}`}</span>
              </div>
            );
          })}
        </div>
      </div>

      <BitsView
        rows={8}
        cols={16}
        size="large"
        cells={flagsOf(chosen.changed)}
        label={`Changed bits after round ${roundIndex}, 16 by 8`}
      />

      <details className="avalanche__table">
        <summary>Changed bits by round</summary>
        <table>
          <caption>{`Changed bits after each round, out of ${STATE_BITS}`}</caption>
          <thead>
            <tr>
              <th scope="col">Round</th>
              <th scope="col">Changed bits</th>
              <th scope="col">Out of</th>
            </tr>
          </thead>
          <tbody>
            {rounds.map((round) => (
              <tr key={round.round}>
                <th scope="row">{round.round}</th>
                <td>{round.count}</td>
                <td>{STATE_BITS}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>

      <p>
        Measured for this input and this flip. Structure (could affect) is a
        separate view.
      </p>
      <p>Good diffusion is not proof of security.</p>
    </section>
  );
}
