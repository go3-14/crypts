// The columnar column-anagramming search: the order search (enumeration and climb), the width loop, the registry
// job, the short-text flag and the progress of the job. The score is the committed quadgram table.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  COLUMNAR_CLIMB_RESTARTS,
  COLUMNAR_FULL_WIDTH,
  ColumnarSearchError,
  columnarAnagramJob,
  columnarOrderSearch,
  columnarWidthSearch,
  keywordForOrder,
  permutations,
  columnMove,
  columnSwap,
} from "../../app/algorithms/columnar-transposition/attacks/anagramSearch";
import { attacks } from "../../app/algorithms/columnar-transposition/attacks";
import { COLUMNAR_PRACTICE_CIPHERTEXT } from "../../app/algorithms/columnar-transposition/practice";
import {
  columnarDecrypt,
  columnarEncrypt,
  columnarOrderFromKeyword,
} from "../../app/engine/columnar";
import { lettersOf } from "../../app/engine/vigenere";
import type { AttackProgress } from "../../app/attacks/types";
import type { ScoreFn } from "../../app/engine/substitution-search";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

const PASSAGE =
  "Elizabeth could not help thinking that Mr Darcy had been very much pleased with the evening and that the family at Longbourn were very fond of company and very willing to talk of their neighbours and their affairs.";

function scoreFn(): ScoreFn {
  const binary = new Uint8Array(readFileSync(BINARY_PATH));
  return loadQuadgrams(binary, meta);
}

// A ciphertext of the passage with a keyword, as the engine writes it.
function cipherOf(text: string, keyword: string): string {
  return columnarEncrypt(text, keyword);
}

function letterCounts(text: string): number[] {
  const counts = new Array<number>(26).fill(0);
  for (const ch of lettersOf(text)) {
    counts[ch.charCodeAt(0) - 65] = (counts[ch.charCodeAt(0) - 65] ?? 0) + 1;
  }
  return counts;
}

function drain<R>(run: Generator<AttackProgress, R, void>): {
  progress: AttackProgress[];
  result: R;
} {
  const progress: AttackProgress[] = [];
  for (;;) {
    const next = run.next();
    if (next.done === true) return { progress, result: next.value };
    progress.push(next.value);
  }
}

describe("column order search", () => {
  it("enumerates all 6 orders at width 3 and returns the best", () => {
    const cipher = cipherOf(PASSAGE, "CAB");
    const result = columnarOrderSearch(cipher, 3, 1, scoreFn());
    expect(result.method).toBe("enumerate");
    expect(result.visited).toBe(6);
    expect([...result.order].sort((a, b) => a - b)).toEqual([0, 1, 2]);
  });

  it("uses the enumerate method at the full width, and reports it", () => {
    expect(COLUMNAR_FULL_WIDTH).toBe(8);
    const cipher = cipherOf(PASSAGE, "BEARGKOD");
    const result = columnarOrderSearch(cipher, 8, 1, scoreFn());
    expect(result.method).toBe("enumerate");
    expect(result.restarts).toBe(0);
    expect(result.visited).toBe(40320);
  });

  it("climbs at width 10 with 30 restarts, and reports the climb", () => {
    expect(COLUMNAR_CLIMB_RESTARTS).toBe(30);
    const cipher = cipherOf(PASSAGE, "ZEBRASTUVW");
    const result = columnarOrderSearch(cipher, 10, 7, scoreFn());
    expect(result.method).toBe("climb");
    expect(result.restarts).toBe(30);
    expect(result.restartLog).toHaveLength(30);
  });

  it("never ends a restart below its own random start", () => {
    const cipher = cipherOf(PASSAGE, "ZEBRASTUVW");
    const result = columnarOrderSearch(cipher, 10, 7, scoreFn());
    for (const entry of result.restartLog) {
      expect(entry.bestScore).toBeGreaterThanOrEqual(entry.startScore);
    }
    const best = Math.max(...result.restartLog.map((e) => e.bestScore));
    expect(result.score).toBe(best);
  });

  it("gives the same order for two runs with the same seed", () => {
    const cipher = cipherOf(PASSAGE, "ZEBRASTUV");
    const first = columnarOrderSearch(cipher, 9, 42, scoreFn());
    const second = columnarOrderSearch(cipher, 9, 42, scoreFn());
    expect(second.order).toEqual(first.order);
    expect(second.score).toBe(first.score);
  });

  it("keeps the letters of every climb move: the reading has the same letters", () => {
    const cipher = cipherOf(PASSAGE, "ZEBRASTUVW");
    const result = columnarOrderSearch(cipher, 10, 3, scoreFn());
    const keyword = keywordForOrder(result.order);
    const reading = columnarDecrypt(cipher, keyword);
    expect(letterCounts(reading)).toEqual(letterCounts(cipher));
    expect(columnarOrderFromKeyword(keyword)).toEqual(result.order);
  });

  it("generates each permutation once, with a fresh array", () => {
    const seen = new Set<string>();
    let count = 0;
    for (const order of permutations(4)) {
      seen.add(order.join(","));
      count += 1;
    }
    expect(count).toBe(24);
    expect(seen.size).toBe(24);
  });

  it("applies a column move and a column swap as one change each", () => {
    expect(columnMove([0, 1, 2, 3], 0, 2)).toEqual([1, 2, 0, 3]);
    expect(columnSwap([0, 1, 2, 3], 1, 3)).toEqual([0, 3, 2, 1]);
  });
});

