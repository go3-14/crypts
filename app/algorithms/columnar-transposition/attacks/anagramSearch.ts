// The column-anagramming search for the columnar page. It tries widths and column orders and scores each reading
// with the quadgram table. Up to COLUMNAR_FULL_WIDTH every order is tried. Above it, a climb runs
// COLUMNAR_CLIMB_RESTARTS restarts from seeded random orders. A climb step moves one column to any place or swaps
// two columns, and is accepted only when it raises the score.
//
// A column order is the order in which the columns are read, the same as columnarOrderFromKeyword gives for a
// keyword. A reading is the plaintext that order gives. The fast reading below follows columnarDecrypt. The
// readout and the preview use columnarDecrypt itself, through keywordForOrder, and a test checks the two agree.
//
// The module is pure: no DOM, no React and no worker globals. The worker or a test supplies the quadgram table.
import { seededRandom } from "../../../engine/rng";
import type { ScoreFn } from "../../../engine/substitution-search";
import {
  COLUMN_WIDTH_MAX,
  COLUMN_WIDTH_MIN,
  columnarDecrypt,
} from "../../../engine/columnar";
import { lettersOf } from "../../../engine/vigenere";
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import { digramScore } from "../../../analysis/digramScore";
import { loadQuadgrams } from "../../substitution/quadgrams";

// The widest width the search tries in full. Above it the search climbs (Open Item 24).
export const COLUMNAR_FULL_WIDTH = 8;
// The restarts of the climb above COLUMNAR_FULL_WIDTH.
export const COLUMNAR_CLIMB_RESTARTS = 30;
// A text shorter than this is searched anyway, and the result carries the short-text flag.
export const COLUMNAR_SHORT_TEXT_LETTERS = 50;
// The number of letters in the preview of a reading.
export const COLUMNAR_PREVIEW_LETTERS = 32;

// Progress from the inner searches is posted about every this many scored readings.
const PROGRESS_EVERY = 500;
// The job reports progress in this many units, so the percent is a whole number of them.
const JOB_UNITS = 1000;

export type OrderMethod = "enumerate" | "climb";

export interface RestartLog {
  // 1-based restart number.
  restart: number;
  startScore: number;
  bestScore: number;
}

// One accepted step of a climb: a column moved to another place ("move"), or two columns swapped ("swap").
// from and to are the two slots (for a swap, the two columns). score is the reading's score after the step.
export interface ClimbMove {
  kind: "move" | "swap";
  from: number;
  to: number;
  score: number;
}

// The best restart of a climb: its start order, its start score, and every accepted step in order. Replaying
// the steps from start gives the best order, so the replay shows what the search did.
export interface BestRestart {
  restart: number;
  startScore: number;
  start: number[];
  moves: ClimbMove[];
}

export interface OrderSearchResult {
  width: number;
  // Column indexes in reading order, as columnarOrderFromKeyword gives them for a keyword.
  order: number[];
  score: number;
  method: OrderMethod;
  // 0 for enumeration, COLUMNAR_CLIMB_RESTARTS for a climb.
  restarts: number;
  // The number of readings scored.
  visited: number;
  restartLog: RestartLog[];
  // The best restart's accepted steps. Null for enumeration, which has no climb.
  bestRestart: BestRestart | null;
}

// One progress step of an order search. The fraction is the share of this width's work done.
export interface OrderStep {
  method: OrderMethod;
  // The restart running now, 1-based. 0 for enumeration.
  restart: number;
  restarts: number;
  visited: number;
  fraction: number;
}

export interface WidthEntry {
  width: number;
  score: number;
  order: number[];
  method: OrderMethod;
  restarts: number;
  visited: number;
  // The first letters of the reading for this order.
  preview: string;
  // Whether the climb ran for this width (a width above COLUMNAR_FULL_WIDTH).
  climbed: boolean;
  // The best restart's accepted steps, for a climbed width. Null when the width was enumerated.
  replay: BestRestart | null;
}

