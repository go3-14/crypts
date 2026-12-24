// The quadgram table loader (plan 03-24). The loader takes the committed binary and its meta record as
// values, so it runs in Node without a fetch. The search job and the registry are in search-job.test.ts.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import {
  QUADGRAM_TABLE_SIZE,
  letterValues,
} from "../../app/analysis/ngram";
import {
  loadQuadgrams,
  QuadgramLoadError,
} from "../../app/algorithms/substitution/quadgrams";
import type { ScoreFn } from "../../app/engine/substitution-search";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

// A plain English passage from the Pride and Prejudice fixture, read only for tests.
const ENGLISH =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters.";

function committedBinary(): Uint8Array {
  return new Uint8Array(readFileSync(BINARY_PATH));
}

// A deterministic shuffle of the letters of a text, so the same input always gives the same scrambled text.
function shuffled(text: string): string {
  const letters = letterValues(text).map((v) => String.fromCharCode(65 + v));
  let state = 12345;
  for (let i = letters.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    const j = state % (i + 1);
    const held = letters[i] ?? "";
    letters[i] = letters[j] ?? "";
    letters[j] = held;
  }
  return letters.join("");
}

function indices(text: string): Uint8Array {
  return Uint8Array.from(letterValues(text));
}

describe("the quadgram table loader", () => {
  it("returns a score function for the committed binary and its meta record", () => {
    const score = loadQuadgrams(committedBinary(), meta);
    expect(typeof score).toBe("function");
    expect(Number.isFinite(score(indices(ENGLISH)))).toBe(true);
  });

  it("scores English above the same letters shuffled", () => {
    const score = loadQuadgrams(committedBinary(), meta);
    const english = score(indices(ENGLISH));
    const scrambled = score(indices(shuffled(ENGLISH)));
    expect(english).toBeGreaterThan(scrambled);
  });

  it("refuses a binary of the wrong length with a load error, and returns no score function", () => {
    expect(QUADGRAM_TABLE_SIZE).toBe(456976);
    const tenBytes = new Uint8Array(10);
    let caught: unknown = null;
    let result: ScoreFn | null = null;
    try {
      result = loadQuadgrams(tenBytes, meta);
    } catch (error) {
      caught = error;
    }
    expect(result).toBeNull();
    expect(caught).toBeInstanceOf(QuadgramLoadError);
    expect((caught as QuadgramLoadError).code).toBe("wrong-length");
  });

  it("refuses a meta record without lo or hi with a load error", () => {
    const withoutHi = { quantisation: { lo: -7.98 } };
    const withoutRange = { quantisation: { lo: -2, hi: -7 } };
    for (const record of [withoutHi, withoutRange, {}, null]) {
      let caught: unknown = null;
      try {
        loadQuadgrams(committedBinary(), record);
      } catch (error) {
        caught = error;
      }
      expect(caught).toBeInstanceOf(QuadgramLoadError);
      expect((caught as QuadgramLoadError).code).toBe("meta-invalid");
    }
  });
});
