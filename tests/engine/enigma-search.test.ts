import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ENIGMA_ATTACKS,
  attacks as registryAttacks,
} from "../../app/algorithms/enigma/attacks/index";
import {
  enigmaStagedSearchJob,
  type EnigmaSearchResult,
} from "../../app/algorithms/enigma/attacks/stageSearch";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  ENIGMA_PLUG_CAP,
  ENIGMA_RESTARTS,
  ENIGMA_SEARCH_LETTER_LIMIT,
  ENIGMA_STAGE_ONE_KEEP,
  ENIGMA_STARTS,
  ORDERS,
  climbRestart,
  plugFromPairs,
  stageOneCandidate,
  stageOneScores,
  stageOneTop,
  windowOfStart,
  decryptWithPlug,
  lettersToCodes,
  type WindowCodes,
} from "../../app/engine/enigma-search";
import type { ClimbResult } from "../../app/engine/enigma-search";
import { seededRandom } from "../../app/engine/rng";
import type { ScoreFn } from "../../app/engine/substitution-search";
import {
  enigmaDecrypt,
  enigmaEncrypt,
  enigmaLetters,
  type EnigmaOrder,
  type EnigmaSettings,
} from "../../app/engine/enigma";
import type { AttackProgress } from "../../app/attacks/types";

// The best climb over `restarts` restarts, drawn from one seeded generator. Only the tests use it: the search job
// runs the same restarts one at a time so it can report each restart (climbRestart in the engine).
interface PlugboardClimbParams {
  cipher: Uint8Array;
  order: EnigmaOrder;
  window: WindowCodes;
  cap: number;
  restarts: number;
  seed: number;
  score: ScoreFn;
}

function plugboardClimb(params: PlugboardClimbParams): ClimbResult {
  const rng = seededRandom(params.seed);
  let best: ClimbResult = { pairs: [], score: -Infinity };
  for (let restart = 0; restart < params.restarts; restart++) {
    const result = climbRestart(
      params.cipher,
      params.order,
      params.window,
      params.cap,
      params.score,
      rng,
      restart,
    );
    if (result.score > best.score) best = result;
  }
  return best;
}

// The committed quadgram table and its meta record. Node reads them directly, as the engine tests may.
const QUADGRAM_BINARY = new Uint8Array(
  readFileSync(
    fileURLToPath(
      new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
    ),
  ),
);
const QUADGRAM_META: unknown = JSON.parse(
  readFileSync(
    fileURLToPath(
      new URL(
        "../../app/analysis/data/english-quadgrams.meta.json",
        import.meta.url,
      ),
    ),
    "utf8",
  ),
);
const quadgramScore = loadQuadgrams(QUADGRAM_BINARY, QUADGRAM_META);

const PLAIN_120 =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood";

const SETTINGS: EnigmaSettings = {
  order: ["I", "II", "III"],
  window: "BQF",
  rings: "AAA",
  plugPairs: ["AB", "CD"],
};

// Index of coincidence of the letters of a text, computed on the text itself: sum c(c-1) over n(n-1).
function indexOfCoincidence(text: string): number {
  const counts = new Array<number>(26).fill(0);
  for (const ch of text) counts[ch.charCodeAt(0) - 65]! += 1;
  const n = text.length;
  let pairs = 0;
  for (const c of counts) pairs += c * (c - 1);
  return pairs / (n * (n - 1));
}

// A seeded generator for choosing sample candidates, so the same candidates are checked every run.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The ciphertext of the search tests: 120 letters of the opening, encrypted with the test settings.
const CIPHER_120 = enigmaEncrypt(PLAIN_120, SETTINGS);

function drain<T, R>(run: Generator<T, R, void>): { events: T[]; result: R } {
  const events: T[] = [];
  for (;;) {
    const step = run.next();
    if (step.done) return { events, result: step.value };
    events.push(step.value);
  }
}

