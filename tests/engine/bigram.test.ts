import { describe, expect, it } from "vitest";
import bigramData from "../../app/analysis/data/english-bigrams.json";
import {
  BIGRAM_COUNTS,
  bigramScore,
  logProbability,
  toValues,
} from "../../app/analysis/bigram";

const T = 19;
const H = 7;

function shiftLetters(text: string, s: number): string {
  let out = "";
  for (const ch of text) {
    out += String.fromCharCode(65 + ((ch.charCodeAt(0) - 65 + s) % 26));
  }
  return out;
}

describe("bigram counts", () => {
  it("is a 26 by 26 matrix of integers", () => {
    expect(BIGRAM_COUNTS).toHaveLength(26);
    for (const row of BIGRAM_COUNTS) {
      expect(row).toHaveLength(26);
      for (const c of row) {
        expect(Number.isInteger(c)).toBe(true);
      }
    }
  });

  it("comes from the 955169 letters of the recorded source", () => {
    expect(bigramData.letters).toBe(955169);
    expect(bigramData.source.publisher).toBe("Project Gutenberg, eBook 2701");
    expect(bigramData.source.url).toBe("https://www.gutenberg.org/ebooks/2701");
  });

  it("has one pair fewer than letters, as one continuous stream", () => {
    let sum = 0;
    for (const row of BIGRAM_COUNTS) {
      for (const c of row) {
        sum += c;
      }
    }
    expect(sum).toBe(bigramData.letters - 1);
  });
});

describe("logProbability", () => {
  it("is finite and negative for every pair", () => {
    for (let a = 0; a < 26; a++) {
      for (let b = 0; b < 26; b++) {
        const value = logProbability(a, b);
        expect(Number.isFinite(value)).toBe(true);
        expect(value).toBeLessThan(0);
      }
    }
  });

  it("matches the conditional add-one formula for TH", () => {
    const row = BIGRAM_COUNTS[T] ?? [];
    const rowTotal = row.reduce((sum, c) => sum + c, 0);
    const expected = Math.log(((row[H] ?? 0) + 1) / (rowTotal + 26));
    expect(logProbability(T, H)).toBeCloseTo(expected, 12);
  });
});

describe("bigramScore", () => {
  it("has no score for fewer than two values", () => {
    expect(bigramScore([])).toBeNull();
    expect(bigramScore([T])).toBeNull();
  });

  it("equals the log probability of the single pair TH", () => {
    expect(bigramScore(toValues("TH"))).toBe(logProbability(T, H));
  });

  it("scores English higher than the same letters shifted by 7", () => {
    const english =
      "THE QUICK BROWN FOX JUMPS OVER THE LAZY DOG AND THEN RUNS HOME TO REST";
    const letters = english.replace(/[^A-Z]/g, "");
    const plain = bigramScore(toValues(letters));
    const shifted = bigramScore(toValues(shiftLetters(letters, 7)));
    expect(plain).not.toBeNull();
    expect(shifted).not.toBeNull();
    expect(plain ?? 0).toBeGreaterThan(shifted ?? 0);
  });
});

describe("toValues", () => {
  it("maps A to Z to 0 to 25 and skips other characters", () => {
    expect(toValues("aZ 1A!")).toEqual([25, 0]);
    expect(toValues("ABC")).toEqual([0, 1, 2]);
  });
});
