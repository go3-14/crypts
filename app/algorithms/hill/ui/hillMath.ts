// Pure helpers for the Hill picture components. Every number in the step copy comes from here, never from
// typed text. No DOM, no React.
import { mod26, type HillKey } from "../../../engine/hill";

export const MULTIPLY_SIGN = "\u00d7";

// The engine's mod26, so the picture and the engine cannot disagree about a residue.
export { mod26 };

export function letterOf(index: number): string {
  return String.fromCharCode(65 + index);
}

// The letters of a block as indexes 0 to 25. Only A to Z are read, so the block cannot carry other text.
export function indexesOf(block: string): number[] {
  return Array.from(block.toUpperCase(), (ch) => ch.charCodeAt(0) - 65).filter(
    (value) => value >= 0 && value <= 25,
  );
}

export interface OutputRow {
  // The key entries and block letters of one row, with their products, in order.
  terms: { k: number; p: number }[];
  sum: number;
  value: number;
  letter: string;
}

// One row of the matrix product for a block: sum over the row of key times letter, then mod 26.
export function outputRows(matrix: HillKey, block: number[]): OutputRow[] {
  return matrix.map((row) => {
    const terms = row.map((k, c) => ({ k, p: block[c] ?? 0 }));
    const sum = terms.reduce((total, t) => total + t.k * t.p, 0);
    const value = mod26(sum);
    return { terms, sum, value, letter: letterOf(value) };
  });
}

// The product of a block, as output indexes.
export function applyToBlock(matrix: HillKey, block: number[]): number[] {
  return outputRows(matrix, block).map((row) => row.value);
}
