// Playfair key search: one simulated annealing run over the 5 by 5 square, scored on the decrypt.
// Pure TypeScript: no DOM, no React and no UI imports. Every random choice comes from the seeded
// generator in rng.ts, so the same seed and the same text always give the same square.

import { seededRandom } from "./rng";
import { playfairDecrypt } from "./playfair";

// The search refuses longer text. It is the Playfair limit, not the substitution limit of 400.
export const PLAYFAIR_SEARCH_LETTER_LIMIT = 1000;

// The square has 25 cells, row by row. I and J share a cell, so the start holds A to Z without J.
const SIDE = 5;
const CELLS = SIDE * SIDE;
const ALPHABET_SIZE = 26;
const CODE_J = 9;
const CODE_I = 8;

// Temperature runs from T0 = letters / 15 to T1 = letters / 150, the research schedule.
const T0_DIVISOR = 15;
const T1_DIVISOR = 150;

// Move probabilities from the research moves. They sum to 1.
export const PLAYFAIR_MOVES = {
  swapCells: 0.85,
  swapRows: 0.05,
  swapColumns: 0.05,
  reverse: 0.05,
} as const;

export type ScoreFn = (plain: Uint8Array) => number;

// The annealer's temperature at iteration `iteration` (counted from 0) of `iterations`. The first
// iteration has T0 and the last has T1, falling exponentially in between.
export function playfairTemperature(
  letters: number,
  iteration: number,
  iterations: number,
): number {
  const t0 = letters / T0_DIVISOR;
  const t1 = letters / T1_DIVISOR;
  if (iterations <= 1) return t0;
  const fraction = Math.min(1, Math.max(0, iteration / (iterations - 1)));
  return t0 * Math.pow(t1 / t0, fraction);
}

// The number of annealing iterations for a text: the budget spread over its letters, rounded up.
export function playfairIterations(letters: number, budget: number): number {
  if (letters <= 0) return 0;
  return Math.ceil(budget / letters);
}

// Letter codes for A to Z (0 to 25), with J written as I. Every other character is dropped.
export function ciphertextCodes(text: string): number[] {
  const codes: number[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    let upper = -1;
    if (code >= 65 && code <= 90) {
      upper = code;
    } else if (code >= 97 && code <= 122) {
      upper = code - 32;
    }
    if (upper === -1) continue;
    let letter = upper - 65;
    if (letter === CODE_J) letter = CODE_I;
    codes.push(letter);
  }
  return codes;
}

// A random start: a Fisher-Yates shuffle of the 25 letters without J, from the seeded generator.
function randomSquare(random: () => number): Uint8Array {
  const letters: number[] = [];
  for (let code = 0; code < ALPHABET_SIZE; code++) {
    if (code !== CODE_J) letters.push(code);
  }
  for (let i = letters.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const held = letters[i] ?? 0;
    letters[i] = letters[j] ?? 0;
    letters[j] = held;
  }
  const square = new Uint8Array(CELLS);
  for (let i = 0; i < CELLS; i++) {
    square[i] = letters[i] ?? 0;
  }
  return square;
}

// Applies one research move to the square in place. The choice and its positions come from the
// seeded generator, so the same run makes the same moves.
function applyMove(square: Uint8Array, random: () => number): void {
  const pick = random();
  if (pick < PLAYFAIR_MOVES.swapCells) {
    const i = Math.floor(random() * CELLS);
    const j = (i + 1 + Math.floor(random() * (CELLS - 1))) % CELLS;
    swap(square, i, j);
    return;
  }
  if (pick < PLAYFAIR_MOVES.swapCells + PLAYFAIR_MOVES.swapRows) {
    const r1 = Math.floor(random() * SIDE);
    const r2 = (r1 + 1 + Math.floor(random() * (SIDE - 1))) % SIDE;
    for (let c = 0; c < SIDE; c++) {
      swap(square, r1 * SIDE + c, r2 * SIDE + c);
    }
    return;
  }
  if (
    pick <
    PLAYFAIR_MOVES.swapCells +
      PLAYFAIR_MOVES.swapRows +
      PLAYFAIR_MOVES.swapColumns
  ) {
    const c1 = Math.floor(random() * SIDE);
    const c2 = (c1 + 1 + Math.floor(random() * (SIDE - 1))) % SIDE;
    for (let r = 0; r < SIDE; r++) {
      swap(square, r * SIDE + c1, r * SIDE + c2);
    }
    return;
  }
  // Reverse: turn the square upside down (the order of the rows) or mirror it (the order of the columns).
  if (random() < 0.5) {
    for (let r = 0; r < Math.floor(SIDE / 2); r++) {
      const other = SIDE - 1 - r;
      for (let c = 0; c < SIDE; c++) {
        swap(square, r * SIDE + c, other * SIDE + c);
      }
    }
  } else {
    for (let c = 0; c < Math.floor(SIDE / 2); c++) {
      const other = SIDE - 1 - c;
      for (let r = 0; r < SIDE; r++) {
        swap(square, r * SIDE + c, r * SIDE + other);
      }
    }
  }
}

function swap(square: Uint8Array, i: number, j: number): void {
  const held = square[i] ?? 0;
  square[i] = square[j] ?? 0;
  square[j] = held;
}

// Where each letter code sits in a square. J has no cell and is never in a ciphertext.
function positionsOf(square: Uint8Array, positions: Uint8Array): void {
  for (let cell = 0; cell < CELLS; cell++) {
    positions[square[cell] ?? 0] = cell;
  }
}

