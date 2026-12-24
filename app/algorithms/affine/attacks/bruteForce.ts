// Brute force over the 312 valid affine keys. Each key decrypts the break text, and the decrypted text is
// scored by the mean bigram log probability, the same score the Vigenere search uses. The keys run in
// listAffineKeys order (a ascending, then b ascending), so ties keep the lower key first. The run is a
// generator: it yields after each multiplier (26 keys), so the worker can post progress and the page
// never freezes. Pure functions, no DOM, so the worker can load it.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import { logProbability } from "../../../analysis/bigram";
import {
  decryptAffine,
  validMultipliers,
  inverseMultiplier,
} from "../../../engine/affine";

const ALPHABET = 26;
export const AFFINE_KEY_COUNT = 312;
const TOP_COUNT = 10;
const PREVIEW_LETTERS = 32;

export type AffineBruteForceParams = {
  ciphertext: string;
};

export type AffineBruteForceCandidate = {
  rank: number;
  // The key as the page shows it, "a = 5, b = 8". A candidate, never a confirmed answer.
  key: string;
  a: number;
  b: number;
  score: number;
  preview: string;
};

export type AffineBruteForceResult = {
  keysTried: number;
  total: number;
  complete: boolean;
  candidates: AffineBruteForceCandidate[];
};

type Scored = { a: number; b: number; score: number };

// The letters A to Z of the text as 0 to 25, in either case. Every other character is skipped.
export function letterValues(text: string): number[] {
  const values: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) values.push(code - 65);
    else if (code >= 97 && code <= 122) values.push(code - 97);
  }
  return values;
}

export function keyLabel(a: number, b: number): string {
  return `a = ${a}, b = ${b}`;
}

// Validates eagerly, so a text with fewer than two letters throws when the attack is created. There is
// no bigram to score, so no key is tried and no speed is claimed.
export function affineBruteForce(
  params: AffineBruteForceParams,
): AttackRun<AffineBruteForceResult> {
  const values = letterValues(params.ciphertext);
  if (values.length < 2) {
    throw new RangeError("brute force needs at least two letters of text");
  }
  return search(params.ciphertext, values);
}

function* search(
  text: string,
  values: readonly number[],
): AttackRun<AffineBruteForceResult> {
  const top: Scored[] = [];
  let keysTried = 0;

  for (const a of validMultipliers()) {
    const inverse = inverseMultiplier(a);
    for (let b = 0; b < ALPHABET; b++) {
      const score = scoreKey(values, inverse, b);
      insert(top, { a, b, score });
      keysTried += 1;
    }
    yield progress(text, keysTried, top);
  }

  const candidates: AffineBruteForceCandidate[] = top.map((entry, index) => ({
    rank: index + 1,
    key: keyLabel(entry.a, entry.b),
    a: entry.a,
    b: entry.b,
    score: entry.score,
    preview: previewOf(text, entry.a, entry.b),
  }));

  return {
    keysTried,
    total: AFFINE_KEY_COUNT,
    complete: keysTried === AFFINE_KEY_COUNT,
    candidates,
  };
}

// The mean bigram log probability of the decrypted letters under one key. The decryption of a letter c
// is inverse * (c - b) mod 26, so the loop works on the 0 to 25 values and does no string work per key.
function scoreKey(
  values: readonly number[],
  inverse: number,
  b: number,
): number {
  const n = values.length;
  let sum = 0;
  let prev = mod26(inverse * ((values[0] ?? 0) - b));
  for (let i = 1; i < n; i++) {
    const cur = mod26(inverse * ((values[i] ?? 0) - b));
    sum += logProbability(prev, cur);
    prev = cur;
  }
  return sum / (n - 1);
}

function mod26(n: number): number {
  return ((n % ALPHABET) + ALPHABET) % ALPHABET;
}

// Keeps the list sorted by score, highest first. A key with an equal score goes after the keys already
// in the list, so ties stay in ascending key order. The list never holds more than TOP_COUNT keys.
function insert(top: Scored[], entry: Scored): void {
  let index = top.length;
  while (index > 0 && (top[index - 1]?.score ?? -Infinity) < entry.score) {
    index -= 1;
  }
  if (index >= TOP_COUNT) return;
  top.splice(index, 0, entry);
  if (top.length > TOP_COUNT) top.pop();
}

function previewOf(text: string, a: number, b: number): string {
  return Array.from(decryptAffine(text, a, b))
    .slice(0, PREVIEW_LETTERS)
    .join("");
}

function progress(
  text: string,
  done: number,
  top: readonly Scored[],
): AttackProgress {
  return {
    done,
    total: AFFINE_KEY_COUNT,
    label: `Trying keys: ${done} of ${AFFINE_KEY_COUNT}`,
    snapshot: top.map((entry) => ({
      key: keyLabel(entry.a, entry.b),
      a: entry.a,
      b: entry.b,
      score: entry.score,
      preview: previewOf(text, entry.a, entry.b),
    })),
  };
}
