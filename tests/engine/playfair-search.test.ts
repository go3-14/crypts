import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PLAYFAIR_ATTACKS } from "../../app/algorithms/playfair/attacks/index";
import { PLAYFAIR_LETTER_ITERATION_BUDGET } from "../../app/algorithms/playfair/attacks/budget";
import {
  PLAYFAIR_CHUNK_ITERATIONS,
  PLAYFAIR_CURVE_LIMIT,
  PlayfairCurveSampler,
  PlayfairSearchError,
  playfairJobIterations,
  playfairSearchJob,
} from "../../app/algorithms/playfair/attacks/searchJob";
import {
  PLAYFAIR_MOVES,
  PLAYFAIR_SEARCH_LETTER_LIMIT,
  PlayfairAnneal,
  anneal,
  ciphertextCodes,
  playfairIterations,
  playfairTemperature,
} from "../../app/engine/playfair-search";
import { playfairDecrypt, playfairEncrypt } from "../../app/engine/playfair";

// A small toy score: it rewards TH and HE digrams. It is cheap and deterministic, so the annealer
// tests do not depend on the quadgram table.
function toyScore(plain: Uint8Array): number {
  let total = 0;
  for (let i = 0; i + 1 < plain.length; i++) {
    const a = plain[i];
    const b = plain[i + 1];
    if (a === 19 && b === 7) total += 2; // T then H
    if (a === 7 && b === 4) total += 2; // H then E
  }
  return total;
}

const PASSAGE =
  "THE SEARCH LOOKS AT EVERY SQUARE THAT THE LETTERS OF THE TEXT CAN MAKE AND KEEPS THE ONES THAT READ LIKE ENGLISH";
const CIPHERTEXT = playfairEncrypt(PASSAGE, "PLAYFAIR");
const CODES = Uint8Array.from(ciphertextCodes(CIPHERTEXT));

describe("playfair annealer", () => {
  it("returns a 25 letter square with no J and every letter once", () => {
    const result = anneal(CODES, toyScore, 7, 200);
    expect(result.square).toHaveLength(25);
    expect(new Set(result.square.split("")).size).toBe(25);
    expect(result.square).not.toContain("J");
  });

  it("refuses an odd-length ciphertext at the annealer, not only in the job (B-20)", () => {
    const odd = Uint8Array.from([0, 1, 2]);
    expect(() => new PlayfairAnneal(odd, toyScore, 1, 10)).toThrow(RangeError);
    expect(() => anneal(odd, toyScore, 1, 10)).toThrow(RangeError);
    expect(() => new PlayfairAnneal(CODES, toyScore, 1, 10)).not.toThrow();
  });

  it("gives the same square and score for the same seed", () => {
    const first = anneal(CODES, toyScore, 42, 300);
    const second = anneal(CODES, toyScore, 42, 300);
    expect(second.square).toBe(first.square);
    expect(second.score).toBe(first.score);
    expect(second.acceptedMoves).toBe(first.acceptedMoves);
  });

  it("reports a best score that is never lower than the random start", () => {
    const start = new PlayfairAnneal(CODES, toyScore, 11, 0).best.score;
    const result = anneal(CODES, toyScore, 11, 400);
    expect(result.score).toBeGreaterThanOrEqual(start);
  });

  it("starts at T0 and ends at T1 on the research schedule", () => {
    const letters = CODES.length;
    const sequence = Array.from({ length: 10 }, (_, i) =>
      playfairTemperature(letters, i, 10),
    );
    expect(sequence[0]).toBeCloseTo(letters / 15, 10);
    expect(sequence[9]).toBeCloseTo(letters / 150, 10);
    // Falls every step, so the schedule is monotone.
    for (let i = 1; i < sequence.length; i++) {
      expect(sequence[i]).toBeLessThan(sequence[i - 1] ?? Number.NaN);
    }
  });

  it("uses move probabilities that sum to 1", () => {
    const total =
      PLAYFAIR_MOVES.swapCells +
      PLAYFAIR_MOVES.swapRows +
      PLAYFAIR_MOVES.swapColumns +
      PLAYFAIR_MOVES.reverse;
    expect(total).toBeCloseTo(1, 10);
    expect(PLAYFAIR_MOVES.swapCells).toBe(0.85);
  });

  it("uses the Playfair length limit of 1000 letters", () => {
    expect(PLAYFAIR_SEARCH_LETTER_LIMIT).toBe(1000);
  });

  it("computes the iteration count as ceil of the budget over the letters", () => {
    expect(playfairIterations(302, 2000000000)).toBe(
      Math.ceil(2000000000 / 302),
    );
    expect(playfairIterations(1000, 2500)).toBe(3);
  });

  it("scores the best square on the same decryption the engine gives", () => {
    const result = anneal(CODES, toyScore, 5, 250);
    const decrypted = playfairDecrypt(CIPHERTEXT, result.square);
    const plain = Uint8Array.from(ciphertextCodes(decrypted));
    expect(toyScore(plain)).toBe(result.score);
  });
});

