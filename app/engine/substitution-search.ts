// Hill climb and restarts for the simple substitution break. Pure engine code: no DOM types, no worker
// code and no UI imports (enforced by the engine tsconfig). The scoring function is injected, so this
// module never loads the quadgram table. The worker (plan 03-24) supplies the table.
//
// Two conventions are used, and they are kept apart on purpose:
// - A key is the encryption key used everywhere else in the site: index is the plain letter, value is
//   the cipher letter for it (see substitution.ts).
// - The search works on the decryption map, the cipher letter to plain letter guess the learner
//   thinks is right (see hand/board.ts). A swap exchanges the plain letters of two cipher letters. In
//   key terms the same swap exchanges those two cipher letters inside the key string.

import { validateKey, SubstitutionKeyError } from "./substitution";

// Search limits, from UI-SPEC C41, C42 and C67 and the research notes (Pattern 3 and 4).
export const SEARCH_STALL_LIMIT = 1000;
export const SEARCH_PROGRESS_EVERY = 500;
export const SEARCH_LOG_LIMIT = 500;

const ALPHABET = 26;
const CODE_A = 65;

export type Rng = () => number;

// Mulberry32, a small seeded generator. It returns numbers in [0, 1). The same seed always gives the
// same sequence. This is the generator the measuring scripts use, so the engine and the scripts agree.
export function mulberry32(seed: number): Rng {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The score of a candidate. It receives the decoded plain text as letter indices 0 to 25, one per
// scored letter, in a buffer the search reuses. The function must not keep a reference to it. Higher is
// closer to English.
export type ScoreFn = (plain: Uint8Array) => number;

// One accepted swap. a and b are the two cipher letters whose plain letters were exchanged. before and
// after are the scores around the swap. Every accepted swap strictly raises the score.
export interface AcceptedSwap {
  readonly a: string;
  readonly b: string;
  readonly before: number;
  readonly after: number;
}

export interface ClimbSnapshot {
  // Scored candidates so far, including the start key.
  readonly evaluations: number;
  // Candidate swaps scored so far (evaluations minus the start key).
  readonly swapsTried: number;
  readonly bestKey: string;
  readonly bestScore: number;
}

export interface ClimbOptions {
  // Cipher letters as indices 0 to 25, the letters that are scored.
  readonly cipher: Uint8Array;
  readonly onProgress?: (snapshot: ClimbSnapshot) => void;
}

export interface ClimbResult {
  readonly startKey: string;
  readonly startScore: number;
  readonly bestKey: string;
  readonly bestScore: number;
  readonly evaluations: number;
  readonly swapsTried: number;
  readonly acceptedSwaps: number;
  // The first SEARCH_LOG_LIMIT accepted swaps, in order. swapLogTruncated is true when there were more.
  readonly swaps: readonly AcceptedSwap[];
  readonly swapLogTruncated: boolean;
}

function letterAt(index: number): string {
  return String.fromCharCode(CODE_A + index);
}

// For each cipher letter index, the plain letter index it currently stands for.
function decodeMap(key: string): Uint8Array {
  const plainOf = new Uint8Array(ALPHABET);
  for (let plain = 0; plain < ALPHABET; plain++) {
    plainOf[key.charCodeAt(plain) - CODE_A] = plain;
  }
  return plainOf;
}

// The key string (plain index to cipher letter) for a decryption map.
function keyFromMap(plainOf: Uint8Array): string {
  const cipherOf = new Array<string>(ALPHABET).fill("");
  for (let cipher = 0; cipher < ALPHABET; cipher++) {
    cipherOf[plainOf[cipher] ?? 0] = letterAt(cipher);
  }
  return cipherOf.join("");
}

// Decodes the cipher into the buffer with the map and asks the injected function for the score.
function scoreMap(plainOf: Uint8Array, cipher: Uint8Array, buffer: Uint8Array, scoreFn: ScoreFn): number {
  for (let i = 0; i < cipher.length; i++) {
    buffer[i] = plainOf[cipher[i] ?? 0] ?? 0;
  }
  return scoreFn(buffer);
}

// One hill climb from a validated start key. Two cipher letters are picked at random with the seeded
// generator and their plain letters are exchanged. The swap is kept only when the score strictly
// improves. The climb stops after SEARCH_STALL_LIMIT consecutive swaps that do not improve.
// The current key is always the best key, because only strict improvements are kept.
export function hillClimb(
  start: string,
  scoreFn: ScoreFn,
  rng: Rng,
  options: ClimbOptions,
): ClimbResult {
  const check = validateKey(start);
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  const { cipher, onProgress } = options;
  const startKey = check.key;
  const plainOf = decodeMap(startKey);
  const buffer = new Uint8Array(cipher.length);

  const startScore = scoreMap(plainOf, cipher, buffer, scoreFn);
  let evaluations = 1;
  let swapsTried = 0;
  let acceptedSwaps = 0;
  let stalled = 0;
  let bestScore = startScore;
  let bestKey = startKey;
  const swaps: AcceptedSwap[] = [];
  let swapLogTruncated = false;

  while (stalled < SEARCH_STALL_LIMIT) {
    const a = Math.floor(rng() * ALPHABET);
    let b = Math.floor(rng() * (ALPHABET - 1));
    if (b >= a) b++;

    const plainA = plainOf[a] ?? 0;
    plainOf[a] = plainOf[b] ?? 0;
    plainOf[b] = plainA;

    const score = scoreMap(plainOf, cipher, buffer, scoreFn);
    evaluations++;
    swapsTried++;

    if (score > bestScore) {
      if (swaps.length < SEARCH_LOG_LIMIT) {
        swaps.push({ a: letterAt(a), b: letterAt(b), before: bestScore, after: score });
      } else {
        swapLogTruncated = true;
      }
      bestScore = score;
      acceptedSwaps++;
      stalled = 0;
      bestKey = keyFromMap(plainOf);
    } else {
      plainOf[b] = plainOf[a] ?? 0;
      plainOf[a] = plainA;
      stalled++;
    }

    if (onProgress && evaluations % SEARCH_PROGRESS_EVERY === 0) {
      onProgress({ evaluations, swapsTried, bestKey, bestScore });
    }
  }

  return {
    startKey,
    startScore,
    bestKey,
    bestScore,
    evaluations,
    swapsTried,
    acceptedSwaps,
    swaps,
    swapLogTruncated,
  };
}