// Decrypts the ciphertext pairs with a square into `plain`, using the rule of playfairPairRule with
// encrypt false. The result is the same as playfairDecrypt, without building strings in the loop.
function decryptInto(
  ciphertext: Uint8Array,
  square: Uint8Array,
  positions: Uint8Array,
  plain: Uint8Array,
): void {
  for (let i = 0; i < ciphertext.length; i += 2) {
    const a = positions[ciphertext[i] ?? 0] ?? 0;
    const b = positions[ciphertext[i + 1] ?? 0] ?? 0;
    const ra = Math.floor(a / SIDE);
    const ca = a % SIDE;
    const rb = Math.floor(b / SIDE);
    const cb = b % SIDE;
    let outA: number;
    let outB: number;
    if (ra === rb) {
      outA = ra * SIDE + ((ca + SIDE - 1) % SIDE);
      outB = rb * SIDE + ((cb + SIDE - 1) % SIDE);
    } else if (ca === cb) {
      outA = ((ra + SIDE - 1) % SIDE) * SIDE + ca;
      outB = ((rb + SIDE - 1) % SIDE) * SIDE + cb;
    } else {
      outA = ra * SIDE + cb;
      outB = rb * SIDE + ca;
    }
    plain[i] = square[outA] ?? 0;
    plain[i + 1] = square[outB] ?? 0;
  }
}

export interface PlayfairAnnealResult {
  // The best square, 25 letters row by row with J left out.
  readonly square: string;
  readonly score: number;
  readonly acceptedMoves: number;
  readonly iterations: number;
}

// One annealing run, advanced in steps so a worker can yield between them. The run is fully
// determined by the ciphertext, the score function, the seed and the iteration count.
export class PlayfairAnneal {
  readonly total: number;
  // Called each time the best score rises. It gets the number of iterations finished at that point (counted
  // from 1), the new best score and the best square as 25 letters. The search page reads this for its replay.
  onNewBest: ((steps: number, score: number, square: string) => void) | null =
    null;
  private readonly letters: number;
  private readonly ciphertext: Uint8Array;
  private readonly scoreFn: ScoreFn;
  private readonly random: () => number;
  private current: Uint8Array;
  private candidate: Uint8Array;
  private readonly positions: Uint8Array;
  private readonly plain: Uint8Array;
  private currentScore: number;
  private bestSquare: Uint8Array;
  private bestScore: number;
  private accepted: number;
  private completed: number;

  constructor(
    ciphertext: Uint8Array,
    scoreFn: ScoreFn,
    seed: number,
    iterations: number,
  ) {
    // A Playfair ciphertext is read in pairs, so an odd count has no last pair to decrypt (B-20).
    if (ciphertext.length % 2 !== 0) {
      throw new RangeError(
        "A Playfair ciphertext needs an even number of letters.",
      );
    }
    this.ciphertext = ciphertext;
    this.letters = ciphertext.length;
    this.scoreFn = scoreFn;
    this.total = iterations;
    this.random = seededRandom(seed);
    this.current = randomSquare(this.random);
    this.candidate = new Uint8Array(CELLS);
    this.positions = new Uint8Array(ALPHABET_SIZE);
    this.plain = new Uint8Array(this.letters);
    this.currentScore = this.scoreOf(this.current);
    this.bestSquare = this.current.slice();
    this.bestScore = this.currentScore;
    this.accepted = 0;
    this.completed = 0;
  }

  // Iterations finished so far.
  get done(): number {
    return this.completed;
  }

  // Accepted moves so far.
  get acceptedMoves(): number {
    return this.accepted;
  }

  // The best square seen, with its score.
  get best(): { square: string; score: number } {
    return { square: squareText(this.bestSquare), score: this.bestScore };
  }

  // Runs up to `count` more iterations.
  step(count: number): void {
    const end = Math.min(this.total, this.completed + count);
    while (this.completed < end) {
      this.iterate();
      this.completed += 1;
    }
  }

  private scoreOf(square: Uint8Array): number {
    positionsOf(square, this.positions);
    decryptInto(this.ciphertext, square, this.positions, this.plain);
    return this.scoreFn(this.plain);
  }

  private iterate(): void {
    this.candidate.set(this.current);
    applyMove(this.candidate, this.random);
    const candidateScore = this.scoreOf(this.candidate);
    const temperature = playfairTemperature(
      this.letters,
      this.completed,
      this.total,
    );
    const difference = candidateScore - this.currentScore;
    const accept =
      difference >= 0 || this.random() < Math.exp(difference / temperature);
    if (!accept) return;
    this.current.set(this.candidate);
    this.currentScore = candidateScore;
    this.accepted += 1;
    if (candidateScore > this.bestScore) {
      this.bestScore = candidateScore;
      this.bestSquare.set(this.candidate);
      this.onNewBest?.(
        this.completed + 1,
        candidateScore,
        squareText(this.bestSquare),
      );
    }
  }
}

function squareText(square: Uint8Array): string {
  let text = "";
  for (let cell = 0; cell < CELLS; cell++) {
    text += String.fromCharCode(65 + (square[cell] ?? 0));
  }
  return text;
}

// Runs one annealing run to the end and returns its best square. Used by tests and the engine
// callers that do not need progress.
export function anneal(
  ciphertext: Uint8Array,
  scoreFn: ScoreFn,
  seed: number,
  iterations: number,
): PlayfairAnnealResult {
  const run = new PlayfairAnneal(ciphertext, scoreFn, seed, iterations);
  run.step(iterations);
  const best = run.best;
  return {
    square: best.square,
    score: best.score,
    acceptedMoves: run.acceptedMoves,
    iterations,
  };
}

// The decrypt of a ciphertext under a 25 letter square. The square is given as a keyword, which
// playfairSquare keeps as the square unchanged, because it has no repeats and no J.
export function decryptWithSquare(ciphertext: string, square: string): string {
  return playfairDecrypt(ciphertext, square);
}