const QUADGRAM_URL = new URL(
  "../../app/analysis/data/english-quadgrams.q8",
  import.meta.url,
);
const META_URL = new URL(
  "../../app/analysis/data/english-quadgrams.meta.json",
  import.meta.url,
);

function drain<R>(run: Generator<unknown, R, void>): {
  events: { done: number; total: number }[];
  result: R;
} {
  const events: { done: number; total: number }[] = [];
  for (;;) {
    const step = run.next();
    if (step.done) return { events, result: step.value };
    const value = step.value as { done: number; total: number };
    events.push({ done: value.done, total: value.total });
  }
}

describe("playfair search job", () => {
  it("refuses a ciphertext over 1000 letters before any progress event", () => {
    const long = "ABCDEFGHIK".repeat(101); // 1010 letters
    const run = playfairSearchJob({
      ciphertext: long,
      scorer: "digram",
      seed: 1,
      budget: 100000,
    });
    expect(() => run.next()).toThrow(PlayfairSearchError);
    try {
      playfairSearchJob({ ciphertext: long, scorer: "digram", seed: 1 }).next();
    } catch (error) {
      expect((error as PlayfairSearchError).code).toBe("too-long");
    }
  });

  it("accepts exactly 1000 letters and refuses an odd length", () => {
    const exact = "AB".repeat(500);
    expect(() =>
      playfairSearchJob({
        ciphertext: exact,
        scorer: "digram",
        seed: 1,
        budget: 0,
      }).next(),
    ).not.toThrow();
    const odd = playfairSearchJob({
      ciphertext: "ABCDEFGHIKL",
      scorer: "digram",
      seed: 1,
      budget: 1000,
    });
    expect(() => odd.next()).toThrow(PlayfairSearchError);
  });

  it("streams progress that never falls and ends with a result", () => {
    const letters = CODES.length;
    const { events, result } = drain(
      playfairSearchJob({
        ciphertext: CIPHERTEXT,
        scorer: "digram",
        seed: 3,
        budget: letters * 2000,
      }),
    );
    expect(events.length).toBeGreaterThan(1);
    for (let i = 1; i < events.length; i++) {
      expect(events[i]?.done ?? 0).toBeGreaterThanOrEqual(
        events[i - 1]?.done ?? 0,
      );
    }
    const last = events[events.length - 1];
    expect(last?.done).toBe(last?.total);
    expect(result.square).toHaveLength(25);
    expect(result.decryption).toBe(playfairDecrypt(CIPHERTEXT, result.square));
    expect(result.iterations).toBe(2000);
  });

  it("runs the quadgram scorer on the committed table", () => {
    const binary = new Uint8Array(readFileSync(QUADGRAM_URL));
    const meta = JSON.parse(readFileSync(META_URL, "utf8")) as unknown;
    const { result } = drain(
      playfairSearchJob({
        ciphertext: CIPHERTEXT,
        scorer: "quadgram",
        seed: 9,
        binary,
        meta,
        budget: CODES.length * 100,
      }),
    );
    expect(result.square).toHaveLength(25);
    expect(Number.isFinite(result.score)).toBe(true);
  });

  it("refuses the quadgram scorer when no table is passed", () => {
    expect(() =>
      playfairSearchJob({
        ciphertext: CIPHERTEXT,
        scorer: "quadgram",
        seed: 1,
        budget: 100,
      }).next(),
    ).toThrow(PlayfairSearchError);
  });

  it("uses the measured budget when no override is given", () => {
    expect(PLAYFAIR_LETTER_ITERATION_BUDGET).toBe(2000000000);
    expect(playfairJobIterations(302)).toBe(Math.ceil(2000000000 / 302));
  });

  it("drops a budget override passed through the registry, so a page cannot set it", () => {
    const factory = PLAYFAIR_ATTACKS["playfair/letter-pair-scoring"];
    if (factory === undefined) throw new Error("missing registry key");
    const run = factory({
      ciphertext: CIPHERTEXT,
      seed: 1,
      budget: 40,
    }) as Generator<{ total: number }, unknown, void>;
    const first = run.next() as IteratorResult<{ total: number }, unknown>;
    expect(first.done).toBe(false);
    expect(first.value).toEqual({
      total: Math.ceil(2000000000 / CODES.length),
      done: expect.any(Number),
      label: expect.any(String),
      snapshot: expect.anything(),
    });
  });

  it("registers exactly the two prefixed Playfair keys", () => {
    expect(Object.keys(PLAYFAIR_ATTACKS).sort()).toEqual([
      "playfair/letter-pair-scoring",
      "playfair/quadgram-anneal",
    ]);
    for (const key of Object.keys(PLAYFAIR_ATTACKS)) {
      expect(key.startsWith("playfair/")).toBe(true);
    }
  });
});

