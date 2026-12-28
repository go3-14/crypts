// The Enigma ciphertext-only search, as code. Pure TypeScript: no DOM, no UI, no registry.
//
// Stage 1 scores every rotor order (60) and every window start (17,576), 1,054,560 candidates in all, with
// the rings assumed AAA and no plugboard. The score is the index of coincidence of the machine output. The
// output table for one order is built once and dropped after its starts are scored.
//
// Stage 2 takes the best stage 1 candidates in rank order. For each one it runs a plugboard hill climb with
// ENIGMA_RESTARTS restarts and at most ENIGMA_PLUG_CAP pairs, scored by a caller's score function (the page
// passes the quadgram score). The climb only accepts moves that raise the score.
//
// The rings are not searched. The search never tries a ring setting other than AAA (D-04).
import {
  REFLECTOR_B,
  ROTOR_NAMES,
  ROTOR_NOTCHES,
  ROTOR_WIRINGS,
  type EnigmaOrder,
  type RotorName,
} from "./enigma";
import { seededRandom } from "./rng";
import type { ScoreFn } from "./substitution-search";

export const ENIGMA_STAGE_ONE_KEEP = 20;
export const ENIGMA_RESTARTS = 20;
export const ENIGMA_PLUG_CAP = 4;
export const ENIGMA_SEARCH_LETTER_LIMIT = 1000;

const SIZE = 26;
// The window starts: three letters, so 26 times 26 times 26.
export const ENIGMA_STARTS = SIZE * SIZE * SIZE;
const CLIMB_TOLERANCE = 1e-9;

// Every order of three distinct rotors, left, middle, right. 5 times 4 times 3, so 60.
export const ORDERS: readonly EnigmaOrder[] = (() => {
  const out: EnigmaOrder[] = [];
  for (const a of ROTOR_NAMES) {
    for (const b of ROTOR_NAMES) {
      for (const c of ROTOR_NAMES) {
        if (a !== b && b !== c && a !== c) out.push([a, b, c]);
      }
    }
  }
  return out;
})();

// A window as three letter codes 0 to 25, left, middle, right.
export type WindowCodes = readonly [number, number, number];

interface RotorArrays {
  // Forward wiring: input contact to output letter.
  fwd: Uint8Array;
  // Backward wiring: the inverse of fwd.
  bwd: Uint8Array;
  // The notch position as a letter code.
  notch: number;
}

function letterCode(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

function rotorArrays(name: RotorName): RotorArrays {
  const fwd = new Uint8Array(SIZE);
  const bwd = new Uint8Array(SIZE);
  const wiring = ROTOR_WIRINGS[name];
  for (let i = 0; i < SIZE; i++) {
    const out = letterCode(wiring.charAt(i));
    fwd[i] = out;
    bwd[out] = i;
  }
  return { fwd, bwd, notch: letterCode(ROTOR_NOTCHES[name]) };
}

const ROTORS: Readonly<Record<RotorName, RotorArrays>> = {
  I: rotorArrays("I"),
  II: rotorArrays("II"),
  III: rotorArrays("III"),
  IV: rotorArrays("IV"),
  V: rotorArrays("V"),
};

const REFLECTOR = Uint8Array.from(
  Array.from(REFLECTOR_B, (letter) => letterCode(letter)),
);

// The letter codes of a string of capital letters. Anything else is refused.
export function lettersToCodes(letters: string): Uint8Array {
  const codes = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i++) {
    const code = letterCode(letters.charAt(i));
    if (code < 0 || code >= SIZE) {
      throw new RangeError(
        `the search takes capital letters A to Z, found "${letters.charAt(i)}"`,
      );
    }
    codes[i] = code;
  }
  return codes;
}

