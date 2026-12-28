// The language-score search job and the attack registry (plan 03-24). The job takes a score function and
// reports through hooks, so its throttle, stop and error paths are checked here with a fake clock.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  runSearchJob,
  PROGRESS_INTERVAL_MS,
  type SearchJobMessage,
  type SearchJobHooks,
} from "../../app/algorithms/substitution/attacks/searchJob";
import { encryptSubstitution } from "../../app/engine/substitution";
import { prepareText, scoreKey } from "../../app/engine/substitution-search";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

function committedBinary(): Uint8Array {
  return new Uint8Array(readFileSync(BINARY_PATH));
}

const ENGLISH =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.";

describe("the search job", () => {
  const score = loadQuadgrams(committedBinary(), meta);
  const cipher = encryptSubstitution(ENGLISH, "QWERTYUIOPASDFGHJKLZXCVBNM");

  it("posts progress no more often than the throttle window, using the injected clock", () => {
    const messages: SearchJobMessage[] = [];
    const progressTimes: number[] = [];
    let clock = 0;
    const hooks: SearchJobHooks = {
      now: () => {
        clock += 1;
        return clock;
      },
      post: (message) => {
        messages.push(message);
        if (message.type === "progress") progressTimes.push(clock);
      },
      isCancelled: () => false,
    };
    runSearchJob(
      7,
      { text: cipher, locks: [], restarts: 3, seed: 99 },
      score,
      hooks,
    );
    expect(progressTimes.length).toBeGreaterThan(0);
    for (let i = 1; i < progressTimes.length; i++) {
      const gap = (progressTimes[i] ?? 0) - (progressTimes[i - 1] ?? 0);
      expect(gap).toBeGreaterThanOrEqual(PROGRESS_INTERVAL_MS);
    }
    for (const message of messages) {
      expect(message.jobId).toBe(7);
    }
  });

  it("each progress message carries the best score so far, and it never falls", () => {
    const scores: number[] = [];
    let clock = 0;
    runSearchJob(1, { text: cipher, locks: [], restarts: 2, seed: 5 }, score, {
      now: () => {
        clock += PROGRESS_INTERVAL_MS;
        return clock;
      },
      post: (message) => {
        if (message.type === "progress") scores.push(message.bestScore);
      },
      isCancelled: () => false,
    });
    expect(scores.length).toBeGreaterThan(1);
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i] ?? 0).toBeGreaterThanOrEqual(scores[i - 1] ?? 0);
    }
  });

  it("a stop request ends the run with a stopped message and the restarts finished so far", () => {
    const messages: SearchJobMessage[] = [];
    let checks = 0;
    runSearchJob(
      4,
      { text: cipher, locks: [], restarts: 20, seed: 11 },
      score,
      {
        now: () => 0,
        post: (message) => messages.push(message),
        isCancelled: () => {
          checks += 1;
          return checks > 2;
        },
      },
    );
    const last = messages[messages.length - 1];
    expect(last?.type).toBe("stopped");
    expect(messages.some((m) => m.type === "done")).toBe(false);
    if (last?.type === "stopped") {
      expect(last.jobId).toBe(4);
      expect(last.reason).toBe("stop-pressed");
      expect(last.restartsDone).toBeLessThan(20);
    }
  });

  it("a finished run posts one restart message per restart, then done", () => {
    const messages: SearchJobMessage[] = [];
    runSearchJob(2, { text: cipher, locks: [], restarts: 3, seed: 21 }, score, {
      now: () => 0,
      post: (m) => messages.push(m),
      isCancelled: () => false,
    });
    expect(messages.filter((m) => m.type === "restart").length).toBe(3);
    expect(messages[messages.length - 1]?.type).toBe("done");
  });

  it("an out-of-range restart count posts an input error and no progress", () => {
    const messages: SearchJobMessage[] = [];
    runSearchJob(3, { text: cipher, locks: [], restarts: 61, seed: 1 }, score, {
      now: () => 0,
      post: (m) => messages.push(m),
      isCancelled: () => false,
    });
    expect(messages).toHaveLength(1);
    expect(messages[0]?.type).toBe("error");
    if (messages[0]?.type === "error") {
      expect(messages[0].kind).toBe("input");
    }
  });
});

describe("the attack registry", () => {
  it("registers language-score-search once, and no two registered ids collide across folders", async () => {
    // The attack worker merges every folder's attacks/index.ts into one object, so the ids must not collide.
    const algorithms = fileURLToPath(
      new URL("../../app/algorithms/", import.meta.url),
    );
    const ids: string[] = [];
    // Each key names its folder, as "<folder>/<name>" or "<folder>-<name>" (the AES key is "aes-square-4").
    // The Phase 3 substitution key predates the rule and the substitution page and its tests use it by this
    // name, so it is the one listed exception.
    const UNPREFIXED = new Set(["language-score-search"]);
    const unprefixed: string[] = [];
    for (const folder of readdirSync(algorithms)) {
      const entry = join(algorithms, folder, "attacks", "index.ts");
      if (!existsSync(entry)) continue;
      const mod = (await import(pathToFileURL(entry).href)) as {
        attacks: Record<string, unknown>;
      };
      for (const id of Object.keys(mod.attacks)) {
        ids.push(id);
        const named =
          id.startsWith(`${folder}/`) || id.startsWith(`${folder}-`);
        if (!UNPREFIXED.has(id) && !named) {
          unprefixed.push(`${folder}: ${id}`);
        }
      }
    }
    expect(ids.filter((id) => id === "language-score-search")).toHaveLength(1);
    expect(new Set(ids).size).toBe(ids.length);
    expect(unprefixed).toEqual([]);
  });
});

describe("the compare score on the done message", () => {
  const score = loadQuadgrams(committedBinary(), meta);
  const KEY = "QWERTYUIOPASDFGHJKLZXCVBNM";
  // Longer than the scoring limit, so the first 400 letters are the ones scored.
  const LONG_PLAIN = ENGLISH + ENGLISH;
  const cipher = encryptSubstitution(LONG_PLAIN, KEY);

  function doneOf(params: {
    text: string;
    compareKey?: string;
  }): Extract<SearchJobMessage, { type: "done" }> {
    const messages: SearchJobMessage[] = [];
    runSearchJob(
      1,
      {
        text: params.text,
        locks: [],
        restarts: 2,
        seed: 5,
        ...(params.compareKey === undefined
          ? {}
          : { compareKey: params.compareKey }),
      },
      score,
      {
        now: () => 0,
        post: (message) => messages.push(message),
        isCancelled: () => false,
      },
    );
    const done = messages[messages.length - 1];
    if (done?.type !== "done") throw new Error("the run did not finish");
    return done;
  }

  it("is null for a run that sends no compare key, and behaves as before", () => {
    const done = doneOf({ text: cipher });
    expect(done.compareKey).toBeNull();
    expect(done.compareScore).toBeNull();
    expect(done.restarts).toBe(2);
  });

  it("scores the compare key over the same first 400 letters the search scored", () => {
    const done = doneOf({ text: cipher, compareKey: KEY });
    expect(done.compareKey).toBe(KEY);
    expect(prepareText(cipher).truncated).toBe(true);
    expect(done.compareScore).toBe(
      scoreKey(prepareText(cipher).letters, KEY, score),
    );
  });

  it("gives no compare score for a compare key that is not a rearrangement", () => {
    const done = doneOf({
      text: cipher,
      compareKey: "AAAAAAAAAAAAAAAAAAAAAAAAAA",
    });
    expect(done.compareKey).toBeNull();
    expect(done.compareScore).toBeNull();
  });
});