describe("width loop and registry", () => {
  it("returns eleven entries for widths 2 to 12, sorted by score descending", () => {
    const cipher = cipherOf(PASSAGE.slice(0, 120), "ZEBRAS");
    const entries = columnarWidthSearch(cipher, 5, scoreFn());
    expect(entries.map((entry) => entry.width).sort((a, b) => a - b)).toEqual([
      2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    for (let i = 1; i < entries.length; i += 1) {
      expect(entries[i - 1]?.score ?? 0).toBeGreaterThanOrEqual(
        entries[i]?.score ?? 0,
      );
    }
  });

  it("has exactly one registry key, the prefixed column-anagramming name", () => {
    expect(Object.keys(attacks)).toEqual([
      "columnar-transposition/column-anagramming",
    ]);
  });

  it("runs the job with a width loop when no width is given", () => {
    const cipher = cipherOf(PASSAGE, "ZEBRASTUV");
    const { result } = drain(
      columnarAnagramJob({
        ciphertext: cipher,
        seed: 1,
        binary: new Uint8Array(readFileSync(BINARY_PATH)),
        meta,
      }),
    );
    expect(result.mode).toBe("width-loop");
    expect(result.entries).toHaveLength(11);
    expect(result.top).toBe(result.entries[0]);
    expect(result.climbed).toBe(true);
  });

  it("runs the job at one width when a width is given", () => {
    const cipher = cipherOf(PASSAGE, "ZEBRAS");
    const { result } = drain(
      columnarAnagramJob({
        ciphertext: cipher,
        seed: 1,
        width: 6,
        binary: new Uint8Array(readFileSync(BINARY_PATH)),
        meta,
      }),
    );
    expect(result.mode).toBe("known-width");
    expect(result.entries).toHaveLength(1);
    expect(result.top.width).toBe(6);
    expect(result.climbed).toBe(false);
  });

  it("refuses an empty text and a width outside 2 to 12", () => {
    const binary = new Uint8Array(readFileSync(BINARY_PATH));
    expect(() =>
      drain(columnarAnagramJob({ ciphertext: "  ", seed: 1, binary, meta })),
    ).toThrow(ColumnarSearchError);
    expect(() =>
      drain(
        columnarAnagramJob({
          ciphertext: "ABCDEF",
          seed: 1,
          width: 13,
          binary,
          meta,
        }),
      ),
    ).toThrow(ColumnarSearchError);
  });
});

describe("short text flag and progress", () => {
  it("flags a text of 49 letters as short and still returns results", () => {
    const text = "a".repeat(49);
    const cipher = cipherOf(text, "ZEBRAS");
    expect(lettersOf(cipher)).toHaveLength(49);
    const { result } = drain(
      columnarAnagramJob({
        ciphertext: cipher,
        seed: 1,
        width: 4,
        binary: new Uint8Array(readFileSync(BINARY_PATH)),
        meta,
      }),
    );
    expect(result.flags).toEqual(["short-text"]);
    expect(result.entries).toHaveLength(1);
  });

  it("does not flag a text of 50 letters", () => {
    const text = "b".repeat(50);
    const cipher = cipherOf(text, "ZEBRAS");
    const { result } = drain(
      columnarAnagramJob({
        ciphertext: cipher,
        seed: 1,
        width: 4,
        binary: new Uint8Array(readFileSync(BINARY_PATH)),
        meta,
      }),
    );
    expect(result.flags).toEqual([]);
  });

  it("gives progress that never decreases in percent", () => {
    const cipher = cipherOf(PASSAGE.slice(0, 160), "ZEBRASTUV");
    const { progress } = drain(
      columnarAnagramJob({
        ciphertext: cipher,
        seed: 2,
        binary: new Uint8Array(readFileSync(BINARY_PATH)),
        meta,
      }),
    );
    expect(progress.length).toBeGreaterThan(0);
    let last = -1;
    for (const report of progress) {
      expect(report.done).toBeGreaterThanOrEqual(last);
      expect(report.total).toBeGreaterThan(0);
      last = report.done;
    }
  });
});

describe("practice width and the fast reading", () => {
  it("runs the known-width search at width 8 on the practice text and keeps the letter counts", () => {
    const result = columnarOrderSearch(
      COLUMNAR_PRACTICE_CIPHERTEXT,
      8,
      1,
      scoreFn(),
    );
    expect(result.order).toHaveLength(8);
    const reading = columnarDecrypt(
      COLUMNAR_PRACTICE_CIPHERTEXT,
      keywordForOrder(result.order),
    );
    expect(letterCounts(reading)).toEqual(
      letterCounts(COLUMNAR_PRACTICE_CIPHERTEXT),
    );
  });

  it("builds a keyword whose order is the given order", () => {
    const order = [3, 0, 2, 1, 5, 4];
    expect(columnarOrderFromKeyword(keywordForOrder(order))).toEqual(order);
  });

  it("reads the working example back with the engine decrypt, in the same order", () => {
    const cipher = "EVLNACDTESEAROFODEECWIREE";
    expect(columnarOrderFromKeyword("ZEBRAS")).toEqual([4, 2, 1, 3, 5, 0]);
    expect(columnarDecrypt(cipher, "ZEBRAS")).toBe("WEAREDISCOVEREDFLEEATONCE");
  });
});

// The recorded climb steps. They add a log and draw nothing from the seeded generator, so the search is the same
// as it was before the log: the pinned values below were measured on the code without the log.
describe("columnar climb: recorded steps", () => {
  const plain = lettersOf(PASSAGE).slice(0, 200);
  const cipher = columnarEncrypt(
    plain,
    keywordForOrder([2, 0, 5, 1, 4, 3, 7, 6, 9, 8]),
  );
  const score = scoreFn();
  // The score of an order, through the same reading the search scores.
  function scoreOfOrder(order: readonly number[]): number {
    const reading = columnarDecrypt(cipher, keywordForOrder(order));
    const indexes = new Uint8Array(reading.length);
    for (let i = 0; i < reading.length; i += 1) {
      indexes[i] = reading.charCodeAt(i) - 65;
    }
    return score(indexes);
  }

  it("keeps the search result of the pinned run", () => {
    const result = columnarOrderSearch(cipher, 10, 99, score);
    expect(result.method).toBe("climb");
    expect(result.order).toEqual([2, 0, 5, 1, 4, 3, 7, 6, 9, 8]);
    expect(result.score).toBe(-721.9058590000004);
    expect(result.visited).toBe(14988);
  });

  it("replays the best restart: each recorded step gives the next order and its score", () => {
    const result = columnarOrderSearch(cipher, 10, 99, score);
    const best = result.bestRestart;
    expect(best).not.toBeNull();
    if (best === null) return;
    expect(best.start).toHaveLength(10);
    expect(best.startScore).toBe(scoreOfOrder(best.start));
    expect(best.moves.length).toBeGreaterThan(0);
    let order = [...best.start];
    for (const step of best.moves) {
      order =
        step.kind === "move"
          ? columnMove(order, step.from, step.to)
          : columnSwap(order, step.from, step.to);
      expect(step.score).toBe(scoreOfOrder(order));
    }
    expect(order).toEqual(result.order);
    expect(best.moves[best.moves.length - 1]?.score).toBe(result.score);
  });

  it("gives a replay for climbed widths and none for enumerated ones", () => {
    const entries = columnarWidthSearch(cipher, 11, score);
    for (const entry of entries) {
      expect(entry.replay !== null).toBe(entry.climbed);
    }
  });
});
