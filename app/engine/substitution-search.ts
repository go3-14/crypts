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

export type SearchErrorCode =
  | "restarts-out-of-range"
  | "seed-not-integer"
  | "lock-not-letter"
  | "start-conflicts-with-lock";

// Thrown for a restart count, a seed or a lock that the search cannot use. The value is refused, never
// clamped, so a caller sees the mistake rather than a silently different run.
export class SearchError extends RangeError {
  readonly code: SearchErrorCode;

  constructor(code: SearchErrorCode, message: string) {
    super(message);
    this.name = "SearchError";
    this.code = code;
  }
}

// Search limits, from UI-SPEC C41, C42 and C67 and the research notes (Pattern 3 and 4).
export const SEARCH_STALL_LIMIT = 1000;
export const SEARCH_PROGRESS_EVERY = 500;
export const SEARCH_LOG_LIMIT = 500;
// Restarts: the default and the bounds from UI-SPEC C41. A count outside the bounds is refused.
export const DEFAULT_RESTARTS = 20;
export const MIN_RESTARTS = 1;
export const MAX_RESTARTS = 60;
// Only this many letters of a text are scored (UI-SPEC C67). The key still applies to the whole text.
export const SEARCH_TEXT_LETTER_LIMIT = 400;

const ALPHABET = 26;
const CODE_A = 65;
const CODE_LOWER_A = 97;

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

// A letter the learner has fixed: the cipher letter stands for the plain letter. Both are single
// letters from A to Z, in either case. A locked cipher letter never changes during a search.
export interface SearchLock {
  readonly cipher: string;
  readonly plain: string;
}

// Why no climb ran. A climb needs two free cipher letters to swap. The score of the locked key is still
// reported. free is the number of unlocked cipher letters (0 or 1).
export interface NoClimb {
  readonly reason: "fewer-than-two-free";
  readonly free: number;
}