// The scorers the search can rank readings by. Quadgrams need the committed table; letter pairs need nothing else.
export type ColumnarScorer = "quadgram" | "digram";

export type ColumnarSearchErrorCode =
  "empty-text" | "width" | "scorer" | "table";

// A refused search input. The page shows the copy for its code and does not run.
export class ColumnarSearchError extends RangeError {
  readonly code: ColumnarSearchErrorCode;

  constructor(code: ColumnarSearchErrorCode, message: string) {
    super(message);
    this.name = "ColumnarSearchError";
    this.code = code;
  }
}

// Heap's algorithm: every permutation of 0 to width minus 1. Each value is a fresh array.
export function* permutations(width: number): Generator<number[], void, void> {
  const items = Array.from({ length: width }, (_, i) => i);
  const counters = new Array<number>(width).fill(0);
  yield items.slice();
  let i = 0;
  while (i < width) {
    const counter = counters[i] ?? 0;
    if (counter < i) {
      if (i % 2 === 0) {
        swapIn(items, 0, i);
      } else {
        swapIn(items, counter, i);
      }
      yield items.slice();
      counters[i] = counter + 1;
      i = 0;
    } else {
      counters[i] = 0;
      i += 1;
    }
  }
}

function swapIn(items: number[], a: number, b: number): void {
  const first = items[a] ?? 0;
  items[a] = items[b] ?? 0;
  items[b] = first;
}

// A climb move: the column at `from` is taken out and put back at `to`. Other columns keep their order.
export function columnMove(
  order: readonly number[],
  from: number,
  to: number,
): number[] {
  const next = order.slice();
  const [item] = next.splice(from, 1);
  if (item === undefined) return next;
  next.splice(to, 0, item);
  return next;
}

// A climb move: two columns change places.
export function columnSwap(
  order: readonly number[],
  a: number,
  b: number,
): number[] {
  const next = order.slice();
  swapIn(next, a, b);
  return next;
}

// Letters as 0 to 25, the form the quadgram score reads. Anything that is not an ASCII letter is dropped.
function indicesOf(text: string): Uint8Array {
  const letters = lettersOf(text);
  const out = new Uint8Array(letters.length);
  for (let i = 0; i < letters.length; i += 1) {
    out[i] = letters.charCodeAt(i) - 65;
  }
  return out;
}

// The reading of a ciphertext for a column order, written into `out`. Columns are filled in reading order, so
// this is the same letter movement as columnarDecrypt.
function fillReading(
  cipher: Uint8Array,
  order: readonly number[],
  width: number,
  out: Uint8Array,
): void {
  const length = cipher.length;
  let next = 0;
  for (const column of order) {
    for (let k = column; k < length; k += width) {
      out[k] = cipher[next] ?? 0;
      next += 1;
    }
  }
}

// A keyword whose columnarOrderFromKeyword is exactly `order`. Column order[p] gets the p-th letter of the
// alphabet, so sorting by letter reads the columns in that order.
export function keywordForOrder(order: readonly number[]): string {
  const letters = new Array<string>(order.length).fill("A");
  order.forEach((column, position) => {
    letters[column] = String.fromCharCode(65 + position);
  });
  return letters.join("");
}

// The first letters of the reading for an order, read with the engine's columnarDecrypt.
function previewOf(letters: string, order: readonly number[]): string {
  return columnarDecrypt(letters, keywordForOrder(order)).slice(
    0,
    COLUMNAR_PREVIEW_LETTERS,
  );
}

function factorial(n: number): number {
  let total = 1;
  for (let i = 2; i <= n; i += 1) total *= i;
  return total;
}

