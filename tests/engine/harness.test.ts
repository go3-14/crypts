import { describe, expect, it } from "vitest";
import { seededRandom } from "../../app/engine/rng";
import type { AttackRun } from "../../app/attacks/types";
import {
  DEFAULT_HARNESS_OPTIONS,
  runAttackJob,
  type HarnessHooks,
} from "../../app/workers/harness";
import type { FromWorker } from "../../app/workers/protocol";

// A fake clock lets the harness run without real time passing.
function fakeHooks(clock: { now: number }, cancelAfterFirstPost = false) {
  const messages: FromWorker[] = [];
  let cancelled = false;
  const hooks: HarnessHooks = {
    now: () => clock.now,
    yieldToEventLoop: () => Promise.resolve(),
    post: (message) => {
      messages.push(message);
      if (cancelAfterFirstPost) cancelled = true;
    },
    isCancelled: () => cancelled,
  };
  return { hooks, messages };
}

// Each call advances the clock by 10 ms and reports progress. It returns "finished" at the end.
function* ticking(clock: { now: number }, calls: number): AttackRun<string> {
  for (let i = 1; i <= calls; i++) {
    clock.now += 10;
    yield { done: i, total: calls, label: "step", snapshot: null };
  }
  return "finished";
}

describe("seededRandom", () => {
  it("is deterministic and stays in [0, 1)", () => {
    const first = seededRandom(7);
    const second = seededRandom(7);
    const a = Array.from({ length: 20 }, () => first());
    const b = Array.from({ length: 20 }, () => second());
    expect(a).toEqual(b);

    expect(seededRandom(7)()).not.toBe(seededRandom(8)());

    const draws = seededRandom(42);
    for (let i = 0; i < 1000; i++) {
      const value = draws();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe("runAttackJob", () => {
  it("throttles progress and ends with one done message carrying the result", async () => {
    const clock = { now: 0 };
    const { hooks, messages } = fakeHooks(clock);
    await runAttackJob(1, ticking(clock, 500), hooks, DEFAULT_HARNESS_OPTIONS);

    const last = messages[messages.length - 1];
    expect(last).toEqual({ type: "done", jobId: 1, result: "finished" });

    const progress = messages.filter((m) => m.type === "progress");
    expect(progress.length).toBeGreaterThanOrEqual(1);
    expect(progress.length).toBeLessThanOrEqual(Math.ceil(5000 / 50) + 1);

    const doneValues = progress.map((m) =>
      m.type === "progress" ? m.done : -1,
    );
    for (let i = 1; i < doneValues.length; i++) {
      expect(doneValues[i]).toBeGreaterThan(doneValues[i - 1] as number);
    }
  });

  it("stops posting once the job is cancelled", async () => {
    const clock = { now: 0 };
    const { hooks, messages } = fakeHooks(clock, true);
    await runAttackJob(2, ticking(clock, 500), hooks, DEFAULT_HARNESS_OPTIONS);

    expect(messages.length).toBe(1);
    expect(messages.some((m) => m.type === "done")).toBe(false);
  });

  it("reports a thrown error once and posts nothing after it", async () => {
    const clock = { now: 0 };
    const { hooks, messages } = fakeHooks(clock);
    function* failing(): AttackRun<string> {
      yield { done: 1, total: 3, label: "one", snapshot: null };
      yield { done: 2, total: 3, label: "two", snapshot: null };
      throw new Error("boom");
    }
    await runAttackJob(3, failing(), hooks, DEFAULT_HARNESS_OPTIONS);

    const last = messages[messages.length - 1];
    expect(last).toEqual({ type: "error", jobId: 3, message: "boom" });
    expect(messages.some((m) => m.type === "done")).toBe(false);
  });

  it("posts exactly one done message and no progress for an immediate return", async () => {
    const clock = { now: 0 };
    const { hooks, messages } = fakeHooks(clock);
    function* immediate(): AttackRun<string> {
      return "instant";
    }
    await runAttackJob(4, immediate(), hooks, DEFAULT_HARNESS_OPTIONS);

    expect(messages).toEqual([{ type: "done", jobId: 4, result: "instant" }]);
  });
});

describe("runAttackJob progress cadence (fake clock)", () => {
  // Every yield does CHUNK_MS of fake work, so the test needs no real time and is deterministic.
  const CHUNK_MS = 7;
  const YIELDS = 400;

  function cadenceHooks(clock: { now: number }, posts: number[]): HarnessHooks {
    return {
      now: () => clock.now,
      yieldToEventLoop: () => Promise.resolve(),
      post: (message) => {
        if (message.type === "progress") posts.push(clock.now);
      },
      isCancelled: () => false,
    };
  }

  function* steadyWork(clock: { now: number }): AttackRun<string> {
    for (let i = 1; i <= YIELDS; i++) {
      clock.now += CHUNK_MS;
      yield { done: i, total: YIELDS, label: "step", snapshot: null };
    }
    return "finished";
  }

  it("keeps the gap between progress messages within the interval plus one yield", async () => {
    const clock = { now: 0 };
    const posts: number[] = [];
    await runAttackJob(
      6,
      steadyWork(clock),
      cadenceHooks(clock, posts),
      DEFAULT_HARNESS_OPTIONS,
    );

    expect(posts.length).toBeGreaterThan(1);
    const gaps = posts
      .slice(1)
      .map((time, index) => time - (posts[index] ?? 0));
    const bound = DEFAULT_HARNESS_OPTIONS.progressIntervalMs + CHUNK_MS;
    expect(Math.max(...gaps)).toBeLessThanOrEqual(bound);
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(
      DEFAULT_HARNESS_OPTIONS.progressIntervalMs,
    );
  });
});
