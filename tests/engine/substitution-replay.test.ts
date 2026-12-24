import { describe, expect, it } from "vitest";
import {
  decryptSubstitution,
  encryptSubstitution,
} from "../../app/engine/substitution";
import {
  mulberry32,
  prepareText,
  replaySwaps,
  runRestarts,
  SEARCH_LOG_LIMIT,
  SEARCH_TEXT_LETTER_LIMIT,
  type AcceptedSwap,
  type RestartResult,
  type SearchResult,
} from "../../app/engine/substitution-search";
import {
  bestRestartOf,
  buildReplay,
  REPLAY_LISTING,
  scoredPrefix,
  scoreDigits,
  type ReplayModel,
} from "../../app/algorithms/substitution/replay";
import type { SearchRun } from "../../app/algorithms/substitution/searchRun";
import { traceViolations } from "../../app/trace/index";
import type { TapePane } from "../../app/trace/types";

// English letter weights, A to Z. A toy score for the engine: the sum of the weight of each decoded letter.
const WEIGHT = [
  8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.8, 4.0, 2.4, 6.7, 7.5,
  1.9, 0.1, 6.0, 6.3, 9.1, 2.8, 1.0, 2.4, 0.15, 2.0, 0.07,
];
function toyScore(plain: Uint8Array): number {
  let total = 0;
  for (const p of plain) total += WEIGHT[p] ?? 0;
  return total;
}

const KEY = "PHQGIUMEAYLNOFDXJKRCVSTZWB";
const PLAIN =
  "IT WAS THE BEST OF TIMES, IT WAS THE WORST OF TIMES, IT WAS THE AGE OF WISDOM, IT WAS THE AGE OF FOOLISHNESS, IT WAS THE EPOCH OF BELIEF, IT WAS THE EPOCH OF INCREDULITY";
const CIPHER = encryptSubstitution(PLAIN, KEY);
// The passage has 129 letters, so four copies have 516: the search scores only the first 400 and the replay says so.
const LONG_CIPHER = Array.from({ length: 4 }, () => CIPHER).join(" ");

const LISTING_IDS = new Set(REPLAY_LISTING.map((line) => line.id));

function finishedRun(text: string, result: SearchResult): SearchRun {
  const best = result.bestCandidate;
  return {
    status: "finished",
    jobId: 1,
    text,
    locks: [],
    requestedRestarts: result.restarts.length,
    progress: null,
    restarts: result.restarts,
    points: [],
    finished: {
      bestCandidate: best,
      restarts: result.restarts.length,
      totalLetters: result.totalLetters,
      scoredLetters: result.scoredLetters,
      truncated: result.truncated,
      compareKey: null,
      compareScore: null,
    },
    reason: null,
  };
}

function bestRestartFor(
  text: string,
  seed: number,
  restarts = 6,
): RestartResult {
  const result = runRestarts(text, toyScore, { seed, restarts });
  const best = bestRestartOf(finishedRun(text, result));
  if (best === null) throw new Error("the test run has no best restart");
  return best;
}

function modelFor(text: string, restart: RestartResult): ReplayModel {
  return buildReplay({
    text,
    startKey: restart.startKey,
    startScore: restart.startScore,
    swaps: restart.swaps,
    swapLogTruncated: restart.swapLogTruncated,
  });
}

// The cells of one tape pane at a step, as strings.
function tapeAt(model: ReplayModel, index: number, paneId: string): string[] {
  const step = model.trace.at(index);
  const pane = step.panes.find((item) => item.id === paneId);
  if (pane === undefined || pane.kind !== "tape") {
    throw new Error(`step ${index} has no tape ${paneId}`);
  }
  return (pane as TapePane).cells.map((cell) => String(cell));
}

function keyAt(model: ReplayModel, index: number): string {
  return tapeAt(model, index, "key").join("");
}

// A deterministic log of swaps between two different letters, for the cap and the timing tests.
function syntheticSwaps(count: number, seed: number): AcceptedSwap[] {
  const rng = mulberry32(seed);
  const swaps: AcceptedSwap[] = [];
  for (let i = 0; i < count; i++) {
    const a = Math.floor(rng() * 26);
    let b = Math.floor(rng() * 25);
    if (b >= a) b++;
    swaps.push({
      a: String.fromCharCode(65 + a),
      b: String.fromCharCode(65 + b),
      tried: i + 1,
      before: -100 - i,
      after: -99.5 - i,
    });
  }
  return swaps;
}