describe("playfair search log and curve (plan 04-35)", () => {
  const plain =
    "ELIZABETHASTHEYDROVEALONGWATCHEDFORTHEFIRSTAPPEARANCEOFPEMBERLEYWOODS";
  const CIPHER = playfairEncrypt(plain, "BRIGHTEN");

  it("reports each new best to the listener, with rising scores and a square of 25 letters", () => {
    const codes = Uint8Array.from(ciphertextCodes(CIPHER));
    // A score that counts the letter E in the decrypt, so the search has real bests to report.
    const countE = (plain: Uint8Array): number => {
      let n = 0;
      for (const code of plain) if (code === 4) n += 1;
      return n;
    };
    const run = new PlayfairAnneal(codes, countE, 7, 3000);
    const seen: { steps: number; score: number; square: string }[] = [];
    run.onNewBest = (steps, score, square) =>
      seen.push({ steps, score, square });
    run.step(3000);
    expect(seen.length).toBeGreaterThan(0);
    for (let i = 1; i < seen.length; i++) {
      expect(seen[i]?.steps ?? 0).toBeGreaterThan(seen[i - 1]?.steps ?? 0);
      expect(seen[i]?.score ?? 0).toBeGreaterThan(seen[i - 1]?.score ?? 0);
    }
    for (const entry of seen) expect(entry.square).toHaveLength(25);
    expect(
      seen.length === 0 || seen[seen.length - 1]?.square === run.best.square,
    ).toBe(true);
  });

  it("keeps the best-square log at most 200 long and says when it was cut", async () => {
    const { PLAYFAIR_BEST_LOG_LIMIT, PLAYFAIR_CURVE_LIMIT } =
      await import("../../app/algorithms/playfair/attacks/searchJob");
    const job = playfairSearchJob({
      ciphertext: CIPHER,
      scorer: "digram",
      seed: 11,
      budget: 400000,
    });
    let step = job.next();
    let last: {
      bests: unknown[];
      bestsCapped: boolean;
      curve: unknown[];
    } | null = null;
    while (!step.done) {
      const snapshot = step.value.snapshot as {
        bests: unknown[];
        bestsCapped: boolean;
        curve: unknown[];
      };
      last = snapshot;
      step = job.next();
    }
    expect(last).not.toBeNull();
    expect(PLAYFAIR_BEST_LOG_LIMIT).toBe(200);
    expect(PLAYFAIR_CURVE_LIMIT).toBe(500);
    expect((last?.bests ?? []).length).toBeLessThanOrEqual(200);
    expect((last?.curve ?? []).length).toBeLessThanOrEqual(500);
    expect(step.value).toMatchObject({ square: expect.any(String) });
  });

  it("returns the best square in the final result together with its log and curve", () => {
    const job = playfairSearchJob({
      ciphertext: CIPHER,
      scorer: "digram",
      seed: 5,
      budget: 60000,
    });
    let step = job.next();
    while (!step.done) step = job.next();
    const result = step.value;
    expect(result.square).toHaveLength(25);
    expect(result.bests.length).toBeGreaterThan(0);
    const lastBest = result.bests[result.bests.length - 1];
    expect(lastBest?.square).toBe(result.square);
    expect(result.curve[0]?.x).toBe(0);
    expect(result.curve[result.curve.length - 1]?.x).toBe(result.iterations);
  });
});

