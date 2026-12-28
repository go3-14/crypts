// The Playfair key square: 5 by 5 cells in the key role, numbered rows and columns, the current pair marked,
// the rule word for the pair, the four conventions and the step announcement. The square is a StateGrid, so
// the grid keys (arrows, Home, End, Ctrl+Home, Ctrl+End) and the single tab stop are the shared ones.
import { useId } from "react";
import { playfairPairRule } from "../../../engine/playfair";
import { StateGrid, type StateGridCell } from "../../../ui/views/StateGrid";
import "../../aes/ui/aes.css";
import "./PlayfairSquare.css";

export type PlayfairRuleKind = "row" | "column" | "rectangle";

// The rule words and sentences, as the UI-SPEC gives them (How it works 2).
export const PLAYFAIR_RULE_WORD: Readonly<Record<PlayfairRuleKind, string>> = {
  row: "Same row",
  column: "Same column",
  rectangle: "Rectangle",
};

export const PLAYFAIR_RULE_SENTENCE: Readonly<
  Record<PlayfairRuleKind, string>
> = {
  row: "Each letter moves one place to the right, and the square wraps at its edge.",
  column: "Each letter moves one place down, and the square wraps at its edge.",
  rectangle:
    "Each letter takes the letter in its own row, in the other letter's column.",
};

// The conventions the page always shows (How it works 3), copied from the UI-SPEC.
export const PLAYFAIR_CONVENTIONS: readonly string[] = [
  "I and J share one cell, so J is written as I.",
  "A double letter inside a pair is split with X. BALLOON becomes BA LX LO ON.",
  "A pair of two X letters is split with Q.",
  "If the text has an odd number of letters, X is added at the end, or Q if the last letter is X.",
];

export interface PlayfairPairView {
  // The two plaintext letters of the current pair.
  plain: string;
  // The two ciphertext letters the pair becomes.
  cipher: string;
}

export interface PlayfairSquareProps {
  // The 25 letters of the square, row by row, with J left out.
  square: readonly string[];
  // The current pair, or null when no pair is shown.
  pair?: PlayfairPairView | null;
}

const SIDE = 5;

// The rule for a pair of letters in a square: the same row, the same column, or a rectangle.
export function playfairRuleKind(
  square: readonly string[],
  plain: string,
): PlayfairRuleKind {
  const a = square.indexOf(plain.charAt(0));
  const b = square.indexOf(plain.charAt(1));
  if (Math.floor(a / SIDE) === Math.floor(b / SIDE)) return "row";
  if (a % SIDE === b % SIDE) return "column";
  return "rectangle";
}

// The line the page reads when a pair is shown, for example "Pair HI, rectangle. Output EB."
export function playfairAnnouncement(
  square: readonly string[],
  pair: PlayfairPairView,
): string {
  const word = PLAYFAIR_RULE_WORD[playfairRuleKind(square, pair.plain)];
  return `Pair ${pair.plain}, ${word.toLowerCase()}. Output ${pair.cipher}.`;
}

// The engine's encryption of a pair, for the page that shows the output.
export function playfairOutput(
  square: readonly string[],
  plain: string,
): string {
  return playfairPairRule(square, plain, true);
}

// Geometry of the drawn square, in its own units: 48px cells, 4px gaps and the 4px padding of the grid.
const CELL = 48;
const PITCH = 52;
const PAD = 4;
const SIDE_PX = PAD * 2 + SIDE * CELL + (SIDE - 1) * 4;
// The radius of the letter area. The rule line stops at it, so it never covers a letter.
const LETTER_RADIUS = 13;

function cellCenter(position: number): { x: number; y: number } {
  const row = Math.floor(position / SIDE);
  const column = position % SIDE;
  return {
    x: PAD + column * PITCH + CELL / 2,
    y: PAD + row * PITCH + CELL / 2,
  };
}

