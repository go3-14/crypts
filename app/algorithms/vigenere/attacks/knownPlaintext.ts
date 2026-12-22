// Known-plaintext attack on a Vigenere ciphertext. Known letters at a known position reveal the key
// letters they touch: ciphertext letter p uses key index p mod m, so key letter = C - P (mod 26).
// Pure functions, no DOM.
import type { AttackRun } from "../../../attacks/types";
import { lettersOf } from "../../../engine/vigenere";

const MAX_KEY_LENGTH = 64;
const PREVIEW_LETTERS = 32;

export type KnownPlaintextParams = {
  ciphertext: string;
  known: string;
  // 1-based position, among the ciphertext letters, of the first known letter.
  start: number;
  keyLength: number;
};

export type KnownPlaintextResult = {
  keyLength: number;
  // Key letters, with ? where no known letter reaches that key position.
  key: string;
  // 1-based key positions that the known letters reveal, sorted and unique.
  coveredPositions: number[];
  // 1-based key positions where two known letters imply different key letters. Those positions are
  // "?" in the key, and the result is never complete while any exist.
  conflictPositions: number[];
  complete: boolean;
  preview: string;
  label: string;
};

// Validates eagerly, so bad parameters throw when the attack is created rather than on first use.
export function knownPlaintext(
  params: KnownPlaintextParams,
): AttackRun<KnownPlaintextResult> {
  const m = params.keyLength;
  const start = params.start;
  if (!Number.isInteger(m) || m < 1 || m > MAX_KEY_LENGTH) {
    throw new RangeError(
      `key length must be an integer from 1 to ${MAX_KEY_LENGTH}`,
    );
  }
  if (!Number.isInteger(start) || start < 1) {
    throw new RangeError("start must be an integer of at least 1");
  }
  const known = lettersOf(params.known);
  if (known.length === 0) {
    throw new RangeError("known text must contain at least one letter");
  }
  const letters = lettersOf(params.ciphertext);
  if (start - 1 + known.length > letters.length) {
    throw new RangeError("known text runs past the end of the ciphertext");
  }
  return solve(letters, known, start, m);
}

function* solve(
  letters: string,
  known: string,
  start: number,
  m: number,
): AttackRun<KnownPlaintextResult> {
  yield { done: 0, total: 1, label: "Matching known text", snapshot: null };

  const key: Array<number | null> = new Array<number | null>(m).fill(null);
  const conflicts = new Set<number>();
  for (let i = 0; i < known.length; i++) {
    const p = start - 1 + i;
    const index = p % m;
    if (conflicts.has(index)) {
      continue;
    }
    const implied = (((value(letters, p) - value(known, i)) % 26) + 26) % 26;
    const current = key[index];
    if (current === null) {
      key[index] = implied;
    } else if (current !== implied) {
      // The known letters disagree, so this key position is not recovered at all.
      conflicts.add(index);
      key[index] = null;
    }
  }

  const covered: number[] = [];
  for (let index = 0; index < m; index++) {
    if (key[index] !== null) {
      covered.push(index + 1);
    }
  }
  const conflictPositions = [...conflicts]
    .map((index) => index + 1)
    .sort((a, b) => a - b);

  const keyText = key.map((v) => (v === null ? "?" : letter(v))).join("");

  let preview = "";
  const previewCount = Math.min(PREVIEW_LETTERS, letters.length);
  for (let p = 0; p < previewCount; p++) {
    const k = key[p % m] ?? null;
    preview += k === null ? "?" : letter(value(letters, p) - k + 26);
  }

  const coverage = `Covers key positions ${covered.length > 0 ? covered.join(", ") : "none"} of ${m}`;
  const label =
    conflictPositions.length > 0
      ? `${coverage}. Known letters disagree at key position ${conflictPositions.join(", ")}`
      : coverage;

  return {
    keyLength: m,
    key: keyText,
    coveredPositions: covered,
    conflictPositions,
    complete: covered.length === m && conflictPositions.length === 0,
    preview,
    label,
  };
}

// The value 0 to 25 of the letter at index i, modulo 26 for the caller's arithmetic.
function value(text: string, i: number): number {
  return text.charCodeAt(i) - 65;
}

function letter(v: number): string {
  return String.fromCharCode(65 + (((v % 26) + 26) % 26));
}
