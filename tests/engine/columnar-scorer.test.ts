// The columnar search scorer: quadgrams (the default, unchanged) or letter pairs (no table). The letter pair scorer is
// the one shared with the Playfair search. Any other scorer value is refused before the search runs.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { logProbability } from "../../app/analysis/bigram";
import { digramScore } from "../../app/analysis/digramScore";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  ColumnarSearchError,
  columnarAnagramJob,
  columnarWidthSearch,
  scorerOf,
} from "../../app/algorithms/columnar-transposition/attacks/anagramSearch";
import { columnarEncrypt } from "../../app/engine/columnar";
import { lettersOf } from "../../app/engine/vigenere";
import type { AttackProgress } from "../../app/attacks/types";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);
const PASSAGE =
  "Elizabeth could not help thinking that Mr Darcy had been very much pleased with the evening and that the family at Longbourn were very fond of company and very willing to talk of their neighbours and their affairs.";
const SEED = 2026;

function binary(): Uint8Array {
  return new Uint8Array(readFileSync(BINARY_PATH));
}

function drain(run: Generator<AttackProgress, unknown, void>): unknown {
  for (;;) {
    const next = run.next();
    if (next.done === true) return next.value;
  }
}

function codesOf(text: string): Uint8Array {
  const letters = lettersOf(text);
  return Uint8Array.from(letters, (ch) => ch.charCodeAt(0) - 65);
}

describe("the letter pair scorer", () => {
  it("scores one adjacent pair as its English log probability", () => {
    // T then H: the score of a single pair is the table entry for that pair.
    const pair = Uint8Array.from([19, 7]);
    expect(digramScore(pair)).toBe(logProbability(19, 7));
  });

  it("is the sum over the adjacent pairs of the text", () => {
    const text = codesOf("THEQUICKBROWNFOX");
    let expected = 0;
    for (let i = 1; i < text.length; i++) {
      expected += logProbability(text[i - 1] ?? 0, text[i] ?? 0);
    }
    expect(digramScore(text)).toBeCloseTo(expected, 10);
  });
});

describe("the columnar scorer option", () => {
  const CIPHER = columnarEncrypt(PASSAGE, "ZEBRAS");

  it("reads an absent scorer as quadgrams and an explicit digram as letter pairs", () => {
    expect(scorerOf(undefined)).toBe("quadgram");
    expect(scorerOf("quadgram")).toBe("quadgram");
    expect(scorerOf("digram")).toBe("digram");
  });

  it("refuses any other scorer before any search runs", () => {
    expect(() => scorerOf("bigram")).toThrow(ColumnarSearchError);
    try {
      scorerOf("bigram");
    } catch (error) {
      expect((error as ColumnarSearchError).code).toBe("scorer");
    }
    const run = columnarAnagramJob({
      ciphertext: CIPHER,
      seed: SEED,
      scorer: "bigram",
      binary: binary(),
      meta,
    });
    expect(() => run.next()).toThrow(ColumnarSearchError);
  });

  it("runs the letter pair search with no table and names its scorer", () => {
    const result = drain(
      columnarAnagramJob({
        ciphertext: CIPHER,
        seed: SEED,
        scorer: "digram",
        width: 6,
      }),
    ) as { scorer: string; top: { width: number; score: number } };
    expect(result.scorer).toBe("digram");
    expect(result.top.width).toBe(6);
    // The known-width result is the same reading the shared letter pair scorer ranks highest.
    const direct = columnarWidthSearch(CIPHER, SEED, digramScore).find(
      (entry) => entry.width === 6,
    );
    expect(result.top.score).toBe(direct?.score);
  });

  it("ranks every width by letter pairs when no width is given", () => {
    const result = drain(
      columnarAnagramJob({ ciphertext: CIPHER, seed: SEED, scorer: "digram" }),
    ) as {
      scorer: string;
      mode: string;
      top: { width: number; score: number };
    };
    expect(result.scorer).toBe("digram");
    expect(result.mode).toBe("width-loop");
    const direct = columnarWidthSearch(CIPHER, SEED, digramScore)[0];
    expect(result.top.width).toBe(direct?.width);
    expect(result.top.score).toBe(direct?.score);
  });

  it("keeps the quadgram default: no scorer means the quadgram table ranks the widths", () => {
    const quadgram = loadQuadgrams(binary(), meta);
    const direct = columnarWidthSearch(CIPHER, SEED, quadgram)[0];
    const absent = drain(
      columnarAnagramJob({
        ciphertext: CIPHER,
        seed: SEED,
        binary: binary(),
        meta,
      }),
    ) as { scorer: string; top: { width: number; score: number } };
    const explicit = drain(
      columnarAnagramJob({
        ciphertext: CIPHER,
        seed: SEED,
        scorer: "quadgram",
        binary: binary(),
        meta,
      }),
    ) as { scorer: string; top: { width: number; score: number } };
    expect(absent.scorer).toBe("quadgram");
    expect(explicit.scorer).toBe("quadgram");
    expect(absent.top.width).toBe(direct?.width);
    expect(absent.top.score).toBe(direct?.score);
    expect(explicit.top).toEqual(absent.top);
  });

  it("refuses a quadgram search that has no table", () => {
    const run = columnarAnagramJob({
      ciphertext: CIPHER,
      seed: SEED,
      width: 6,
    });
    let thrown: unknown = null;
    try {
      run.next();
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(ColumnarSearchError);
    expect((thrown as ColumnarSearchError).code).toBe("table");
  });
});