describe("playfair score curve spread (fix 04-41)", () => {
  const CIPHER = playfairEncrypt(
    "ELIZABETHASTHEYDROVEALONGWATCHEDFORTHEFIRSTAPPEARANCEOFPEMBERLEYWOODS",
    "BRIGHTEN",
  );
  // Checks that the points of a curve cover every tenth of a run of `total` steps, with no long gap.
  const coversEveryTenth = (xs: number[], total: number): boolean => {
    for (let tenth = 0; tenth < 10; tenth++) {
      const from = (total * tenth) / 10;
      const to = (total * (tenth + 1)) / 10;
      if (!xs.some((x) => x >= from && x < to)) return false;
    }
    return true;
  };

  it("keeps points from every tenth of a long run and never more than the limit", () => {
    const sampler = new PlayfairCurveSampler();
    const ticks = 200000;
    sampler.add({ x: 0, y: 0 });
    for (let tick = 1; tick <= ticks; tick++) {
      sampler.add({ x: tick * PLAYFAIR_CHUNK_ITERATIONS, y: tick });
    }
    const curve = sampler.points();
    expect(curve.length).toBeLessThanOrEqual(PLAYFAIR_CURVE_LIMIT);
    expect(curve.length).toBeGreaterThan(PLAYFAIR_CURVE_LIMIT / 4);
    expect(curve[0]?.x).toBe(0);
    expect(curve[curve.length - 1]?.x).toBe(ticks * PLAYFAIR_CHUNK_ITERATIONS);
    expect(
      coversEveryTenth(
        curve.map((point) => point.x),
        ticks * PLAYFAIR_CHUNK_ITERATIONS,
      ),
    ).toBe(true);
  });

  it("keeps the gaps between points even, so the late run does not crowd out the early run", () => {
    const sampler = new PlayfairCurveSampler();
    for (let tick = 0; tick <= 100000; tick++) sampler.add({ x: tick, y: 0 });
    const xs = sampler.points().map((point) => point.x);
    const gaps = xs.slice(1).map((x, i) => x - (xs[i] ?? 0));
    const largest = Math.max(...gaps.slice(0, -1));
    const smallest = Math.min(...gaps.slice(0, -1));
    expect(largest / smallest).toBeLessThanOrEqual(2);
  });

  it("a real run with more than 500 chunks keeps a point in every tenth of the run", () => {
    const job = playfairSearchJob({
      ciphertext: CIPHER,
      scorer: "digram",
      seed: 3,
      budget: 300000 * CIPHER.length,
    });
    let step = job.next();
    while (!step.done) step = job.next();
    const result = step.value;
    expect(result.iterations).toBe(300000);
    expect(result.curve.length).toBeLessThanOrEqual(PLAYFAIR_CURVE_LIMIT);
    expect(
      coversEveryTenth(
        result.curve.map((point) => point.x),
        result.iterations,
      ),
    ).toBe(true);
    expect(result.curve[result.curve.length - 1]?.x).toBe(result.iterations);
  });
});
