// The staged search's replay, cap and restart log (plan 04-38). The copy "Each accepted swap raised the score."
// ships only if every accepted move raises the score, so the replay test checks that on a real run.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ENIGMA_PRACTICE } from "../../app/algorithms/enigma/practice";
import {
  clampCap,
  enigmaStagedSearchJob,
  type EnigmaSearchResult,
} from "../../app/algorithms/enigma/attacks/stageSearch";
import {
  climbRestart,
  ENIGMA_PLUG_CAP,
  ENIGMA_RESTARTS,
  lettersToCodes,
  type PlugPair,
} from "../../app/engine/enigma-search";
import { enigmaLetters } from "../../app/engine/enigma";
import { seededRandom } from "../../app/engine/rng";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";

const QUADGRAM_BINARY = new Uint8Array(
  readFileSync(
    new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
  ),
);
const QUADGRAM_META = JSON.parse(
  readFileSync(
    new URL(
      "../../app/analysis/data/english-quadgrams.meta.json",
      import.meta.url,
    ),
    "utf8",
  ),
) as unknown;
const quadgramScore = loadQuadgrams(QUADGRAM_BINARY, QUADGRAM_META);
const CIPHER_300 = enigmaLetters(ENIGMA_PRACTICE.ciphertext).slice(0, 300);

function drain(run: Generator<unknown, unknown, unknown>): unknown {
  for (;;) {
    const next = run.next();
    if (next.done) return next.value;
  }
}

describe("clampCap", () => {
  it("uses the engine cap by default and keeps the cap between 0 and 4", () => {
    expect(clampCap(undefined)).toBe(ENIGMA_PLUG_CAP);
    expect(clampCap(NaN)).toBe(ENIGMA_PLUG_CAP);
    expect(clampCap(0)).toBe(0);
    expect(clampCap(3.7)).toBe(3);
    expect(clampCap(9)).toBe(4);
    expect(clampCap(-2)).toBe(0);
  });
});

describe("the climb observer", () => {
  it("does not change the climb result, and reports the start board first", () => {
    const cipher = lettersToCodes(CIPHER_300.slice(0, 120));
    const order = ["II", "IV", "V"] as const;
    const window = [10, 4, 24] as const;
    const plain = climbRestart(
      cipher,
      [...order] as never,
      [...window] as never,
      4,
      quadgramScore,
      seededRandom(7),
      0,
    );
    const seen: { pairs: readonly PlugPair[]; score: number }[] = [];
    const observed = climbRestart(
      cipher,
      [...order] as never,
      [...window] as never,
      4,
      quadgramScore,
      seededRandom(7),
      0,
      (pairs, score) => seen.push({ pairs: [...pairs], score }),
    );
    expect(observed).toEqual(plain);
    expect(seen[0]?.pairs).toEqual([]);
    expect(seen[seen.length - 1]?.score).toBe(plain.score);
  });
});

describe("the staged search job", () => {
  it(
    "the replay of the best restart raises the score at every accepted move, and ends on the best result",
    { timeout: 180000 },
    () => {
      const search = drain(
        enigmaStagedSearchJob({
          ciphertext: CIPHER_300,
          seed: 2026,
          binary: QUADGRAM_BINARY,
          meta: QUADGRAM_META,
        }),
      ) as EnigmaSearchResult;
      expect(search.cap).toBe(4);
      expect(search.restarts).toHaveLength(20 * ENIGMA_RESTARTS);
      expect(search.replay.length).toBeGreaterThanOrEqual(1);
      expect(search.replay[0]?.pairs).toBe("");
      for (let i = 1; i < search.replay.length; i++) {
        expect(search.replay[i]!.score).toBeGreaterThan(
          search.replay[i - 1]!.score,
        );
      }
      const last = search.replay[search.replay.length - 1];
      expect(last?.score).toBe(search.best.score);
      expect(last?.pairs).toBe(search.best.pairs);
      for (const board of search.replay) {
        const count = board.pairs === "" ? 0 : board.pairs.split(" ").length;
        expect(count).toBeLessThanOrEqual(4);
      }
    },
  );

  it(
    "a cap of 0 climbs no pairs and its replay is the start board only",
    { timeout: 180000 },
    () => {
      const search = drain(
        enigmaStagedSearchJob({
          ciphertext: CIPHER_300,
          seed: 2026,
          binary: QUADGRAM_BINARY,
          meta: QUADGRAM_META,
          cap: 0,
        }),
      ) as EnigmaSearchResult;
      expect(search.cap).toBe(0);
      expect(search.best.pairs).toBe("");
      expect(search.replay).toHaveLength(1);
      expect(
        search.candidates.every((candidate) => candidate.pairs === ""),
      ).toBe(true);
    },
  );
});