describe("the replay trace follows the logged swaps", () => {
  const best = bestRestartFor(CIPHER, 11);
  const model = modelFor(CIPHER, best);

  it("has one step for each logged swap after the start step", () => {
    expect(best.swaps.length).toBeGreaterThan(0);
    expect(model.trace.length).toBe(best.swaps.length + 1);
    expect(model.trace.at(0).id).toBe("replay/start");
    expect(model.trace.at(1).id).toBe("replay/s1");
  });

  it("starts from the start key, and each step holds the engine's key after the swaps so far", () => {
    expect(keyAt(model, 0)).toBe(best.startKey);
    for (let k = 0; k <= best.swaps.length; k++) {
      expect(keyAt(model, k)).toBe(
        replaySwaps(best.startKey, best.swaps.slice(0, k)),
      );
    }
  });

  it("ends on the best candidate, and its score is the best score, when the log was not cut", () => {
    expect(best.swapLogTruncated).toBe(false);
    const last = model.trace.length - 1;
    expect(keyAt(model, last)).toBe(best.bestKey);
    expect(model.lastKey).toBe(best.bestKey);
    const finalScore = best.swaps.at(-1)?.after ?? best.startScore;
    expect(finalScore).toBe(best.bestScore);
  });

  it("rises on every step, and each swap starts from the score the one before it reached", () => {
    best.swaps.forEach((swap, index) => {
      expect(swap.after).toBeGreaterThan(swap.before);
      const previous =
        index === 0 ? best.startScore : best.swaps[index - 1]?.after;
      expect(swap.before).toBe(previous);
    });
  });

  it("changes exactly two key cells per swap, and exactly the text letters of those two cipher letters", () => {
    // The shown text is the ciphertext, so a text letter changes when its cipher letter is one of the two.
    const cipherChars = Array.from(scoredPrefix(CIPHER).text);
    best.swaps.forEach((swap, index) => {
      const step = index + 1;
      const beforeKey = tapeAt(model, step - 1, "key");
      const afterKey = tapeAt(model, step, "key");
      const changedKey = afterKey
        .map((letter, plain) => (letter !== beforeKey[plain] ? plain : -1))
        .filter((plain) => plain >= 0);
      expect(changedKey).toHaveLength(2);
      const byName = (x: string, y: string) => x.localeCompare(y);
      const changedLetters = changedKey
        .map((plain) => afterKey[plain] ?? "")
        .sort(byName);
      expect(changedLetters).toEqual([swap.a, swap.b].sort(byName));

      const beforeText = tapeAt(model, step - 1, "out");
      const afterText = tapeAt(model, step, "out");
      const changedText = afterText
        .map((_, position) => position)
        .filter((position) => afterText[position] !== beforeText[position]);
      const expected = cipherChars
        .map((ch, position) => (ch === swap.a || ch === swap.b ? position : -1))
        .filter((position) => position >= 0);
      expect(changedText).toEqual(expected);
    });
  });

  it("passes the trace checker at every step", () => {
    expect(traceViolations(model.trace, LISTING_IDS)).toEqual([]);
  });

  it("decrypts the shown text with the last key, the same as the engine", () => {
    const last = model.trace.length - 1;
    expect(tapeAt(model, last, "out").join("")).toBe(
      decryptSubstitution(model.shownText, best.bestKey),
    );
  });

  it("says Done on the last step, and never says the replay solved the text", () => {
    const last = model.trace.at(model.trace.length - 1);
    expect(last.note).toContain(
      "Done. The last swap of the best restart has been shown.",
    );
    for (let index = 0; index < model.trace.length; index++) {
      const note = model.trace.at(index).note.toLowerCase();
      expect(note).not.toContain("solved");
      expect(note).not.toContain("true key");
    }
  });
});

describe("the scores in a step text", () => {
  it("writes every score with the decimals that show each rise", () => {
    expect(
      scoreDigits([
        { a: "A", b: "B", tried: 1, before: 846.2, after: 846.2000001 },
      ]),
    ).toBe(7);
    expect(
      scoreDigits([
        { a: "A", b: "B", tried: 1, before: -120.5, after: -118.25 },
      ]),
    ).toBe(1);
  });

  it("writes a shared score the same way on consecutive steps", () => {
    const swaps = [
      { a: "A", b: "B", tried: 1, before: 846.1500000001, after: 846.2 },
      { a: "C", b: "D", tried: 2, before: 846.2, after: 846.25 },
    ];
    const digits = scoreDigits(swaps);
    expect(swaps[0]?.after.toFixed(digits)).toBe(
      swaps[1]?.before.toFixed(digits),
    );
    for (const swap of swaps) {
      expect(Number(swap.after.toFixed(digits))).toBeGreaterThan(
        Number(swap.before.toFixed(digits)),
      );
    }
  });
});

describe("the text the replay shows is the text the search scored", () => {
  it("shows every letter of a short text", () => {
    const scored = scoredPrefix(CIPHER);
    expect(scored.cut).toBe(false);
    expect(scored.text).toBe(CIPHER);
  });

  it("shows only the first 400 letters of a longer text, and says so", () => {
    const scored = scoredPrefix(LONG_CIPHER);
    expect(scored.cut).toBe(true);
    const letters = Array.from(scored.text).filter((ch) => /[A-Za-z]/.test(ch));
    expect(letters).toHaveLength(SEARCH_TEXT_LETTER_LIMIT);
    expect(prepareText(LONG_CIPHER).totalLetters).toBeGreaterThan(
      SEARCH_TEXT_LETTER_LIMIT,
    );
  });

  it("agrees with the engine's own score for the scored letters, so the last score is the best score", () => {
    const result = runRestarts(LONG_CIPHER, toyScore, {
      seed: 21,
      restarts: 4,
    });
    const best = bestRestartOf(finishedRun(LONG_CIPHER, result));
    if (best === null) throw new Error("no best restart");
    const model = modelFor(LONG_CIPHER, best);
    expect(model.textCut).toBe(true);
    expect(model.shownText).toBe(scoredPrefix(LONG_CIPHER).text);
    if (!best.swapLogTruncated) {
      expect(best.swaps.at(-1)?.after ?? best.startScore).toBe(best.bestScore);
      expect(model.lastKey).toBe(best.bestKey);
    }
  });
});

