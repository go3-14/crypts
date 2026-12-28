// The identification analysis (plan 04-45): only letters are measured, the 4,000 character cap applies, the
// ranking waits for 200 letters, and the key-length peak carries its period.
import { describe, expect, test } from "vitest";
import { ANALYSIS_CHAR_LIMIT } from "../../app/engine/limits";
import { analyseText } from "../../app/lab/identify/analyse";
import { keyLengthPeak } from "../../app/lab/identify/statistics";

// A deterministic letter stream (no Math.random): a linear congruential generator over 26 letters.
function stream(count: number, seed: number): string {
  let state = seed;
  let out = "";
  for (let i = 0; i < count; i++) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out += String.fromCharCode(65 + ((state >> 16) % 26));
  }
  return out;
}

// Columns of a key of length 5: each column is mostly one letter, so the period-5 index is high.
function periodicText(count: number): string {
  const noise = stream(count, 7);
  let out = "";
  for (let i = 0; i < count; i++) {
    const column = i % 5;
    out += (i * 7) % 11 < 8 ? String.fromCharCode(65 + column * 3) : noise[i];
  }
  return out;
}

describe("analyseText", () => {
  test("measures only the letters of the text", () => {
    const text = "Hello, world! 123 — the ABC, abc.";
    const result = analyseText(text);
    expect(result.letterCount).toBe("HelloworldtheABCabc".length);
    expect(result.overLimit).toBe(false);
  });

  test("a text over the cap measures its first 4,000 characters", () => {
    const text = stream(ANALYSIS_CHAR_LIMIT + 500, 3);
    const result = analyseText(text);
    expect(result.overLimit).toBe(true);
    expect(result.letterCount).toBe(ANALYSIS_CHAR_LIMIT);
  });

  test("under 200 letters the ranking is too short, with the measurements still given", () => {
    const result = analyseText(stream(150, 11));
    expect(result.ranking.status).toBe("too-short");
    expect(result.measurements.ioc).not.toBeNull();
    expect(result.measurements.blk3).not.toBeNull();
  });

  test("under 50 letters every statistic but the index of coincidence is null", () => {
    const result = analyseText(stream(40, 11));
    expect(result.measurements.ioc).not.toBeNull();
    expect(result.measurements.blk3).toBeNull();
  });

  test("from 200 letters the ranking names nine families and the length used", () => {
    const result = analyseText(stream(300, 5));
    expect(result.ranking.status).toBe("ranked");
    if (result.ranking.status === "ranked") {
      expect(result.ranking.lengthUsed).toBe(200);
      expect(result.ranking.candidates).toHaveLength(9);
    }
  });

  test("the key-length peak reports the period of the highest column mean", () => {
    const result = analyseText(periodicText(800));
    expect(result.peak?.period).toBe(5);
    expect(result.peak?.value).toBeCloseTo(result.measurements.peak ?? NaN, 12);
  });

  test("keyLengthPeak is null for a text with no column of two letters", () => {
    expect(keyLengthPeak([])).toBeNull();
  });
});