// One pass through the rotors and the reflector, with the rings at AAA and no plugboard. Offsets equal the
// window positions because the rings are zero.
function signal(
  rotors: readonly [RotorArrays, RotorArrays, RotorArrays],
  window: WindowCodes,
  input: number,
): number {
  const [left, middle, right] = rotors;
  const [offLeft, offMiddle, offRight] = window;
  let x = input;
  x = (right.fwd[(x + offRight) % SIZE]! - offRight + SIZE) % SIZE;
  x = (middle.fwd[(x + offMiddle) % SIZE]! - offMiddle + SIZE) % SIZE;
  x = (left.fwd[(x + offLeft) % SIZE]! - offLeft + SIZE) % SIZE;
  x = REFLECTOR[x] ?? 0;
  x = (left.bwd[(x + offLeft) % SIZE]! - offLeft + SIZE) % SIZE;
  x = (middle.bwd[(x + offMiddle) % SIZE]! - offMiddle + SIZE) % SIZE;
  x = (right.bwd[(x + offRight) % SIZE]! - offRight + SIZE) % SIZE;
  return x;
}

function rotorsOf(order: EnigmaOrder): [RotorArrays, RotorArrays, RotorArrays] {
  return [ROTORS[order[0]], ROTORS[order[1]], ROTORS[order[2]]];
}

// The window codes for a window start, given as the index s = l * 676 + m * 26 + r.
export function windowOfStart(start: number): WindowCodes {
  return [
    Math.floor(start / (SIZE * SIZE)),
    Math.floor((start % (SIZE * SIZE)) / SIZE),
    start % SIZE,
  ];
}

// The output table of one order with the rings at AAA and no plugboard. Entry start * 26 + x is the letter
// the machine gives for input x when the window is at the given start, after the rotors have stepped. Built
// once per order and dropped after its starts are scored.
export function enigmaOrderTable(order: EnigmaOrder): Uint8Array {
  const rotors = rotorsOf(order);
  const table = new Uint8Array(ENIGMA_STARTS * SIZE);
  for (let start = 0; start < ENIGMA_STARTS; start++) {
    const window = windowOfStart(start);
    for (let x = 0; x < SIZE; x++) {
      table[start * SIZE + x] = signal(rotors, window, x);
    }
  }
  return table;
}

// Scores the window starts from `from` up to `to` (exclusive) for one order, writing each index of coincidence
// at out[base + start]. The rotors step before each letter, as the engine does, so the table is read at the
// stepped window.
export function scoreStarts(
  table: Uint8Array,
  order: EnigmaOrder,
  cipher: Uint8Array,
  from: number,
  to: number,
  out: Float64Array,
  base: number,
): void {
  const notchMiddle = ROTORS[order[1]].notch;
  const notchRight = ROTORS[order[2]].notch;
  const n = cipher.length;
  const denominator = n * (n - 1);
  const counts = new Int32Array(SIZE);
  for (let start = from; start < to; start++) {
    let l = Math.floor(start / (SIZE * SIZE));
    let m = Math.floor((start % (SIZE * SIZE)) / SIZE);
    let r = start % SIZE;
    counts.fill(0);
    for (let i = 0; i < n; i++) {
      const middleAtNotch = m === notchMiddle;
      const rightAtNotch = r === notchRight;
      if (middleAtNotch) l = l === SIZE - 1 ? 0 : l + 1;
      if (middleAtNotch || rightAtNotch) m = m === SIZE - 1 ? 0 : m + 1;
      r = r === SIZE - 1 ? 0 : r + 1;
      const state = l * SIZE * SIZE + m * SIZE + r;
      const bucket = table[state * SIZE + cipher[i]!]!;
      counts[bucket] = (counts[bucket] ?? 0) + 1;
    }
    let pairs = 0;
    for (let k = 0; k < SIZE; k++) {
      pairs += counts[k]! * (counts[k]! - 1);
    }
    out[base + start] = denominator > 0 ? pairs / denominator : 0;
  }
}

