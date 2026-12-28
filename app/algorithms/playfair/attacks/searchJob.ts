// The Playfair search job: one annealing run over the square, scored on the decrypt, streamed to the
// attack harness as progress. Pure: no DOM types, no React and no worker globals, so it runs in Node.
import { logProbability } from "../../../analysis/bigram";
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import {
  PLAYFAIR_SEARCH_LETTER_LIMIT,
  PlayfairAnneal,
  ciphertextCodes,
  playfairIterations,
  type ScoreFn,
} from "../../../engine/playfair-search";
import { playfairDecrypt } from "../../../engine/playfair";
import { loadQuadgrams } from "../../substitution/quadgrams";
import { PLAYFAIR_LETTER_ITERATION_BUDGET } from "./budget";

// Annealing iterations between two yields. Small enough to keep each slice of work to a few milliseconds.
export const PLAYFAIR_CHUNK_ITERATIONS = 200;
// The replay log keeps at most this many new bests, in order. The page says so when the cap cuts it.
export const PLAYFAIR_BEST_LOG_LIMIT = 200;
// The score curve keeps at most this many points, spread evenly over the whole run (see PlayfairCurveSampler).
export const PLAYFAIR_CURVE_LIMIT = 500;

export type PlayfairScorer = "quadgram" | "digram";

export type PlayfairSearchErrorCode =
  "bad-input" | "empty" | "odd-length" | "too-long" | "no-table";

// Thrown before any iteration runs when the text is refused.
export class PlayfairSearchError extends RangeError {
  readonly code: PlayfairSearchErrorCode;

  constructor(code: PlayfairSearchErrorCode, message: string) {
    super(message);
    this.name = "PlayfairSearchError";
    this.code = code;
  }
}

export interface PlayfairSearchParams {
  readonly ciphertext: string;
  readonly scorer: PlayfairScorer;
  readonly seed: number;
  // The committed quadgram table bytes and its meta record. Needed for the quadgram scorer only.
  readonly binary?: Uint8Array;
  readonly meta?: unknown;
  // Tests only. The page never passes it, so it always runs the measured budget.
  readonly budget?: number;
}

// One new best square: the steps finished when it was found, its score and its 25 letters.
export interface PlayfairBest {
  readonly steps: number;
  readonly score: number;
  readonly square: string;
}

// One point of the score curve: the steps finished, and the best score so far at that point.
export interface PlayfairCurvePoint {
  readonly x: number;
  readonly y: number;
}

// What the page reads from a progress tick, or from a cancelled run. Everything is a real state of the run.
export interface PlayfairSnapshot {
  readonly bestScore: number;
  readonly bests: readonly PlayfairBest[];
  readonly bestsCapped: boolean;
  readonly curve: readonly PlayfairCurvePoint[];
}

export interface PlayfairSearchResult extends PlayfairSnapshot {
  readonly square: string;
  readonly decryption: string;
  readonly score: number;
  readonly iterations: number;
  readonly acceptedMoves: number;
}

// Keeps the score curve spread evenly over the whole run. Every chunk of annealing is one tick, and the
// sampler keeps every `stride`-th tick. When the kept points fill up, the stride doubles and the points off
// the new stride are dropped, so the early part of the run keeps its points as the late part grows. Each
// point is the best score at its own tick, so the curve only shows states the run reached. The first point
// always stays, and the latest tick is added on read, so the curve always ends where the run is.
export class PlayfairCurveSampler {
  private kept: { tick: number; point: PlayfairCurvePoint }[] = [];
  private stride = 1;
  private ticks = 0;
  private latest: { tick: number; point: PlayfairCurvePoint } | null = null;

  constructor(private readonly limit: number = PLAYFAIR_CURVE_LIMIT) {}

  // Records the state after one more tick.
  add(point: PlayfairCurvePoint): void {
    const tick = this.ticks;
    this.ticks += 1;
    this.latest = { tick, point };
    if (tick % this.stride !== 0) return;
    this.kept.push({ tick, point });
    if (this.kept.length >= this.limit) {
      this.stride *= 2;
      this.kept = this.kept.filter((entry) => entry.tick % this.stride === 0);
    }
  }

