import { useEffect, useId, useMemo, useRef, useState } from "react";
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
import "./avalanche.css";

// Flip one bit and watch it spread (PLAY-06, D-12). The view reads only the engine's per-round
// flags. Its copy is the Copywriting Contract for the avalanche view, and the counts it shows are
// the same numbers the grids, the table and the announcement use.

export interface AvalancheProps {
  // The cipher key, 16, 24 or 32 bytes. Named cipherKey because React reserves the prop name key.
  cipherKey: Uint8Array;
  // The 16-byte plaintext. The view encrypts it and flips bits of it, whatever the page mode is: in Decrypt
  // the page passes the decryption it shows, so the counts match Encrypt with the same plaintext (C-1).
  plaintext: Uint8Array;
  keySize: AesKeySize;
  // The line shown in Decrypt, or null in Encrypt (analysisNote.ts).
  analysisNote?: string | null;
}

type Target = AvalancheFlip["target"];

// While the Bit field is stepped quickly the fill does not transition (UI spec, Flip one bit,
// Fill transition). A change that comes within this many milliseconds of the previous change is
// quick. The fill transitions again once no change has come for this long.
const SCRUB_WINDOW_MS = 300;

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

export function Avalanche({
  cipherKey,
  plaintext,
  keySize,
  analysisNote = null,
}: AvalancheProps) {
  const id = useId();
  const titleId = `${id}-title`;
  const rangeId = `${id}-range`;
  const tableId = `${id}-table`;

  const [target, setTarget] = useState<Target>("input");
  // The bit as the learner typed it. It can be outside the range, and the field shows it as typed.
  const [bit, setBit] = useState(0);
  // The round the enlarged grid shows, and the round the arrows have moved to. Enter or Space
  // selects the round the arrows are on.
  const [selected, setSelected] = useState(0);
  const [focused, setFocused] = useState(0);
  const [tableOpen, setTableOpen] = useState(false);
  // True while the Bit field is being stepped quickly. The panel then drops the fill transition.
  const [scrubbing, setScrubbing] = useState(false);
  const lastBitChange = useRef<number | null>(null);
  const scrubTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // A pending timer must not fire after the panel has gone.
  useEffect(() => {
    return () => {
      if (scrubTimer.current !== null) {
        clearTimeout(scrubTimer.current);
        scrubTimer.current = null;
      }
    };
  }, []);

  // The plaintext is a 128-bit block. A key has one bit for each key bit, so 127, 191 or 255.
  const limit = target === "input" ? plaintext.length * 8 - 1 : keySize - 1;
  // A bit past the limit is clamped for the view, so the engine never sees one. The field says so.
  const shownBit = Math.min(Math.max(bit, 0), limit);
  const outOfRange = shownBit !== bit;
  const roundCount = NR_BY_KEY_SIZE[keySize] + 1;
  const roundIndex = Math.min(selected, roundCount - 1);

  const result = useMemo(
    () => avalancheRounds(cipherKey, plaintext, { target, bit: shownBit }),
    [cipherKey, plaintext, target, shownBit],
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

  // Every change to the bit goes through here, so a quick run of steps turns the fill transition
  // off, and the transition comes back once the steps have stopped.
  function changeBit(next: number) {
    const now = performance.now();
    const last = lastBitChange.current;
    lastBitChange.current = now;
    if (last !== null && now - last < SCRUB_WINDOW_MS) {
      setScrubbing(true);
    }
    if (scrubTimer.current !== null) {
      clearTimeout(scrubTimer.current);
    }
    scrubTimer.current = setTimeout(() => {
      scrubTimer.current = null;
      setScrubbing(false);
    }, SCRUB_WINDOW_MS);
    setBit(next);
  }

  if (!result.ok) {
    return (
      <section className="avalanche" aria-labelledby={titleId}>
        <h3 id={titleId} className="avalanche__title">
          Flip one bit and watch it spread
        </h3>
        <p role="alert" className="avalanche__line">
          {result.error}
        </p>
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
  const rangeText = `Allowed: 0 to ${limit}.`;

  return (
    <section
      className={scrubbing ? "avalanche avalanche--scrubbing" : "avalanche"}
      aria-labelledby={titleId}
    >
      <h3 id={titleId} className="avalanche__title">
        Flip one bit and watch it spread
      </h3>
      {analysisNote === null ? null : (
        <p className="avalanche__note">{analysisNote}</p>
      )}

      <div className="avalanche__controls">
        <span className="avalanche__label">Flip</span>
        <ToggleGroup
          className="avalanche__flip"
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
          <Toggle className="avalanche__flip-item" value="input">
            Plaintext
          </Toggle>
          <Toggle className="avalanche__flip-item" value="key">
            Key
          </Toggle>
        </ToggleGroup>

        <div className="avalanche__bit-group">
          <div className="avalanche__controls">
            <span className="avalanche__label">Bit</span>
            <NumberField.Root
              className="avalanche__bit"
              min={0}
              max={limit}
              allowOutOfRange
              value={bit}
              onValueChange={(value) => {
                if (value !== null && Number.isInteger(value)) {
                  changeBit(value);
                }
              }}
            >
              <NumberField.Decrement
                className="avalanche__stepper avalanche__stepper--decrease"
                aria-label="Decrease bit"
              >
                -
              </NumberField.Decrement>
              <NumberField.Input
                className={
                  outOfRange
                    ? "avalanche__bit-input avalanche__bit-input--invalid"
                    : "avalanche__bit-input"
                }
                aria-label="Bit"
                aria-describedby={rangeId}
              />
              <NumberField.Increment
                className="avalanche__stepper avalanche__stepper--increase"
                aria-label="Increase bit"
              >
                +
              </NumberField.Increment>
            </NumberField.Root>
          </div>
          <p
            id={rangeId}
            className={
              outOfRange
                ? "avalanche__range avalanche__range--invalid"
                : "avalanche__range"
            }
          >
            {outOfRange
              ? `${rangeText} ${bit} is outside that range, so the view uses bit ${shownBit}.`
              : rangeText}
          </p>
        </div>
      </div>

      <p className="avalanche__line">
        {`Round 0 changes ${first.count} ${bitWord(first.count)}`}
      </p>
      {note === null ? null : <p className="avalanche__note">{note}</p>}

      <p role="status" aria-live="polite" className="avalanche__announce">
        {`Flipped ${target === "input" ? "plaintext" : "key"} bit ${shownBit}. ${chosen.count} of ${STATE_BITS} bits changed after round ${roundIndex}.`}
      </p>

      <div {...grid.frameProps} aria-label="Changed bits by round">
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
                <span className="avalanche__round-name">
                  {`Round ${round.round}`}
                </span>
                <span aria-hidden="true">
                  <BitsView
                    rows={8}
                    cols={16}
                    size="small"
                    cells={flagsOf(round.changed)}
                    label={`Round ${round.round} picture`}
                  />
                </span>
                <span className="avalanche__count">
                  {`${round.count} of ${STATE_BITS}`}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <h4 className="avalanche__enlarged-title">
        {`Round ${roundIndex}, all ${STATE_BITS} bits`}
      </h4>
      <div className="avalanche__enlarged">
        <BitsView
          rows={8}
          cols={16}
          size="large"
          cells={flagsOf(chosen.changed)}
          label={`Changed bits after round ${roundIndex}, 16 by 8`}
        />
      </div>

      <button
        type="button"
        className="avalanche__table-toggle"
        aria-expanded={tableOpen}
        aria-controls={tableId}
        onClick={() => setTableOpen((open) => !open)}
      >
        Changed bits by round
      </button>
      <div
        id={tableId}
        className={
          tableOpen
            ? "avalanche__table-wrap"
            : "avalanche__table-wrap avalanche__table-wrap--collapsed"
        }
      >
        <table className="avalanche__table">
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
      </div>

      <p className="avalanche__caption">
        These are the bits that really changed for this plaintext and this flip.
      </p>
      <p className="avalanche__limit">
        Good diffusion is not proof of security.
      </p>
    </section>
  );
}