describe("a swap that changes no text letter is never logged", () => {
  it("every logged swap has a letter that occurs in the scored text, in every restart of a run", () => {
    const result = runRestarts(CIPHER, toyScore, { seed: 5, restarts: 8 });
    const scoredLetters = new Set(
      Array.from(scoredPrefix(CIPHER).text.toUpperCase()).filter(
        (ch) => ch >= "A" && ch <= "Z",
      ),
    );
    for (const restart of result.restarts) {
      for (const swap of restart.swaps) {
        expect(scoredLetters.has(swap.a) || scoredLetters.has(swap.b)).toBe(
          true,
        );
      }
    }
  });
});

describe("the log cap and the empty log", () => {
  it("replays only the logged swaps of a capped log, never inventing one, and says the log stops", () => {
    const swaps = syntheticSwaps(SEARCH_LOG_LIMIT, 4);
    const startKey = KEY;
    const model = buildReplay({
      text: CIPHER,
      startKey,
      startScore: -200,
      swaps,
      swapLogTruncated: true,
    });
    expect(model.trace.length).toBe(SEARCH_LOG_LIMIT + 1);
    expect(model.swapLogTruncated).toBe(true);
    expect(model.lastKey).toBe(replaySwaps(startKey, swaps));
    const last = model.trace.at(model.trace.length - 1);
    expect(last.note).toContain("The log stops here");
    expect(last.note).not.toContain("Done.");
    expect(traceViolations(model.trace, LISTING_IDS)).toEqual([]);
  });

  it("gives one start step and no swaps when the restart logged none", () => {
    const model = buildReplay({
      text: CIPHER,
      startKey: KEY,
      startScore: -200,
      swaps: [],
      swapLogTruncated: false,
    });
    expect(model.trace.length).toBe(1);
    expect(model.swaps).toHaveLength(0);
    expect(keyAt(model, 0)).toBe(KEY);
  });

  it("refuses a swap of a letter with itself, rather than showing it", () => {
    expect(() =>
      buildReplay({
        text: CIPHER,
        startKey: KEY,
        startScore: 0,
        swaps: [{ a: "A", b: "A", tried: 1, before: 0, after: 1 }],
        swapLogTruncated: false,
      }),
    ).toThrow(RangeError);
  });
});

describe("the best restart follows the results panel", () => {
  const result = runRestarts(CIPHER, toyScore, { seed: 31, restarts: 6 });
  const run = finishedRun(CIPHER, result);

  it("a finished run shows its best candidate's restart", () => {
    const restart = bestRestartOf(run);
    expect(restart?.restart).toBe(result.bestCandidate.restart);
    expect(restart?.bestKey).toBe(result.bestCandidate.key);
  });

  it("a stopped run shows the top finished restart, as the results panel does", () => {
    const stopped: SearchRun = {
      ...run,
      status: "stopped",
      finished: null,
    };
    const top = [...result.restarts].sort(
      (a, b) => b.bestScore - a.bestScore || a.restart - b.restart,
    )[0];
    expect(bestRestartOf(stopped)?.restart).toBe(top?.restart);
  });

  it("a running search shows no replay yet", () => {
    expect(
      bestRestartOf({ ...run, status: "running", finished: null }),
    ).toBeNull();
  });

  it("an idle search with no restarts shows no replay", () => {
    expect(
      bestRestartOf({ ...run, status: "idle", finished: null, restarts: [] }),
    ).toBeNull();
  });
});

describe("the trace for the largest log", () => {
  it("builds in well under 100 ms for 500 logged swaps (median of five builds)", () => {
    const swaps = syntheticSwaps(SEARCH_LOG_LIMIT, 9);
    const times: number[] = [];
    for (let run = 0; run < 5; run++) {
      const start = performance.now();
      buildReplay({
        text: LONG_CIPHER,
        startKey: KEY,
        startScore: -200,
        swaps,
        swapLogTruncated: true,
      });
      times.push(performance.now() - start);
    }
    times.sort((a, b) => a - b);
    const median = times[2] ?? 0;
    console.info(
      `replay build, ${SEARCH_LOG_LIMIT} swaps on ${SEARCH_TEXT_LETTER_LIMIT} letters: median ${median.toFixed(1)} ms`,
    );
    expect(median).toBeLessThan(100);
  });
});
