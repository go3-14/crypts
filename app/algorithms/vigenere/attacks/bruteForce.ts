// Brute force over every Vigenere key of 1 to BRUTE_FORCE_MAX_LENGTH letters. Keys are enumerated as a
// base-26 counter from A...A, so ties in score come out in ascending key order. The inner loop works on
// precomputed letter values and never builds a string per key. Pure functions, no DOM.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import { logProbability } from "../../../analysis/bigram";
import { decrypt, lettersOf } from "../../../engine/vigenere";

export const BRUTE_FORCE_MAX_LENGTH = 5;

const ALPHABET = 26;
const TOP_COUNT = 10;
const PROGRESS_EVERY = 4096;
const PREVIEW_LETTERS = 32;

export type BruteForceParams = {
  ciphertext: string;
  keyLength: number;
};

export type BruteForceCandidate = {
  rank: number;
  key: string;
  score: number;
  preview: string;
};

export type BruteForceResult = {
  keyLength: number;
  keysTried: number;
  total: number;
  complete: boolean;
  candidates: BruteForceCandidate[];
};

type Scored = { key: string; score: number };

// Validates eagerly, so a key length above the live limit throws when the attack is created.
export function bruteForce(
  params: BruteForceParams,
): AttackRun<BruteForceResult> {
  const m = params.keyLength;
  if (!Number.isInteger(m) || m < 1 || m > BRUTE_FORCE_MAX_LENGTH) {
    throw new RangeError("brute force runs live up to 5 letters");
  }
  const letters = lettersOf(params.ciphertext);
  // A text with fewer than two letters has no bigram to score, so no keys are tried and no speed is
  // measured. The run is refused with a reason rather than reporting every key as tried.
  if (letters.length < 2) {
    throw new RangeError("brute force needs at least two letters of text");
  }
  return search(letters, m);
}

function* search(letters: string, m: number): AttackRun<BruteForceResult> {
  const total = ALPHABET ** m;
  const n = letters.length;

  const values = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    values[i] = letters.charCodeAt(i) - 65;
  }

  const shifts = new Uint8Array(m);
  const pairs = pairTable();
  const top: Scored[] = [];
  let keysTried = 0;

  for (let start = 0; start < total; start += PROGRESS_EVERY) {
    const end = Math.min(total, start + PROGRESS_EVERY);
    for (let key = start; key < end; key++) {
      const score = scoreKey(values, shifts, m, pairs);
      const threshold =
        top.length < TOP_COUNT
          ? -Infinity
          : (top[TOP_COUNT - 1]?.score ?? -Infinity);
      if (score > threshold) {
        insert(top, { key: keyString(shifts), score });
      }
      advance(shifts);
    }
    keysTried = end;
    yield progress(keysTried, total, top);
  }

  const candidates: BruteForceCandidate[] = top.map((entry, index) => ({
    rank: index + 1,
    key: entry.key,
    score: entry.score,
    preview: decrypt(letters, entry.key).slice(0, PREVIEW_LETTERS),
  }));

  return {
    keyLength: m,
    keysTried,
    total,
    complete: keysTried === total,
    candidates,
  };
}

// The mean bigram log probability of the decrypted letters under one key. It sums in the same order as
// bigramScore, so the value matches bigramScore of the decrypted text exactly. The loop reads the table
// of pair values and avoids division and modulo per letter.
function scoreKey(
  values: Uint8Array,
  shifts: Uint8Array,
  m: number,
  pairs: Float64Array,
): number {
  const n = values.length;
  let sum = 0;
  let k = 0;
  let prev = (values[0] ?? 0) - (shifts[0] ?? 0);
  if (prev < 0) {
    prev += ALPHABET;
  }
  for (let i = 1; i < n; i++) {
    k = k + 1 === m ? 0 : k + 1;
    let cur = (values[i] ?? 0) - (shifts[k] ?? 0);
    if (cur < 0) {
      cur += ALPHABET;
    }
    sum += pairs[prev * ALPHABET + cur] ?? 0;
    prev = cur;
  }
  return sum / (n - 1);
}

// Every pair's log probability in a flat table, index a * 26 + b. The values are the ones bigramScore uses.
function pairTable(): Float64Array {
  const table = new Float64Array(ALPHABET * ALPHABET);
  for (let a = 0; a < ALPHABET; a++) {
    for (let b = 0; b < ALPHABET; b++) {
      table[a * ALPHABET + b] = logProbability(a, b);
    }
  }
  return table;
}

// Keeps the list sorted by score, highest first. An equal score stays ahead of a later key, so ties are
// in ascending key order.
function insert(top: Scored[], entry: Scored): void {
  let i = top.length;
  while (i > 0 && (top[i - 1]?.score ?? -Infinity) < entry.score) {
    i -= 1;
  }
  top.splice(i, 0, entry);
  if (top.length > TOP_COUNT) {
    top.pop();
  }
}

// Advances the base-26 counter one key. The last letter changes fastest.
function advance(shifts: Uint8Array): void {
  for (let j = shifts.length - 1; j >= 0; j--) {
    const next = (shifts[j] ?? 0) + 1;
    if (next < ALPHABET) {
      shifts[j] = next;
      return;
    }
    shifts[j] = 0;
  }
}

function keyString(shifts: Uint8Array): string {
  let out = "";
  for (const s of shifts) {
    out += String.fromCharCode(65 + s);
  }
  return out;
}

function progress(
  done: number,
  total: number,
  top: readonly Scored[],
): AttackProgress {
  return {
    done,
    total,
    label: `Trying keys: ${formatCount(done)} of ${formatCount(total)}`,
    snapshot: top.map((entry) => ({ key: entry.key, score: entry.score })),
  };
}

// Thousands separators, for example 456,976.
function formatCount(value: number): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}
