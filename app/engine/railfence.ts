// Pure rail fence engine. No DOM, no React, no routing imports (enforced by Oxlint).
// The rail fence only moves letters. It never changes a letter and never pads the text,
// so the letter counts of the output equal those of the input.
import { lettersOf } from "./vigenere";

export const RAIL_MIN = 2;
export const RAIL_MAX = 10;

// A typed error for a rail count that is not a whole number from RAIL_MIN to RAIL_MAX.
// The engine throws it before any loop runs, so a huge count does no work.
export class RailCountError extends RangeError {
  readonly code = "invalid-rail-count";

  constructor() {
    super("Enter a whole number from 2 to 10.");
    this.name = "RailCountError";
  }
}

// True for a whole number from RAIL_MIN to RAIL_MAX. Fractions, NaN and other values are refused.
function isValidRailCount(rails: number): boolean {
  return Number.isInteger(rails) && rails >= RAIL_MIN && rails <= RAIL_MAX;
}

// Returns the rail count when it is valid, and throws a RailCountError otherwise.
function assertRails(rails: number): number {
  if (!isValidRailCount(rails)) {
    throw new RailCountError();
  }
  return rails;
}

// The rail that letter index k sits on. The rails run 0, 1, ..., rails - 1, rails - 2, ..., 1, 0
// and then repeat.
function railOf(index: number, rails: number): number {
  const period = 2 * (rails - 1);
  const phase = index % period;
  return phase < rails ? phase : period - phase;
}

// Returns the letter indexes in the order they are read on encryption: rail by rail from the top,
// and left to right along each rail.
function readOrder(length: number, rails: number): number[] {
  const order: number[] = [];
  for (let rail = 0; rail < rails; rail += 1) {
    for (let k = 0; k < length; k += 1) {
      if (railOf(k, rails) === rail) order.push(k);
    }
  }
  return order;
}

// The text as letters only, folded to capitals, after the rail count is checked.
function prepared(text: string, rails: number): string {
  assertRails(rails);
  return lettersOf(text);
}

// One row per rail. Each row holds one cell per letter, with the letter on its rail and null
// everywhere else.
export function railGrid(text: string, rails: number): (string | null)[][] {
  const letters = prepared(text, rails);
  const grid: (string | null)[][] = [];
  for (let rail = 0; rail < rails; rail += 1) {
    const row: (string | null)[] = [];
    for (let k = 0; k < letters.length; k += 1) {
      row.push(railOf(k, rails) === rail ? (letters[k] ?? null) : null);
    }
    grid.push(row);
  }
  return grid;
}

// Reads the rails top to bottom, each rail left to right. Throws a RailCountError for a rail count
// outside RAIL_MIN to RAIL_MAX.
export function railEncrypt(text: string, rails: number): string {
  const letters = prepared(text, rails);
  let out = "";
  for (const k of readOrder(letters.length, rails)) {
    out += letters[k] ?? "";
  }
  return out;
}

// Puts the ciphertext letters back on the rails in the same reading order, then reads the zigzag.
// Throws a RailCountError for a rail count outside RAIL_MIN to RAIL_MAX.
export function railDecrypt(text: string, rails: number): string {
  const letters = prepared(text, rails);
  const order = readOrder(letters.length, rails);
  const plain: string[] = new Array<string>(letters.length).fill("");
  order.forEach((k, i) => {
    plain[k] = letters[i] ?? "";
  });
  return plain.join("");
}