// Stage 1 for the whole ciphertext: 60 times 17,576 scores, index oi * 17576 + start. onOrder is called with
// each order index after that order's starts are scored.
export function stageOneScores(
  cipherLetters: string,
  onOrder?: (orderIndex: number) => void,
): Float64Array {
  const cipher = lettersToCodes(cipherLetters);
  const scores = new Float64Array(ORDERS.length * ENIGMA_STARTS);
  ORDERS.forEach((order, orderIndex) => {
    const table = enigmaOrderTable(order);
    scoreStarts(
      table,
      order,
      cipher,
      0,
      ENIGMA_STARTS,
      scores,
      orderIndex * ENIGMA_STARTS,
    );
    onOrder?.(orderIndex);
  });
  return scores;
}

export interface StageOneCandidate {
  // The index into the score array: orderIndex * 17576 + start.
  candidate: number;
  orderIndex: number;
  order: EnigmaOrder;
  window: WindowCodes;
  score: number;
}

export function stageOneCandidate(candidate: number): StageOneCandidate {
  const orderIndex = Math.floor(candidate / ENIGMA_STARTS);
  const start = candidate % ENIGMA_STARTS;
  const order = ORDERS[orderIndex];
  if (order === undefined) {
    throw new RangeError(`candidate ${candidate} is outside the search`);
  }
  return {
    candidate,
    orderIndex,
    order,
    window: windowOfStart(start),
    score: 0,
  };
}

// The best `keep` candidates in rank order: highest score first, and among equal scores the lower candidate
// index first. The scan keeps the list small, so it does not sort a million values.
export function stageOneTop(
  scores: Float64Array,
  keep: number = ENIGMA_STAGE_ONE_KEEP,
): StageOneCandidate[] {
  const top: StageOneCandidate[] = [];
  for (let candidate = 0; candidate < scores.length; candidate++) {
    const score = scores[candidate] ?? 0;
    const last = top[top.length - 1];
    if (top.length === keep && last !== undefined && score <= last.score) {
      continue;
    }
    let at = top.length;
    while (at > 0 && (top[at - 1]?.score ?? -Infinity) < score) at--;
    const entry: StageOneCandidate = {
      ...stageOneCandidate(candidate),
      score,
    };
    top.splice(at, 0, entry);
    if (top.length > keep) top.pop();
  }
  return top;
}

// The message decrypted with the rings at AAA and the given plugboard, from the window start. The rotors step
// before each letter. The plugboard is a 26-entry involution, as plugFromPairs builds it.
export function decryptWithPlug(
  cipher: Uint8Array,
  order: EnigmaOrder,
  window: WindowCodes,
  plug: Uint8Array,
): Uint8Array {
  const rotors = rotorsOf(order);
  const notchMiddle = ROTORS[order[1]].notch;
  const notchRight = ROTORS[order[2]].notch;
  const out = new Uint8Array(cipher.length);
  let [l, m, r] = window;
  for (let i = 0; i < cipher.length; i++) {
    const middleAtNotch = m === notchMiddle;
    const rightAtNotch = r === notchRight;
    if (middleAtNotch) l = l === SIZE - 1 ? 0 : l + 1;
    if (middleAtNotch || rightAtNotch) m = m === SIZE - 1 ? 0 : m + 1;
    r = r === SIZE - 1 ? 0 : r + 1;
    const x = signal(rotors, [l, m, r], plug[cipher[i]!]!);
    out[i] = plug[x]!;
  }
  return out;
}

export type PlugPair = readonly [number, number];

export function plugFromPairs(pairs: readonly PlugPair[]): Uint8Array {
  const plug = new Uint8Array(SIZE);
  for (let i = 0; i < SIZE; i++) plug[i] = i;
  for (const [a, b] of pairs) {
    plug[a] = b;
    plug[b] = a;
  }
  return plug;
}

export interface ClimbResult {
  pairs: PlugPair[];
  score: number;
}

