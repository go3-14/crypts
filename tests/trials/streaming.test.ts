import { describe, expect, it } from "vitest";
import type { AttackRegistry, AttackRun } from "../../app/attacks/types";
import {
  DEFAULT_HARNESS_OPTIONS,
  type HarnessHooks,
  runAttackJob,
} from "../../app/workers/harness";
import type { FromWorker } from "../../app/workers/protocol";

// Synthetic attack. Each inner iteration scores one candidate with an integer mixing loop of
// MIX_ROUNDS rounds, and a progress snapshot is yielded every REPORT_EVERY iterations. The run
// returns its iteration count after INNER_ITERATIONS. MIX_ROUNDS sets the cost of one candidate.
// At 64 rounds one chunk of 200000 candidates takes about 40 ms, and the whole run takes about
// 600 ms, which is longer than the 313 ms window the findings file measures. The cost was chosen
// for that run length and not tuned to pass the gap assertion (see 02-TRIAL-FINDINGS.md).
const INNER_ITERATIONS = 3_000_000;
const REPORT_EVERY = 200_000;
const MIX_ROUNDS = 64;
// Gap threshold between progress messages. ASSUMED: it is not measured on a browser, and it is
// recorded as an assumption in 02-TRIAL-FINDINGS.md.
const MAX_GAP_MS = 100;
const FIRST_WINDOW_MS = 313;

function score(seed: number): number {
  let x = seed;
  for (let round = 0; round < MIX_ROUNDS; round++) {
    x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0;
    x = Math.imul(x ^ (x >>> 12), 0x297a2d39) >>> 0;
  }
  return x;
}

function* streamAttack(): AttackRun<number> {
  let best = 0;
  for (let i = 1; i <= INNER_ITERATIONS; i++) {
    best = Math.max(best, score(i) & 0xffff);
    if (i % REPORT_EVERY === 0) {
      yield {
        done: i,
        total: INNER_ITERATIONS,
        label: `candidate ${i}`,
        snapshot: { best },
      };
    }
  }
  return INNER_ITERATIONS;
}

const registry: AttackRegistry = {
  stream: () => streamAttack(),
};

interface Recording {
  progressAt: number[];
  doneAt: number[];
  errors: string[];
  result: unknown;
  cancelled: boolean;
  onProgress?: () => void;
}

function newRecording(): Recording {
  return {
    progressAt: [],
    doneAt: [],
    errors: [],
    result: undefined,
    cancelled: false,
  };
}

function hooksFor(recording: Recording): HarnessHooks {
  return {
    now: () => performance.now(),
    yieldToEventLoop: () =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      }),
    post: (message: FromWorker) => {
      const at = performance.now();
      if (message.type === "progress") {
        recording.progressAt.push(at);
        recording.onProgress?.();
      } else if (message.type === "done") {
        recording.doneAt.push(at);
        recording.result = message.result;
      } else {
        recording.errors.push(message.message);
      }
    },
    isCancelled: () => recording.cancelled,
  };
}

function startStream(): AttackRun<unknown> {
  const factory = registry["stream"];
  if (factory === undefined) {
    throw new Error("the stream attack is not registered");
  }
  return factory(undefined);
}

describe("streaming trial: progress from runAttackJob", () => {
  it("reports progress with a largest gap of at most 100 ms (ASSUMED threshold)", async () => {
    const recording = newRecording();
    const start = performance.now();
    await runAttackJob(
      1,
      startStream(),
      hooksFor(recording),
      DEFAULT_HARNESS_OPTIONS,
    );
    const at = recording.progressAt;
    const gaps = at.slice(1).map((time, index) => time - (at[index] ?? time));
    const maxGap =
      gaps.length === 0 ? Number.POSITIVE_INFINITY : Math.max(...gaps);
    const inFirstWindow = at.filter(
      (time) => time - start <= FIRST_WINDOW_MS,
    ).length;
    expect(recording.errors).toEqual([]);
    expect(at.length).toBeGreaterThanOrEqual(2);
    expect(maxGap).toBeLessThanOrEqual(MAX_GAP_MS);
    // The run must last past the window, or the count in the window says nothing.
    expect(performance.now() - start).toBeGreaterThan(FIRST_WINDOW_MS);
    expect(inFirstWindow).toBeGreaterThan(0);
  });

  it("keeps the largest gap at most 100 ms after one warm-up run (steady state, diagnostic)", async () => {
    // The first test above measures a cold start. This one runs the same attack once to warm
    // the engine, then measures the next run on its own, so the two results can be compared.
    await runAttackJob(
      4,
      startStream(),
      hooksFor(newRecording()),
      DEFAULT_HARNESS_OPTIONS,
    );
    const recording = newRecording();
    await runAttackJob(
      5,
      startStream(),
      hooksFor(recording),
      DEFAULT_HARNESS_OPTIONS,
    );
    const at = recording.progressAt;
    const gaps = at.slice(1).map((time, index) => time - (at[index] ?? time));
    expect(recording.errors).toEqual([]);
    expect(at.length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...gaps)).toBeLessThanOrEqual(MAX_GAP_MS);
  });

  it("returns the iteration count as the result of the run", async () => {
    const recording = newRecording();
    await runAttackJob(
      2,
      startStream(),
      hooksFor(recording),
      DEFAULT_HARNESS_OPTIONS,
    );
    expect(recording.errors).toEqual([]);
    expect(recording.result).toBe(INNER_ITERATIONS);
    expect(recording.doneAt).toHaveLength(1);
  });

  it("stops after a cancel: no message follows the cancel, and the run returns within 100 ms", async () => {
    const recording = newRecording();
    let cancelledAt = Number.NaN;
    recording.onProgress = () => {
      if (recording.cancelled) {
        return;
      }
      recording.cancelled = true;
      cancelledAt = performance.now();
    };
    await runAttackJob(
      3,
      startStream(),
      hooksFor(recording),
      DEFAULT_HARNESS_OPTIONS,
    );
    const returnedAt = performance.now();
    expect(recording.progressAt).toHaveLength(1);
    expect(recording.doneAt).toEqual([]);
    expect(returnedAt - cancelledAt).toBeLessThan(MAX_GAP_MS);
  });
});