// The order search at one width. Up to COLUMNAR_FULL_WIDTH every order is enumerated. Above it, the climb runs
// COLUMNAR_CLIMB_RESTARTS restarts. The generator yields a step about every PROGRESS_EVERY readings and at
// each climb pass, and returns the result. The plain columnarOrderSearch drains it.
export function* columnarOrderSearchSteps(
  ciphertext: string,
  width: number,
  seed: number,
  scoreFn: ScoreFn,
): Generator<OrderStep, OrderSearchResult, void> {
  assertWidth(width);
  const cipher = indicesOf(ciphertext);
  const buffer = new Uint8Array(cipher.length);
  const scoreOf = (order: readonly number[]): number => {
    fillReading(cipher, order, width, buffer);
    return scoreFn(buffer);
  };

  if (width <= COLUMNAR_FULL_WIDTH) {
    const total = factorial(width);
    let visited = 0;
    let bestScore = Number.NEGATIVE_INFINITY;
    let bestOrder: number[] = [];
    for (const order of permutations(width)) {
      const score = scoreOf(order);
      visited += 1;
      if (score > bestScore) {
        bestScore = score;
        bestOrder = order;
      }
      if (visited % PROGRESS_EVERY === 0) {
        yield {
          method: "enumerate",
          restart: 0,
          restarts: 0,
          visited,
          fraction: visited / total,
        };
      }
    }
    return {
      width,
      order: bestOrder,
      score: bestScore,
      method: "enumerate",
      restarts: 0,
      visited,
      restartLog: [],
      bestRestart: null,
    };
  }

  const rng = seededRandom(seed);
  let visited = 0;
  let bestScore = Number.NEGATIVE_INFINITY;
  let bestOrder: number[] = [];
  const restartLog: RestartLog[] = [];
  let bestRestart: BestRestart | null = null;
  for (let restart = 1; restart <= COLUMNAR_CLIMB_RESTARTS; restart += 1) {
    let current = shuffled(width, rng);
    let currentScore = scoreOf(current);
    visited += 1;
    const startScore = currentScore;
    // The steps are recorded only; they draw nothing from rng, so the search is the same as before.
    const start = current.slice();
    const moves: ClimbMove[] = [];
    let improved = true;
    while (improved) {
      improved = false;
      // Column moves first: every place each column can go.
      for (let from = 0; from < width && !improved; from += 1) {
        for (let to = 0; to < width && !improved; to += 1) {
          if (from === to) continue;
          const candidate = columnMove(current, from, to);
          const score = scoreOf(candidate);
          visited += 1;
          if (score > currentScore) {
            current = candidate;
            currentScore = score;
            improved = true;
            moves.push({ kind: "move", from, to, score });
          }
        }
      }
      // Then swaps of two columns, when no move helped.
      for (let a = 0; a < width && !improved; a += 1) {
        for (let b = a + 1; b < width && !improved; b += 1) {
          const candidate = columnSwap(current, a, b);
          const score = scoreOf(candidate);
          visited += 1;
          if (score > currentScore) {
            current = candidate;
            currentScore = score;
            improved = true;
            moves.push({ kind: "swap", from: a, to: b, score });
          }
        }
      }
      yield {
        method: "climb",
        restart,
        restarts: COLUMNAR_CLIMB_RESTARTS,
        visited,
        fraction: restart / COLUMNAR_CLIMB_RESTARTS,
      };
    }
    restartLog.push({ restart, startScore, bestScore: currentScore });
    if (currentScore > bestScore) {
      bestScore = currentScore;
      bestOrder = current;
      bestRestart = { restart, startScore, start, moves };
    }
  }
  return {
    width,
    order: bestOrder,
    score: bestScore,
    method: "climb",
    restarts: COLUMNAR_CLIMB_RESTARTS,
    visited,
    restartLog,
    bestRestart,
  };
}

// A random order of 0 to width minus 1, from a seeded generator (Fisher-Yates).
function shuffled(width: number, rng: () => number): number[] {
  const items = Array.from({ length: width }, (_, i) => i);
  for (let i = width - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    swapIn(items, i, j);
  }
  return items;
}

function assertWidth(width: number): void {
  if (
    !Number.isInteger(width) ||
    width < COLUMN_WIDTH_MIN ||
    width > COLUMN_WIDTH_MAX
  ) {
    throw new ColumnarSearchError(
      "width",
      "Enter a whole number from 2 to 12.",
    );
  }
}

