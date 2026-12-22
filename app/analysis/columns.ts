// Column split, chi-squared fit, best shift and key reduction. Pure functions, no DOM.
import { ENGLISH_FREQUENCY_PERCENT } from "./english";
import { letterCounts } from "./frequency";

const ALPHABET = 26;

// Letter i goes to column i mod m. Returns m strings.
export function columnsOf(letters: string, m: number): string[] {
  const count = Math.max(0, Math.floor(m));
  const columns: string[] = Array.from({ length: count }, () => "");
  for (let i = 0; i < letters.length; i++) {
    const k = i % count;
    columns[k] = (columns[k] ?? "") + (letters[i] ?? "");
  }
  return columns;
}

// Chi-squared statistic of the letter counts against English expected counts.
// Returns 0 for an empty string.
export function chiSquared(letters: string): number {
  const counts = letterCounts(letters);
  const n = counts.reduce((sum, c) => sum + c, 0);
  if (n === 0) {
    return 0;
  }
  let chi = 0;
  for (let i = 0; i < ALPHABET; i++) {
    const expected = (n * (ENGLISH_FREQUENCY_PERCENT[i] ?? 0)) / 100;
    if (expected === 0) {
      continue;
    }
    const observed = counts[i] ?? 0;
    chi += (observed - expected) ** 2 / expected;
  }
  return chi;
}

// Shift every letter back by s (mod 26). Non-letters are not expected here.
function unshift(letters: string, s: number): string {
  let out = "";
  for (let i = 0; i < letters.length; i++) {
    const code = letters.charCodeAt(i) - 65;
    out += String.fromCharCode(
      65 + ((((code - s) % ALPHABET) + ALPHABET) % ALPHABET),
    );
  }
  return out;
}

// The shift (0 to 25) that makes the column closest to English by chi-squared.
// A tie keeps the lower shift.
export function bestShift(column: string): { shift: number; chi: number } {
  let best = { shift: 0, chi: Infinity };
  for (let s = 0; s < ALPHABET; s++) {
    const chi = chiSquared(unshift(column, s));
    if (chi < best.chi) {
      best = { shift: s, chi };
    }
  }
  return best;
}

// The shortest prefix whose repetition reproduces the whole key.
// [1,2,1,2] becomes [1,2], [3,3,3] becomes [3], and [1,2,3] stays as it is.
export function reduceKey(key: readonly number[]): number[] {
  for (let len = 1; len <= key.length; len++) {
    let repeats = true;
    for (let i = 0; i < key.length; i++) {
      if (key[i] !== key[i % len]) {
        repeats = false;
        break;
      }
    }
    if (repeats) {
      return key.slice(0, len).slice();
    }
  }
  return [];
}

// Map shifts 0 to 25 to the letters A to Z.
export function keyToString(key: readonly number[]): string {
  let out = "";
  for (const k of key) {
    out += String.fromCharCode(65 + (((k % ALPHABET) + ALPHABET) % ALPHABET));
  }
  return out;
}
