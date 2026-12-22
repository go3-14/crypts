import { describe, expect, it } from "vitest";
import {
  ENGLISH_FREQUENCY_PERCENT,
  ENGLISH_IOC,
  RANDOM_IOC,
} from "../../app/analysis/english";
import {
  letterCounts,
  letterPercentages,
  mostCommon,
} from "../../app/analysis/frequency";
import { indexOfCoincidence } from "../../app/analysis/ioc";

describe("letterCounts", () => {
  it("counts each letter and sums to the string length", () => {
    const counts = letterCounts("ABBC");
    expect(counts).toHaveLength(26);
    expect(counts[0]).toBe(1);
    expect(counts[1]).toBe(2);
    expect(counts[2]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(4);
  });

  it("gives 26 zeros for an empty string", () => {
    const counts = letterCounts("");
    expect(counts).toHaveLength(26);
    expect(counts.every((c) => c === 0)).toBe(true);
  });

  it("does not count accented letters", () => {
    const counts = letterCounts("CAFÉ");
    expect(counts.reduce((a, b) => a + b, 0)).toBe(3);
  });
});

describe("letterPercentages", () => {
  it("gives zeros when there are no letters", () => {
    expect(letterPercentages("").every((p) => p === 0)).toBe(true);
  });
});

describe("mostCommon", () => {
  it("returns null for no letters", () => {
    expect(mostCommon("")).toBeNull();
  });

  it("returns the most common letter with its percentage", () => {
    const result = mostCommon("ABBBA");
    expect(result?.letter).toBe("B");
    expect(result?.percent).toBeCloseTo(60, 12);
  });
});

describe("indexOfCoincidence", () => {
  it("is 1/3 for AABB", () => {
    expect(indexOfCoincidence("AABB")).toBeCloseTo(1 / 3, 12);
  });

  it("is 1 for AAAA", () => {
    expect(indexOfCoincidence("AAAA")).toBe(1);
  });

  it("is 0 for ABCD", () => {
    expect(indexOfCoincidence("ABCD")).toBe(0);
  });

  it("is null for fewer than two letters", () => {
    expect(indexOfCoincidence("A")).toBeNull();
    expect(indexOfCoincidence("")).toBeNull();
  });
});

describe("English reference values", () => {
  it("has the two index values from the leak section", () => {
    expect(ENGLISH_IOC).toBe(0.0667);
    expect(RANDOM_IOC).toBe(0.0385);
  });

  it("has 26 frequencies that sum to about 100", () => {
    expect(ENGLISH_FREQUENCY_PERCENT).toHaveLength(26);
    const sum = ENGLISH_FREQUENCY_PERCENT.reduce((a, b) => a + b, 0);
    expect(sum).toBeGreaterThan(99.5);
    expect(sum).toBeLessThan(100.5);
  });
});
