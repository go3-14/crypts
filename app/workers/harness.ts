// Time-sliced generator driver. It runs an attack in slices of about 40 ms, yields to the event
// loop between slices, throttles progress and stops when the job is cancelled. It knows nothing
// about React, the DOM or the worker global: the caller supplies the clock, the yield and the post.
import type { AttackRun } from "../attacks/types";
import type { FromWorker } from "./protocol";

/** Everything the harness needs from its environment. Tests supply a fake clock. */
export interface HarnessHooks {
  /** Current time in milliseconds. */
  now(): number;
  /** Resolves once the event loop has had a chance to run other work. */
  yieldToEventLoop(): Promise<void>;
  /** Sends a message to the page. */
  post(message: FromWorker): void;
  /** True once the job should stop at the next slice boundary. */
  isCancelled(jobId: number): boolean;
}

/** Timing knobs. The defaults keep the page responsive and the progress rate near 20 a second. */
export interface HarnessOptions {
  /** Length of one slice of work, in milliseconds. */
  sliceMs: number;
  /** Minimum time between two progress messages, in milliseconds. */
  progressIntervalMs: number;
}

export const DEFAULT_HARNESS_OPTIONS: HarnessOptions = {
  sliceMs: 40,
  progressIntervalMs: 50,
};

/**
 * Drives one attack to completion. Posts at most one progress message per interval, each with
 * the latest progress value. Posts exactly one done message with the return value, or exactly
 * one error message when the generator throws. After a cancel it posts nothing further.
 */
export async function runAttackJob(
  jobId: number,
  run: AttackRun<unknown>,
  hooks: HarnessHooks,
  options: HarnessOptions = DEFAULT_HARNESS_OPTIONS,
): Promise<void> {
  let lastPost = -Infinity;
  let latest: {
    done: number;
    total: number;
    label: string;
    snapshot: unknown;
  } | null = null;
  try {
    for (;;) {
      if (hooks.isCancelled(jobId)) return;
      const sliceStart = hooks.now();
      while (hooks.now() - sliceStart < options.sliceMs) {
        const step = run.next();
        if (step.done) {
          hooks.post({ type: "done", jobId, result: step.value });
          return;
        }
        latest = step.value;
      }
      if (
        latest !== null &&
        hooks.now() - lastPost >= options.progressIntervalMs
      ) {
        hooks.post({
          type: "progress",
          jobId,
          done: latest.done,
          total: latest.total,
          label: latest.label,
          snapshot: latest.snapshot,
        });
        lastPost = hooks.now();
        latest = null;
      }
      await hooks.yieldToEventLoop();
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown error";
    hooks.post({ type: "error", jobId, message });
  }
}