describe("Enigma search: stage 1", () => {
  it("stage 1 covers 60 rotor orders of three distinct rotors", () => {
    expect(ORDERS).toHaveLength(60);
    for (const order of ORDERS) {
      expect(new Set(order).size).toBe(3);
    }
    expect(ENIGMA_STARTS).toBe(17576);
    expect(ENIGMA_STAGE_ONE_KEEP).toBe(20);
  });

  it(
    "stage 1 scores have 60 times 17576 values, and each index maps to one order and window",
    { timeout: 120000 },
    () => {
      const scores = stageOneScores(enigmaLetters(CIPHER_120));
      expect(scores).toHaveLength(60 * 17576);
      const seen = new Set<string>();
      for (const index of [0, 17575, 17576, 60 * 17576 - 1]) {
        const candidate = stageOneCandidate(index);
        seen.add(`${candidate.orderIndex}:${candidate.window.join(",")}`);
      }
      expect(seen.size).toBe(4);
      expect(stageOneCandidate(17576 + 5).window).toEqual(windowOfStart(5));
    },
  );

  it(
    "stage 1 score equals the index of coincidence of the reference decrypt for 5 sampled candidates",
    { timeout: 120000 },
    () => {
      const cipher = enigmaLetters(CIPHER_120);
      const scores = stageOneScores(cipher);
      const next = mulberry32(1930);
      for (let sample = 0; sample < 5; sample++) {
        const candidate = Math.floor(next() * scores.length);
        const { order, window } = stageOneCandidate(candidate);
        const windowText = window
          .map((code) => String.fromCharCode(65 + code))
          .join("");
        const plain = enigmaDecrypt(cipher, {
          order,
          window: windowText,
          rings: "AAA",
          plugPairs: [],
        });
        expect(scores[candidate]).toBeCloseTo(indexOfCoincidence(plain), 12);
      }
    },
  );

  it("stage 1 top 20 are in descending order, with ties broken by the lower candidate index", () => {
    const scores = new Float64Array(200);
    scores[10] = 0.5;
    scores[3] = 0.9;
    scores[7] = 0.5;
    scores[150] = 0.9;
    scores[190] = 0.1;
    const top = stageOneTop(scores, 4);
    expect(top.map((entry) => entry.candidate)).toEqual([3, 150, 7, 10]);
    expect(top.map((entry) => entry.score)).toEqual([0.9, 0.9, 0.5, 0.5]);
    expect(stageOneTop(scores, ENIGMA_STAGE_ONE_KEEP)).toHaveLength(
      ENIGMA_STAGE_ONE_KEEP,
    );
  });
});

describe("Enigma search: stage 2", () => {
  it("stage 2 parameters are 20 restarts and at most 4 plugboard pairs", () => {
    expect(ENIGMA_RESTARTS).toBe(20);
    expect(ENIGMA_PLUG_CAP).toBe(4);
    expect(ENIGMA_SEARCH_LETTER_LIMIT).toBe(1000);
  });

  it("stage 2 climb never returns more than 4 pairs, and never a pair with a repeated letter", () => {
    const cipher = lettersToCodes(enigmaLetters(CIPHER_120));
    const result = plugboardClimb({
      cipher,
      order: ["I", "II", "III"],
      window: [1, 2, 3],
      cap: 4,
      restarts: 3,
      seed: 7,
      score: quadgramScore,
    });
    expect(result.pairs.length).toBeLessThanOrEqual(4);
    const letters = result.pairs.flat();
    expect(new Set(letters).size).toBe(letters.length);
    for (const [a, b] of result.pairs) {
      expect(a).not.toBe(b);
    }
  });

  it("stage 2 climb score is not lower than the score of the empty board", () => {
    const cipher = lettersToCodes(enigmaLetters(CIPHER_120));
    const order: EnigmaOrder = ["II", "IV", "V"];
    const window: WindowCodes = [4, 7, 10];
    const emptyScore = quadgramScore(
      decryptWithPlug(cipher, order, window, plugFromPairs([])),
    );
    const result = plugboardClimb({
      cipher,
      order,
      window,
      cap: 4,
      restarts: 2,
      seed: 11,
      score: quadgramScore,
    });
    expect(result.score).toBeGreaterThanOrEqual(emptyScore);
  });

  it("stage 2 climb is seeded, so the same seed gives the same result", () => {
    const cipher = lettersToCodes(enigmaLetters(CIPHER_120));
    const order: EnigmaOrder = ["I", "II", "III"];
    const window: WindowCodes = [0, 0, 0];
    const params = {
      cipher,
      order,
      window,
      cap: 4,
      restarts: 2,
      seed: 99,
      score: quadgramScore,
    };
    expect(plugboardClimb(params)).toEqual(plugboardClimb(params));
  });
});

