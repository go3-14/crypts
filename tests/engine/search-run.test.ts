// The substitution search run state (plan 03-24). Messages from another job never change the run, so a stopped
// or replaced run cannot mix its results into the one that replaced it. Each closing message sets its copy.
import { describe, expect, it } from "vitest";
import {
  applySearchMessage,
  idleRun,
  LOAD_REASON,
  STOP_REASON,
  startingRun,
  totalSwaps,
  UNAVAILABLE_REASON,
} from "../../app/algorithms/substitution/searchRun";
import type { SearchJobMessage } from "../../app/algorithms/substitution/attacks/searchJob";

const KEY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function progress(
  jobId: number,
  swapsDone: number,
  score: number,
): SearchJobMessage {
  return {
    type: "progress",
    jobId,
    restart: 1,
    restarts: 2,
    swapsDone,
    currentScore: score,
    bestKey: KEY,
    bestScore: score,
  };
}

const restart = (jobId: number, swapsTried: number): SearchJobMessage => ({
  type: "restart",
  jobId,
  result: {
    restart: 1,
    seed: 3,
    startKey: KEY,
    startScore: -2000,
    bestKey: KEY,
    bestScore: -1700,
    evaluations: 10,
    swapsTried,
    acceptedSwaps: 2,
    swaps: [],
    swapLogTruncated: false,
    noClimb: null,
  },
});

describe("the search run state", () => {
  it("ignores every message from a job other than the current one", () => {
    const run = startingRun(5, "CIPHER", [], 20);
    const after = applySearchMessage(run, progress(4, 100, -1500));
    expect(after).toBe(run);
    expect(
      applySearchMessage(run, {
        type: "stopped",
        jobId: 4,
        reason: "stop-pressed",
        restartsDone: 0,
      }),
    ).toBe(run);
  });

  it("records progress points and restarts for the curve and the replay, in order", () => {
    let run = startingRun(1, "CIPHER", [{ cipher: "C", plain: "Q" }], 2);
    run = applySearchMessage(run, progress(1, 40, -1600));
    run = applySearchMessage(run, restart(1, 40));
    expect(run.status).toBe("running");
    expect(run.points).toEqual([{ swaps: 40, score: -1600, restart: 1 }]);
    expect(run.restarts).toHaveLength(1);
    expect(run.locks).toEqual([{ cipher: "C", plain: "Q" }]);
    expect(run.text).toBe("CIPHER");
    expect(totalSwaps(run.restarts)).toBe(40);
  });

  it("a done message sets the finished state, and the finished copy counts its restarts", () => {
    let run = startingRun(2, "CIPHER", [], 2);
    run = applySearchMessage(run, {
      type: "done",
      jobId: 2,
      bestCandidate: { key: KEY, score: -1700, restart: 1 },
      restarts: 2,
      totalLetters: 6,
      scoredLetters: 6,
      truncated: false,
      compareKey: null,
      compareScore: null,
    });
    expect(run.status).toBe("finished");
    expect(run.finished?.restarts).toBe(2);
    expect(run.reason).toBeNull();
  });

  it("a done message carries the compare key and its score into the finished state", () => {
    let run = startingRun(4, "CIPHER", [], 2);
    run = applySearchMessage(run, {
      type: "done",
      jobId: 4,
      bestCandidate: { key: KEY, score: -1700, restart: 1 },
      restarts: 2,
      totalLetters: 6,
      scoredLetters: 6,
      truncated: false,
      compareKey: "BCDEFGHIJKLMNOPQRSTUVWXYZA",
      compareScore: -1800,
    });
    expect(run.finished?.compareKey).toBe("BCDEFGHIJKLMNOPQRSTUVWXYZA");
    expect(run.finished?.compareScore).toBe(-1800);
  });

  it("a stop keeps the restarts already finished and gives the stop reason", () => {
    let run = startingRun(3, "CIPHER", [], 20);
    run = applySearchMessage(run, restart(3, 12));
    run = applySearchMessage(run, {
      type: "stopped",
      jobId: 3,
      reason: "stop-pressed",
      restartsDone: 1,
    });
    expect(run.status).toBe("stopped");
    expect(run.reason).toBe(STOP_REASON);
    expect(run.restarts).toHaveLength(1);
  });

  it("a load error gives the table copy, and no finished state", () => {
    const run = applySearchMessage(startingRun(6, "CIPHER", [], 20), {
      type: "error",
      jobId: 6,
      kind: "load",
      message: "the table request returned 404",
    });
    expect(run.status).toBe("error");
    expect(run.reason).toBe(LOAD_REASON);
    expect(run.finished).toBeNull();
  });

  it("an unavailable run carries the browser copy, and an idle run has no reason", () => {
    expect(idleRun("unavailable").reason).toBe(UNAVAILABLE_REASON);
    expect(idleRun().reason).toBeNull();
  });
});