// One restart of the plugboard climb. Restart 0 starts from the empty board. Later restarts start from a
// random board of up to cap pairs, drawn from rng. Each step takes the best neighbour that raises the score
// by more than CLIMB_TOLERANCE. The moves are: add a pair, remove a pair, or swap the partners of two pairs.
// onStep, when given, is called once with the start board and then once for each accepted move, with the
// board and its score. It only observes the climb, so the result is the same with or without it.
export function climbRestart(
  cipher: Uint8Array,
  order: EnigmaOrder,
  window: WindowCodes,
  cap: number,
  score: ScoreFn,
  rng: () => number,
  restart: number,
  onStep?: (pairs: readonly PlugPair[], score: number) => void,
): ClimbResult {
  const evaluate = (pairs: readonly PlugPair[]): number =>
    score(decryptWithPlug(cipher, order, window, plugFromPairs(pairs)));

  let pairs: PlugPair[] = [];
  if (restart > 0) {
    const count = Math.floor(rng() * (cap + 1));
    const free = Array.from({ length: SIZE }, (_, i) => i);
    for (let i = free.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const held = free[i] ?? 0;
      free[i] = free[j] ?? 0;
      free[j] = held;
    }
    for (let q = 0; q < count; q++) {
      pairs.push([free[2 * q] ?? 0, free[2 * q + 1] ?? 0]);
    }
  }

  let current = evaluate(pairs);
  onStep?.(pairs, current);
  for (;;) {
    let bestNext: PlugPair[] | null = null;
    let bestScore = current;
    const used = new Set(pairs.flat());

    if (pairs.length < cap) {
      for (let a = 0; a < SIZE; a++) {
        if (used.has(a)) continue;
        for (let b = a + 1; b < SIZE; b++) {
          if (used.has(b)) continue;
          const next: PlugPair[] = [...pairs, [a, b]];
          const s = evaluate(next);
          if (s > bestScore + CLIMB_TOLERANCE) {
            bestScore = s;
            bestNext = next;
          }
        }
      }
    }

    for (let q = 0; q < pairs.length; q++) {
      const next = pairs.filter((_, k) => k !== q);
      const s = evaluate(next);
      if (s > bestScore + CLIMB_TOLERANCE) {
        bestScore = s;
        bestNext = next;
      }
    }

    for (let q = 0; q < pairs.length; q++) {
      for (let w = q + 1; w < pairs.length; w++) {
        const [a, b] = pairs[q] ?? [0, 0];
        const [c, d] = pairs[w] ?? [0, 0];
        const alternatives: PlugPair[][] = [
          [
            [a, c],
            [b, d],
          ],
          [
            [a, d],
            [b, c],
          ],
        ];
        for (const alternative of alternatives) {
          const next = pairs
            .filter((_, k) => k !== q && k !== w)
            .concat(alternative);
          const s = evaluate(next);
          if (s > bestScore + CLIMB_TOLERANCE) {
            bestScore = s;
            bestNext = next;
          }
        }
      }
    }

    if (bestNext === null) break;
    pairs = bestNext;
    current = bestScore;
    onStep?.(pairs, current);
  }
  return { pairs, score: current };
}

export interface PlugboardClimbParams {
  cipher: Uint8Array;
  order: EnigmaOrder;
  window: WindowCodes;
  cap: number;
  restarts: number;
  seed: number;
  score: ScoreFn;
}

// The best climb over `restarts` restarts, drawn from one seeded generator. The same seed gives the same
// result. The search job runs the same restarts one at a time so it can report each restart.
export function plugboardClimb(params: PlugboardClimbParams): ClimbResult {
  const rng = seededRandom(params.seed);
  let best: ClimbResult = { pairs: [], score: -Infinity };
  for (let restart = 0; restart < params.restarts; restart++) {
    const result = climbRestart(
      params.cipher,
      params.order,
      params.window,
      params.cap,
      params.score,
      rng,
      restart,
    );
    if (result.score > best.score) best = result;
  }
  return best;
}
