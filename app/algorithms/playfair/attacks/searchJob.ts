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

export interface PlayfairSearchResult {
  readonly square: string;
  readonly decryption: string;
  readonly score: number;
  readonly iterations: number;
  readonly acceptedMoves: number;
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
  while (run.done < iterations) {
    run.step(PLAYFAIR_CHUNK_ITERATIONS);
    const progress: AttackProgress = {
      done: run.done,
      total: iterations,
      label: `Annealing run: ${run.done} of ${iterations} steps`,
      snapshot: { bestScore: run.best.score },
    };
    yield progress;
  }
  const best = run.best;
  return {
    square: best.square,
    decryption: playfairDecrypt(params.ciphertext, best.square),
    score: best.score,
    iterations,
    acceptedMoves: run.acceptedMoves,
  };
}
