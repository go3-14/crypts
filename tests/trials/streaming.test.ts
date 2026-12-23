import { appendFileSync } from "node:fs";
import { loadavg } from "node:os";
import { describe, expect, it } from "vitest";
import type { AttackRegistry, AttackRun } from "../../app/attacks/types";
import {
  DEFAULT_HARNESS_OPTIONS,
  type HarnessHooks,
  runAttackJob,
} from "../../app/workers/harness";
import type { FromWorker } from "../../app/workers/protocol";

// Synthetic attack. Each candidate costs MIX_ROUNDS rounds of an integer mixing loop. The total
// work is INNER_ITERATIONS candidates, and the attack yields once every YIELD_EVERY candidates,
// which is about 0.25 ms of work. That follows the yield contract in app/attacks/types.ts.
// The run returns its iteration count.
const INNER_ITERATIONS = 3_000_000;
const YIELD_EVERY = 2_000;
const MIX_ROUNDS = 64;
// The threshold for the largest gap between progress messages. ASSUMED in the findings file.
// It is judged by the cold-start measurement (tests/trials/measure-cold-start.sh), not by a
// real-time assertion here, because a wall-clock maximum can flake on a loaded machine.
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
    if (i % YIELD_EVERY === 0) {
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

function hooksFor(recording: Recording, onProgress?: () => void): HarnessHooks {
  return {
    now: () => performance.now(),
    yieldToEventLoop: () =>
      new Promise<void>((resolve) => {
        setTimeout(resolve, 0);
      }),
    post: (message: FromWorker) => {
      if (message.type === "progress") {
        recording.progressAt.push(performance.now());
        onProgress?.();
      } else if (message.type === "done") {
        recording.doneAt.push(performance.now());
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

function gapsOf(times: readonly number[]): number[] {
  return times.slice(1).map((time, index) => time - (times[index] ?? time));
}

interface RunSummary {
  progress: number;
  gaps: number[];
  maxGap: number;
  inFirstWindow: number;
  wallMs: number;
  result: unknown;
  errors: string[];
}

async function runOnce(jobId: number): Promise<RunSummary> {
  const recording = newRecording();
  const start = performance.now();
  await runAttackJob(
    jobId,
    startStream(),
    hooksFor(recording),
    DEFAULT_HARNESS_OPTIONS,
  );
  const gaps = gapsOf(recording.progressAt);
  return {
    progress: recording.progressAt.length,
    gaps,
    maxGap: gaps.length === 0 ? Number.NaN : Math.max(...gaps),
    inFirstWindow: recording.progressAt.filter(
      (time) => time - start <= FIRST_WINDOW_MS,
    ).length,
    wallMs: performance.now() - start,
    result: recording.result,
    errors: recording.errors,
  };
}

describe("streaming trial: progress from runAttackJob", () => {
  it("cold start: one run in this fresh process, then one warm run, with gaps recorded", async () => {
    // This test must stay first in the file: it is the first attack run in the process.
    const loadAtStart = loadavg();
    const cold = await runOnce(1);
    const warm = await runOnce(2);
    const outFile = process.env["TRIAL_GAP_OUT"];
    if (outFile !== undefined) {
      appendFileSync(
        outFile,
        `${JSON.stringify({
          loadAvg1: loadAtStart[0],
          loadAvg5: loadAtStart[1],
          thresholdMs: MAX_GAP_MS,
          cold,
          warm,
        })}\n`,
      );
    }
    expect(cold.errors).toEqual([]);
    expect(cold.result).toBe(INNER_ITERATIONS);
    expect(cold.progress).toBeGreaterThanOrEqual(1);
    expect(warm.errors).toEqual([]);
    expect(warm.result).toBe(INNER_ITERATIONS);
  });

  it("returns the iteration count as the result of the run", async () => {
    const recording = newRecording();
    await runAttackJob(
      3,
      startStream(),
      hooksFor(recording),
      DEFAULT_HARNESS_OPTIONS,
    );
    expect(recording.errors).toEqual([]);
    expect(recording.result).toBe(INNER_ITERATIONS);
    expect(recording.doneAt).toHaveLength(1);
  });

  it("stops after a cancel: exactly one progress message, and no done message", async () => {
    const recording = newRecording();
    const onProgress = (): void => {
      recording.cancelled = true;
    };
    await runAttackJob(
      4,
      startStream(),
      hooksFor(recording, onProgress),
      DEFAULT_HARNESS_OPTIONS,
    );
    expect(recording.progressAt).toHaveLength(1);
    expect(recording.doneAt).toEqual([]);
  });
});