// One accepted swap. a and b are the two cipher letters whose plain letters were exchanged. before and
// after are the scores around the swap. Every accepted swap strictly raises the score. tried is how many
// swaps the restart had tried when it accepted this one, so the score curve can place it.
export interface AcceptedSwap {
  readonly a: string;
  readonly b: string;
  readonly tried: number;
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
  // Letters the learner has fixed. The start key must already agree with each of them.
  readonly locks?: readonly SearchLock[];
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
  // Set when no climb ran. The result is then the start key, scored once.
  readonly noClimb: NoClimb | null;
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

// The letter index for one ASCII letter in either case, or -1 for anything else. Only ASCII is
// accepted, so a character that some font folds to A to Z is not mistaken for a letter.
function letterIndex(raw: string): number {
  if (raw.length !== 1) return -1;
  const code = raw.charCodeAt(0);
  if (code >= CODE_LOWER_A && code < CODE_LOWER_A + ALPHABET)
    return code - CODE_LOWER_A;
  return code >= CODE_A && code < CODE_A + ALPHABET ? code - CODE_A : -1;
}

// For each cipher letter index, the plain letter index it is locked to, or -1 when it is free. A letter
// that is not A to Z is a SearchError. A cipher letter or a plain letter that is locked twice is a
// SubstitutionKeyError with the duplicate reason that validateKey uses. A lock set is partial, so there
// are no missing letters to name, and the repeated letters are named instead.
function lockedPlainOfCipher(locks: readonly SearchLock[]): Int8Array {
  const plainOfCipher = new Int8Array(ALPHABET).fill(-1);
  const cipherCount = new Array<number>(ALPHABET).fill(0);
  const plainCount = new Array<number>(ALPHABET).fill(0);
  for (const lock of locks) {
    const cipher = letterIndex(lock.cipher);
    const plain = letterIndex(lock.plain);
    if (cipher < 0 || plain < 0) {
      throw new SearchError(
        "lock-not-letter",
        `A lock must name one letter from A to Z, not "${lock.cipher}" for "${lock.plain}".`,
      );
    }
    cipherCount[cipher] = (cipherCount[cipher] ?? 0) + 1;
    plainCount[plain] = (plainCount[plain] ?? 0) + 1;
    plainOfCipher[cipher] = plain;
  }
  const repeated: { letter: string; count: number }[] = [];
  for (let index = 0; index < ALPHABET; index++) {
    const count = Math.max(cipherCount[index] ?? 0, plainCount[index] ?? 0);
    if (count > 1) repeated.push({ letter: letterAt(index), count });
  }
  if (repeated.length > 0) {
    throw new SubstitutionKeyError({
      valid: false,
      reason: "duplicate",
      repeated,
      missing: [],
    });
  }
  return plainOfCipher;
}

// A random start key that keeps every lock. The free cipher letters take the plain letters that no lock
// uses, in a seeded random order (Fisher-Yates with the generator), so the start is always a valid key.
// The key is checked with validateKey before it is returned.
export function lockedStartKey(locks: readonly SearchLock[], rng: Rng): string {
  const plainOfCipher = lockedPlainOfCipher(locks);
  const plainOf = new Uint8Array(ALPHABET);
  const usedPlain = new Uint8Array(ALPHABET);
  for (let cipher = 0; cipher < ALPHABET; cipher++) {
    const plain = plainOfCipher[cipher] ?? -1;
    if (plain >= 0) {
      plainOf[cipher] = plain;
      usedPlain[plain] = 1;
    }
  }
  const freePlain: number[] = [];
  for (let plain = 0; plain < ALPHABET; plain++) {
    if (usedPlain[plain] === 0) freePlain.push(plain);
  }
  for (let i = freePlain.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const held = freePlain[i] ?? 0;
    freePlain[i] = freePlain[j] ?? 0;
    freePlain[j] = held;
  }
  let next = 0;
  for (let cipher = 0; cipher < ALPHABET; cipher++) {
    if ((plainOfCipher[cipher] ?? -1) < 0) {
      plainOf[cipher] = freePlain[next] ?? 0;
      next++;
    }
  }
  const check = validateKey(keyFromMap(plainOf));
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  return check.key;
}

// The text positions of each cipher letter, so that a swap rewrites only the positions it touches. A
// cipher letter outside 0 to 25 is refused, because it has no positions to track.
function positionsByCipher(cipher: Uint8Array): Uint32Array[] {
  const counts = new Array<number>(ALPHABET).fill(0);
  for (const letter of cipher) {
    if (letter >= ALPHABET) {
      throw new RangeError(
        `Cipher letter indices must be 0 to 25, not ${letter}.`,
      );
    }
    counts[letter] = (counts[letter] ?? 0) + 1;
  }
  const lists = counts.map((count) => new Uint32Array(count));
  const filled = new Array<number>(ALPHABET).fill(0);
  for (let position = 0; position < cipher.length; position++) {
    const letter = cipher[position] ?? 0;
    const list = lists[letter];
    if (list) {
      list[filled[letter] ?? 0] = position;
      filled[letter] = (filled[letter] ?? 0) + 1;
    }
  }
  return lists;
}

// Decodes the cipher into the buffer with the map and asks the injected function for the score.
function scoreMap(
  plainOf: Uint8Array,
  cipher: Uint8Array,
  buffer: Uint8Array,
  scoreFn: ScoreFn,
): number {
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
  // Locks are checked before any candidate is scored, so a refused lock set costs no evaluation.
  const lockedOf = lockedPlainOfCipher(options.locks ?? []);
  const startKey = check.key;
  const plainOf = decodeMap(startKey);
  for (let index = 0; index < ALPHABET; index++) {
    const plain = lockedOf[index] ?? -1;
    if (plain >= 0 && plainOf[index] !== plain) {
      throw new SearchError(
        "start-conflicts-with-lock",
        `The start key gives cipher ${letterAt(index)} a different plain letter from its lock.`,
      );
    }
  }
  const free: number[] = [];
  for (let index = 0; index < ALPHABET; index++) {
    if ((lockedOf[index] ?? -1) < 0) free.push(index);
  }
  const buffer = new Uint8Array(cipher.length);
  const positions = positionsByCipher(cipher);

  const startScore = scoreMap(plainOf, cipher, buffer, scoreFn);
  // Writes one cipher letter's plain letter into the buffer at that letter's positions. A swap changes
  // only the two cipher letters it exchanges, so the rest of the buffer is already right.
  const rewrite = (cipherIndex: number): void => {
    const plain = plainOf[cipherIndex] ?? 0;
    for (const position of positions[cipherIndex] ?? []) {
      buffer[position] = plain;
    }
  };
  const noClimb: NoClimb | null =
    free.length < 2
      ? { reason: "fewer-than-two-free", free: free.length }
      : null;
  let evaluations = 1;
  let swapsTried = 0;
  let acceptedSwaps = 0;
  let stalled = 0;
  let bestScore = startScore;
  let bestKey = startKey;
  const swaps: AcceptedSwap[] = [];
  let swapLogTruncated = false;

  while (noClimb === null && stalled < SEARCH_STALL_LIMIT) {
    // Two distinct free cipher letters, chosen uniformly.
    const ia = Math.floor(rng() * free.length);
    let ib = Math.floor(rng() * (free.length - 1));
    if (ib >= ia) ib++;
    const a = free[ia] ?? 0;
    const b = free[ib] ?? 0;

    const plainA = plainOf[a] ?? 0;
    plainOf[a] = plainOf[b] ?? 0;
    plainOf[b] = plainA;

    rewrite(a);
    rewrite(b);
    const score = scoreFn(buffer);
    evaluations++;
    swapsTried++;

    if (score > bestScore) {
      if (swaps.length < SEARCH_LOG_LIMIT) {
        swaps.push({
          a: letterAt(a),
          b: letterAt(b),
          tried: swapsTried,
          before: bestScore,
          after: score,
        });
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
      rewrite(a);
      rewrite(b);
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
    noClimb,
  };
}

// The letters of a text, as indices 0 to 25, cut to the first SEARCH_TEXT_LETTER_LIMIT letters for
// scoring. Other characters are not letters for the search and are skipped. The totals are reported so
// the page can say when the text was cut.
export interface PreparedText {
  readonly letters: Uint8Array;
  readonly totalLetters: number;
  readonly scoredLetters: number;
  readonly truncated: boolean;
}

export function prepareText(text: string): PreparedText {
  const all: number[] = [];
  for (const ch of text) {
    const index = letterIndex(ch);
    if (index >= 0) all.push(index);
  }
  const scored = Math.min(all.length, SEARCH_TEXT_LETTER_LIMIT);
  return {
    letters: Uint8Array.from(all.slice(0, scored)),
    totalLetters: all.length,
    scoredLetters: scored,
    truncated: all.length > scored,
  };
}

// The score of one key for the given cipher letters, computed the same way the climb computes it. Used
// to check a replay, and to score a key a learner typed.
export function scoreKey(
  cipher: Uint8Array,
  key: string,
  scoreFn: ScoreFn,
): number {
  const check = validateKey(key);
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  return scoreMap(
    decodeMap(check.key),
    cipher,
    new Uint8Array(cipher.length),
    scoreFn,
  );
}

// The key after one swap of two cipher letters. It exchanges the two cipher letters wherever they stand
// in the key string, which is the same change the climb makes to its decryption map.
export function swapCipherLetters(key: string, a: string, b: string): string {
  const check = validateKey(key);
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  return Array.from(check.key, (ch) => (ch === a ? b : ch === b ? a : ch)).join(
    "",
  );
}

// The key after applying a restart's accepted swaps, in order, from its start key. Replaying a full
// log gives the restart's final key. A log that was cut at SEARCH_LOG_LIMIT gives only the first part,
// so a replay past the cut is done by rerunning the seed (rerunRestart).
export function replaySwaps(
  startKey: string,
  swaps: readonly AcceptedSwap[],
): string {
  let key = startKey;
  for (const swap of swaps) {
    key = swapCipherLetters(key, swap.a, swap.b);
  }
  return key;
}

// A restart's seed, derived from the run's seed and the restart's 0-based index. Nearby run seeds and
// nearby restarts give unrelated seeds, because the bits are mixed (murmur3 finaliser).
function deriveRestartSeed(seed: number, index: number): number {
  let h = ((seed >>> 0) ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

// One full restart from a seed: the seeded generator draws a start key that keeps the locks, then the
// climb runs with the same generator. The same seed, cipher and locks always give the same restart.
function climbFromSeed(
  seed: number,
  cipher: Uint8Array,
  scoreFn: ScoreFn,
  locks: readonly SearchLock[],
  onProgress?: (snapshot: ClimbSnapshot) => void,
): ClimbResult {
  const rng = mulberry32(seed);
  const start = lockedStartKey(locks, rng);
  return hillClimb(start, scoreFn, rng, { cipher, locks, onProgress });
}

// Reruns one restart from the seed that runSearch reported for it. The result equals that restart,
// including its swap log. This is the replay path for a log that was cut at SEARCH_LOG_LIMIT.
export function rerunRestart(
  text: string,
  scoreFn: ScoreFn,
  seed: number,
  locks: readonly SearchLock[] = [],
): ClimbResult {
  return climbFromSeed(seed, prepareText(text).letters, scoreFn, locks);
}

export interface RestartOptions {
  // The run seed. The same seed, text and locks always give the same result.
  readonly seed: number;
  // 1 to 60, default 20. Any other value is refused with a SearchError, not clamped.
  readonly restarts?: number;
  readonly locks?: readonly SearchLock[];
  readonly onProgress?: (progress: SearchProgress) => void;
  readonly onRestart?: (result: RestartResult) => void;
}

// Progress across the whole run. restart is 1-based. bestKey and bestScore are the best over every
// restart so far, not only the running one. currentKey and currentScore belong to the running restart
// alone, so the current score falls when a new restart begins.
export interface SearchProgress {
  readonly restart: number;
  readonly restarts: number;
  readonly swapsTried: number;
  readonly evaluations: number;
  readonly currentKey: string;
  readonly currentScore: number;
  readonly bestKey: string;
  readonly bestScore: number;
}

export interface RestartResult {
  // 1-based position of the restart in the run.
  readonly restart: number;
  // The seed that rerunRestart takes to reproduce this restart.
  readonly seed: number;
  readonly startKey: string;
  readonly startScore: number;
  readonly bestKey: string;
  readonly bestScore: number;
  readonly evaluations: number;
  readonly swapsTried: number;
  readonly acceptedSwaps: number;
  readonly swaps: readonly AcceptedSwap[];
  readonly swapLogTruncated: boolean;
  readonly noClimb: NoClimb | null;
}

export interface SearchResult {
  // The best candidate the search found: the highest score over the restarts, and the earliest restart
  // on a tie. The search cannot know the learner's real key, so it names this a candidate only.
  readonly bestCandidate: {
    readonly key: string;
    readonly score: number;
    readonly restart: number;
  };
  readonly restarts: readonly RestartResult[];
  readonly totalLetters: number;
  readonly scoredLetters: number;
  readonly truncated: boolean;
}

// Runs the requested number of restarts, each a hill climb from a fresh seeded start key, and returns
// every restart with the best candidate. The inputs are checked before any work: the restart count, the
// seed and the locks. A restart count outside 1 to 60 is a SearchError, and nothing is clamped.
export function runRestarts(
  text: string,
  scoreFn: ScoreFn,
  options: RestartOptions,
): SearchResult {
  const restartCount = options.restarts ?? DEFAULT_RESTARTS;
  if (
    !Number.isInteger(restartCount) ||
    restartCount < MIN_RESTARTS ||
    restartCount > MAX_RESTARTS
  ) {
    throw new SearchError(
      "restarts-out-of-range",
      `The restart count must be a whole number from ${MIN_RESTARTS} to ${MAX_RESTARTS}, not ${restartCount}.`,
    );
  }
  if (!Number.isInteger(options.seed)) {
    throw new SearchError(
      "seed-not-integer",
      `The seed must be a whole number, not ${options.seed}.`,
    );
  }
  const locks = options.locks ?? [];
  lockedPlainOfCipher(locks);

  const prepared = prepareText(text);
  const results: RestartResult[] = [];
  let best: { key: string; score: number; restart: number } | null = null;

  for (let index = 0; index < restartCount; index++) {
    const restart = index + 1;
    const seed = deriveRestartSeed(options.seed, index);
    const climb = climbFromSeed(
      seed,
      prepared.letters,
      scoreFn,
      locks,
      (snapshot) => {
        const overall =
          best !== null && best.score >= snapshot.bestScore
            ? best
            : { key: snapshot.bestKey, score: snapshot.bestScore };
        options.onProgress?.({
          restart,
          restarts: restartCount,
          swapsTried: snapshot.swapsTried,
          evaluations: snapshot.evaluations,
          currentKey: snapshot.bestKey,
          currentScore: snapshot.bestScore,
          bestKey: overall.key,
          bestScore: overall.score,
        });
      },
    );
    const result: RestartResult = {
      restart,
      seed,
      startKey: climb.startKey,
      startScore: climb.startScore,
      bestKey: climb.bestKey,
      bestScore: climb.bestScore,
      evaluations: climb.evaluations,
      swapsTried: climb.swapsTried,
      acceptedSwaps: climb.acceptedSwaps,
      swaps: climb.swaps,
      swapLogTruncated: climb.swapLogTruncated,
      noClimb: climb.noClimb,
    };
    results.push(result);
    // Strictly greater, so on a tie the earlier restart keeps the place.
    if (best === null || climb.bestScore > best.score) {
      best = { key: climb.bestKey, score: climb.bestScore, restart };
    }
    options.onRestart?.(result);
  }

  if (best === null) {
    throw new SearchError(
      "restarts-out-of-range",
      "The search ran no restart.",
    );
  }
  return {
    bestCandidate: best,
    restarts: results,
    totalLetters: prepared.totalLetters,
    scoredLetters: prepared.scoredLetters,
    truncated: prepared.truncated,
  };
}