// The order search at one width, run to the end. Same result as the generator, with no progress.
export function columnarOrderSearch(
  ciphertext: string,
  width: number,
  seed: number,
  scoreFn: ScoreFn,
): OrderSearchResult {
  const steps = columnarOrderSearchSteps(ciphertext, width, seed, scoreFn);
  for (;;) {
    const next = steps.next();
    if (next.done === true) return next.value;
  }
}

function entryFrom(letters: string, result: OrderSearchResult): WidthEntry {
  return {
    width: result.width,
    score: result.score,
    order: result.order,
    method: result.method,
    restarts: result.restarts,
    visited: result.visited,
    preview: previewOf(letters, result.order),
    climbed: result.method === "climb",
    replay: result.bestRestart,
  };
}

// Sorts by score, highest first. A tie goes to the smaller width.
function byScore(a: WidthEntry, b: WidthEntry): number {
  if (b.score !== a.score) return b.score - a.score;
  return a.width - b.width;
}

// The width loop: every width from 2 to 12, ranked by score. The generator yields after each width and inside
// each width's search, with the share of widths done, and returns the ranked list.
export function* columnarWidthSearchSteps(
  ciphertext: string,
  seed: number,
  scoreFn: ScoreFn,
): Generator<
  { widthIndex: number; widths: number; width: number; step: OrderStep },
  WidthEntry[],
  void
> {
  const letters = lettersOf(ciphertext);
  const widths: number[] = [];
  for (let w = COLUMN_WIDTH_MIN; w <= COLUMN_WIDTH_MAX; w += 1) widths.push(w);
  const entries: WidthEntry[] = [];
  for (const [index, width] of widths.entries()) {
    const steps = columnarOrderSearchSteps(
      ciphertext,
      width,
      seed + width,
      scoreFn,
    );
    let result: OrderSearchResult | undefined;
    while (result === undefined) {
      const next = steps.next();
      if (next.done === true) {
        result = next.value;
      } else {
        yield {
          widthIndex: index,
          widths: widths.length,
          width,
          step: next.value,
        };
      }
    }
    entries.push(entryFrom(letters, result));
    yield {
      widthIndex: index,
      widths: widths.length,
      width,
      step: {
        method: result.method,
        restart: result.restarts,
        restarts: result.restarts,
        visited: result.visited,
        fraction: 1,
      },
    };
  }
  return entries.sort(byScore);
}

// The width loop, run to the end.
export function columnarWidthSearch(
  ciphertext: string,
  seed: number,
  scoreFn: ScoreFn,
): WidthEntry[] {
  const steps = columnarWidthSearchSteps(ciphertext, seed, scoreFn);
  for (;;) {
    const next = steps.next();
    if (next.done === true) return next.value;
  }
}

export interface ColumnarAnagramParams {
  ciphertext: string;
  seed: number;
  // Optional. With a width the search runs that width only. Without one it runs the width loop.
  width?: number;
  // Optional. "quadgram" when absent. "digram" scores readings by letter pairs and needs no table.
  scorer?: ColumnarScorer;
  // The committed quadgram table and its meta record, passed in as values (as the substitution job does). Needed
  // for the quadgram scorer only.
  binary?: Uint8Array;
  meta?: unknown;
}

export interface ColumnarAnagramResult {
  // The scorer that ranked every reading in this result.
  scorer: ColumnarScorer;
  mode: "width-loop" | "known-width";
  // Ranked, highest score first. A known-width run has one entry.
  entries: WidthEntry[];
  top: WidthEntry;
  // "short-text" when the text has fewer than COLUMNAR_SHORT_TEXT_LETTERS letters. The search still runs.
  flags: "short-text"[];
  letters: number;
  // Whether any width climbed. The page offers the replay only then.
  climbed: boolean;
}

function paramsFrom(value: unknown): ColumnarAnagramParams {
  if (typeof value !== "object" || value === null) {
    throw new ColumnarSearchError("empty-text", "Enter text to make a grid.");
  }
  return value as ColumnarAnagramParams;
}