// The dotted rule between the two plaintext cells of the pair. A mask hides the letter areas, so the line is
// drawn between the letters and across the gaps, and no letter is covered.
function PairRule({ from, to }: { from: number; to: number }) {
  const id = `playfair-rule-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
  const a = cellCenter(from);
  const b = cellCenter(to);
  const centers = Array.from({ length: SIDE * SIDE }, (_, index) =>
    cellCenter(index),
  );
  return (
    <svg
      className="playfair-square__rule-line"
      viewBox={`0 0 ${SIDE_PX} ${SIDE_PX}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask
          id={id}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width={SIDE_PX}
          height={SIDE_PX}
        >
          <rect x="0" y="0" width={SIDE_PX} height={SIDE_PX} fill="white" />
          {centers.map((c, index) => (
            <circle
              key={index}
              cx={c.x}
              cy={c.y}
              r={LETTER_RADIUS}
              fill="black"
            />
          ))}
        </mask>
      </defs>
      <line
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="2 3"
        mask={`url(#${id})`}
      />
    </svg>
  );
}

// Grid index of a row-major square position. The StateGrid stores its cells column by column.
function gridIndex(position: number): number {
  return Math.floor(position / SIDE) + SIDE * (position % SIDE);
}

export function PlayfairSquare({ square, pair = null }: PlayfairSquareProps) {
  const plainPositions =
    pair === null ? [] : Array.from(pair.plain).map((ch) => square.indexOf(ch));
  const cipherPositions =
    pair === null
      ? []
      : Array.from(pair.cipher).map((ch) => square.indexOf(ch));
  const plainIndexes = new Set(plainPositions.map(gridIndex));
  const cipherIndexes = new Set(cipherPositions.map(gridIndex));

  const cells: StateGridCell[] = Array.from(
    { length: SIDE * SIDE },
    (_, index) => {
      const row = index % SIDE;
      const column = Math.floor(index / SIDE);
      const letter = square[row * SIDE + column] ?? "";
      return {
        value: letter.charCodeAt(0) - 65,
        changed: cipherIndexes.has(index),
        filler: false,
        marked: plainIndexes.has(index),
        tags: plainIndexes.has(index)
          ? ["in"]
          : cipherIndexes.has(index)
            ? ["out"]
            : [],
      };
    },
  );

  const letterAt = (cell: StateGridCell) =>
    String.fromCharCode(65 + (cell.value ?? 0));
  const roleAt = (index: number) =>
    plainIndexes.has(index)
      ? "plaintext"
      : cipherIndexes.has(index)
        ? "ciphertext"
        : "key";

  const rule = pair === null ? null : playfairRuleKind(square, pair.plain);
  const numbers = Array.from({ length: SIDE }, (_, i) => String(i + 1));

  return (
    <div className="playfair-square">
      <div className="playfair-square__frame">
        <div className="playfair-square__cols" aria-hidden="true">
          {numbers.map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
        <div className="playfair-square__body">
          <div className="playfair-square__rows" aria-hidden="true">
            {numbers.map((n) => (
              <span key={n}>{n}</span>
            ))}
          </div>
          <div className="playfair-square__grid">
            <StateGrid
              label="Key square, 5 by 5"
              cells={cells}
              rows={SIDE}
              cols={SIDE}
              role="key"
              size={48}
              valueFormat="letter"
              nameCell={(row, column, index, cell) =>
                `row ${row + 1}, column ${column + 1}, letter ${letterAt(cell)}, ${roleAt(index)}`
              }
            />
            {pair === null || plainPositions.length !== 2 ? null : (
              <PairRule
                from={plainPositions[0] ?? 0}
                to={plainPositions[1] ?? 0}
              />
            )}
          </div>
        </div>
      </div>
      {rule === null ? null : (
        <p className="playfair-square__rule">
          <span className="playfair-square__rule-word">
            {PLAYFAIR_RULE_WORD[rule]}
          </span>{" "}
          <span className="playfair-square__rule-sentence">
            {PLAYFAIR_RULE_SENTENCE[rule]}
          </span>
        </p>
      )}
      <p className="playfair-square__live" role="status" aria-live="polite">
        {pair === null ? "" : playfairAnnouncement(square, pair)}
      </p>
    </div>
  );
}

// The four conventions, always shown under the square (How it works 3).
export function PlayfairConventions() {
  return (
    <ul className="playfair-conventions">
      {PLAYFAIR_CONVENTIONS.map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}