describe("Enigma search: job and registry", () => {
  it("registry key enigma/staged-search is the only key in ENIGMA_ATTACKS", () => {
    expect(Object.keys(ENIGMA_ATTACKS)).toEqual(["enigma/staged-search"]);
    expect(registryAttacks).toBe(ENIGMA_ATTACKS);
  });

  it("the source has no ring stage: no ringStage or ringPairs name in the search engine", () => {
    const source = readFileSync(
      fileURLToPath(
        new URL("../../app/engine/enigma-search.ts", import.meta.url),
      ),
      "utf8",
    );
    expect(source.match(/ringStage|ringPairs/g) ?? []).toHaveLength(0);
  });

  it("the job refuses empty input and input over the letter limit before any work starts", () => {
    const empty = enigmaStagedSearchJob({
      ciphertext: "  12 ",
      seed: 1,
      binary: QUADGRAM_BINARY,
      meta: QUADGRAM_META,
    });
    expect(empty.next()).toEqual({
      done: true,
      value: expect.objectContaining({ status: "refused", reason: "empty" }),
    });
    const long = enigmaStagedSearchJob({
      ciphertext: "A".repeat(ENIGMA_SEARCH_LETTER_LIMIT + 1),
      seed: 1,
      binary: QUADGRAM_BINARY,
      meta: QUADGRAM_META,
    });
    expect(long.next()).toEqual({
      done: true,
      value: expect.objectContaining({ status: "refused", reason: "too-long" }),
    });
  });

  it(
    "stage 2 job yields stage 1 progress, then candidates 1 to 20 with restart markers, then a final result",
    { timeout: 180000 },
    () => {
      const run = enigmaStagedSearchJob({
        ciphertext: CIPHER_120,
        seed: 5,
        binary: QUADGRAM_BINARY,
        meta: QUADGRAM_META,
      });
      const { events, result } = drain<AttackProgress, unknown>(run);
      const search = result as EnigmaSearchResult;

      expect(events[0]?.label.startsWith("Stage 1")).toBe(true);
      const stageTwoCandidates = new Set(
        events
          .map(
            (event) => event.snapshot as { stage?: number; candidate?: number },
          )
          .filter((snapshot) => snapshot.stage === 2)
          .map((snapshot) => snapshot.candidate),
      );
      expect(
        [...stageTwoCandidates].sort((a, b) => (a ?? 0) - (b ?? 0)),
      ).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));

      const restarts = events
        .map(
          (event) =>
            event.snapshot as {
              candidate?: number;
              restart?: number;
              bestScore?: number;
            },
        )
        .filter(
          (snapshot) =>
            snapshot.restart !== undefined && snapshot.candidate === 1,
        );
      expect(restarts).toHaveLength(ENIGMA_RESTARTS);
      for (let i = 1; i < restarts.length; i++) {
        expect(restarts[i]?.bestScore ?? 0).toBeGreaterThanOrEqual(
          restarts[i - 1]?.bestScore ?? 0,
        );
      }

      expect(search.status).toBe("done");
      expect(search.candidates).toHaveLength(20);
      expect(search.candidates.map((candidate) => candidate.rank)).toEqual(
        Array.from({ length: 20 }, (_, i) => i + 1),
      );
      expect(
        search.best.pairs.split(" ").filter(Boolean).length,
      ).toBeLessThanOrEqual(4);
      expect(search.plaintext).toHaveLength(enigmaLetters(CIPHER_120).length);
      expect(search.best.rings).toBe("AAA");
    },
  );
});