// The scorer a job runs with. Absent means quadgrams. Any other value is refused before anything runs.
export function scorerOf(value: unknown): ColumnarScorer {
  if (value === undefined || value === "quadgram") return "quadgram";
  if (value === "digram") return "digram";
  throw new ColumnarSearchError("scorer", "Choose quadgrams or letter pairs.");
}

// The score function for a job. The quadgram scorer needs the table, which is refused when it is missing.
function scoreFnOf(
  params: ColumnarAnagramParams,
  scorer: ColumnarScorer,
): ScoreFn {
  if (scorer === "digram") return digramScore;
  if (params.binary === undefined || params.meta === undefined) {
    throw new ColumnarSearchError(
      "table",
      "The quadgram table is needed for the quadgram search.",
    );
  }
  return loadQuadgrams(params.binary, params.meta);
}

// The registry job: a generator of AttackProgress that ends with the ranked result. It refuses an empty text, a
// width outside 2 to 12 and an unknown scorer. The caller cuts the text to the analysis limit; the job does not
// read the limit.
export function* columnarAnagramJob(
  value: unknown,
): AttackRun<ColumnarAnagramResult> {
  const params = paramsFrom(value);
  const letters = lettersOf(params.ciphertext).length;
  if (letters === 0) {
    throw new ColumnarSearchError("empty-text", "Enter text to make a grid.");
  }
  if (params.width !== undefined) assertWidth(params.width);
  const scorer = scorerOf(params.scorer);
  const scoreFn = scoreFnOf(params, scorer);
  const flags: "short-text"[] =
    letters < COLUMNAR_SHORT_TEXT_LETTERS ? ["short-text"] : [];

  if (params.width !== undefined) {
    const width = params.width;
    const steps = columnarOrderSearchSteps(
      params.ciphertext,
      width,
      params.seed,
      scoreFn,
    );
    let result: OrderSearchResult | undefined;
    while (result === undefined) {
      const next = steps.next();
      if (next.done === true) {
        result = next.value;
      } else {
        yield progressFor(next.value, 0, 1, width);
      }
    }
    const entry = entryFrom(lettersOf(params.ciphertext), result);
    return {
      scorer,
      mode: "known-width",
      entries: [entry],
      top: entry,
      flags,
      letters,
      climbed: entry.climbed,
    };
  }

  const steps = columnarWidthSearchSteps(
    params.ciphertext,
    params.seed,
    scoreFn,
  );
  let entries: WidthEntry[] | undefined;
  while (entries === undefined) {
    const next = steps.next();
    if (next.done === true) {
      entries = next.value;
    } else {
      const { widthIndex, widths, width, step } = next.value;
      yield progressFor(step, widthIndex, widths, width);
    }
  }
  const top = entries[0];
  if (top === undefined) {
    throw new ColumnarSearchError(
      "width",
      "Enter a whole number from 2 to 12.",
    );
  }
  return {
    scorer,
    mode: "width-loop",
    entries,
    top,
    flags,
    letters,
    climbed: entries.some((entry) => entry.climbed),
  };
}

// One progress report. The done count is whole widths finished plus the share of the current width, in
// JOB_UNITS. Its percent never falls, because the widths and each step only move forward.
function progressFor(
  step: OrderStep,
  widthIndex: number,
  widths: number,
  width: number,
): AttackProgress {
  const share = (widthIndex + step.fraction) / widths;
  const done = Math.min(JOB_UNITS, Math.round(share * JOB_UNITS));
  const label =
    step.method === "climb"
      ? `Width ${width}, restart ${step.restart} of ${step.restarts}`
      : `Width ${width}, ${step.visited} orders tried`;
  return {
    done,
    total: JOB_UNITS,
    label,
    snapshot: {
      width,
      method: step.method,
      restart: step.restart,
      restarts: step.restarts,
      visited: step.visited,
    },
  };
}