  // The curve as it stands, at most `limit` points: the kept points, then the latest tick when it is not kept.
  points(): PlayfairCurvePoint[] {
    const out = this.kept.map((entry) => entry.point);
    const last = this.latest;
    if (last !== null && this.kept[this.kept.length - 1]?.tick !== last.tick) {
      out.push(last.point);
    }
    return out;
  }
}

// The iteration count the job runs for a text of `letters` letters. Without an override it is the measured
// budget, so a test can check the page's count without running it.
export function playfairJobIterations(
  letters: number,
  budget?: number,
): number {
  return playfairIterations(
    letters,
    budget ?? PLAYFAIR_LETTER_ITERATION_BUDGET,
  );
}

// The digram scorer: the sum of the English log probabilities of each adjacent pair of plain letters.
const digramScore: ScoreFn = (plain) => {
  let total = 0;
  for (let i = 1; i < plain.length; i++) {
    total += logProbability(plain[i - 1] ?? 0, plain[i] ?? 0);
  }
  return total;
};

function scoreFor(params: PlayfairSearchParams): ScoreFn {
  if (params.scorer === "digram") return digramScore;
  if (params.binary === undefined || params.meta === undefined) {
    throw new PlayfairSearchError(
      "no-table",
      "The quadgram table is needed for the quadgram search.",
    );
  }
  return loadQuadgrams(params.binary, params.meta);
}

// Runs one search. It refuses bad input before any progress event, then yields after each chunk of
// iterations and returns the best square, its decryption and its score.
export function* playfairSearchJob(
  params: PlayfairSearchParams,
): AttackRun<PlayfairSearchResult> {
  if (typeof params.ciphertext !== "string") {
    throw new PlayfairSearchError("bad-input", "The ciphertext must be text.");
  }
  const codes = ciphertextCodes(params.ciphertext);
  if (codes.length === 0) {
    throw new PlayfairSearchError("empty", "Enter some ciphertext to break.");
  }
  if (codes.length > PLAYFAIR_SEARCH_LETTER_LIMIT) {
    throw new PlayfairSearchError(
      "too-long",
      `The search takes at most ${PLAYFAIR_SEARCH_LETTER_LIMIT} letters.`,
    );
  }
  if (codes.length % 2 !== 0) {
    throw new PlayfairSearchError(
      "odd-length",
      "Ciphertext needs an even number of letters.",
    );
  }
  const scoreFn = scoreFor(params);
  const iterations = playfairJobIterations(codes.length, params.budget);
  const run = new PlayfairAnneal(
    Uint8Array.from(codes),
    scoreFn,
    params.seed,
    iterations,
  );
  const bests: PlayfairBest[] = [];
  let bestsCapped = false;
  run.onNewBest = (steps, score, square) => {
    if (bests.length < PLAYFAIR_BEST_LOG_LIMIT) {
      bests.push({ steps, score, square });
    } else {
      bestsCapped = true;
    }
  };
  const sampler = new PlayfairCurveSampler();
  sampler.add({ x: 0, y: run.best.score });
  const snapshot = (): PlayfairSnapshot => ({
    bestScore: run.best.score,
    bests: bests.slice(),
    bestsCapped,
    curve: sampler.points(),
  });
  while (run.done < iterations) {
    run.step(PLAYFAIR_CHUNK_ITERATIONS);
    sampler.add({ x: run.done, y: run.best.score });
    const progress: AttackProgress = {
      done: run.done,
      total: iterations,
      label: `Annealing run: ${run.done} of ${iterations} steps`,
      snapshot: snapshot(),
    };
    yield progress;
  }
  const best = run.best;
  return {
    ...snapshot(),
    square: best.square,
    decryption: playfairDecrypt(params.ciphertext, best.square),
    score: best.score,
    iterations,
    acceptedMoves: run.acceptedMoves,
  };
}
