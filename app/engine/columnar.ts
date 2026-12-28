// Pure columnar transposition engine. No DOM, no React, no routing imports (enforced by Oxlint).
// The text is written row by row under a keyword as wide as the keyword. The columns are read in
// the alphabetical order of their keyword letters. Letters are only moved, never changed or padded.
import { lettersOf } from "./vigenere";

export const COLUMN_WIDTH_MIN = 2;
export const COLUMN_WIDTH_MAX = 12;

export type ColumnarReason = "width" | "letters-only";

// A typed error for a keyword that is refused. The width is the keyword length, so a keyword of
// the wrong length gives the width reason. The engine throws it before any work is done.
export class ColumnarError extends RangeError {
  readonly code = "invalid-columnar-key";
  readonly reason: ColumnarReason;

  constructor(reason: ColumnarReason) {
    super(
      reason === "letters-only"
        ? "Use letters only."
        : "Enter a whole number from 2 to 12.",
    );
    this.name = "ColumnarError";
    this.reason = reason;
  }
}

// The keyword in capitals. Throws a ColumnarError when it holds anything other than ASCII letters
// or when its length is outside COLUMN_WIDTH_MIN to COLUMN_WIDTH_MAX.
function preparedKeyword(keyword: string): string {
  const upper = keyword.replace(/[a-z]/g, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 32),
  );
  if (!/^[A-Z]*$/.test(upper)) {
    throw new ColumnarError("letters-only");
  }
  if (upper.length < COLUMN_WIDTH_MIN || upper.length > COLUMN_WIDTH_MAX) {
    throw new ColumnarError("width");
  }
  return upper;
}

// The column indexes in reading order. Columns are sorted by keyword letter. A repeated letter keeps
// the left column first, because the sort is stable and ties fall back to the index.
export function columnarOrderFromKeyword(keyword: string): number[] {
  const key = preparedKeyword(keyword);
  return Array.from(key, (_, index) => index).sort((a, b) => {
    const diff = key.charCodeAt(a) - key.charCodeAt(b);
    return diff !== 0 ? diff : a - b;
  });
}

// Rows of keyword-width cells. The letters fill the rows left to right. A short final row leaves
// its missing cells null, and no filler letter is added.
export function columnarGrid(
  text: string,
  keyword: string,
): (string | null)[][] {
  const width = preparedKeyword(keyword).length;
  const letters = lettersOf(text);
  const grid: (string | null)[][] = [];
  for (let start = 0; start < letters.length; start += width) {
    const row: (string | null)[] = [];
    for (let col = 0; col < width; col += 1) {
      row.push(letters[start + col] ?? null);
    }
    grid.push(row);
  }
  return grid;
}

// The cell indexes of each column, top to bottom, for a text of the given length and width.
function columnCells(length: number, width: number): number[][] {
  const columns: number[][] = Array.from({ length: width }, () => []);
  for (let index = 0; index < length; index += 1) {
    columns[index % width]?.push(index);
  }
  return columns;
}

// Reads the columns in keyword order and joins the letters. Throws a ColumnarError for an invalid
// keyword.
export function columnarEncrypt(text: string, keyword: string): string {
  const order = columnarOrderFromKeyword(keyword);
  const letters = lettersOf(text);
  const columns = columnCells(letters.length, order.length);
  let out = "";
  for (const col of order) {
    for (const index of columns[col] ?? []) {
      out += letters[index] ?? "";
    }
  }
  return out;
}

// Refills the columns in keyword order, then reads the grid row by row. Throws a ColumnarError for
// an invalid keyword.
export function columnarDecrypt(cipherText: string, keyword: string): string {
  const order = columnarOrderFromKeyword(keyword);
  const letters = lettersOf(cipherText);
  const columns = columnCells(letters.length, order.length);
  const plain: string[] = new Array<string>(letters.length).fill("");
  let next = 0;
  for (const col of order) {
    for (const index of columns[col] ?? []) {
      plain[index] = letters[next] ?? "";
      next += 1;
    }
  }
  return plain.join("");
}
