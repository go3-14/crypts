import { describe, expect, it } from "vitest";
import { repeatedSequences } from "../../app/analysis/kasiski";
import {
  bestShift,
  chiSquared,
  columnsOf,
  keyToString,
  reduceKey,
} from "../../app/analysis/columns";
import {
  CANDIDATE_LENGTHS,
  SUGGESTED_TOLERANCE,
  flagFor,
  keepTopLengths,
  meanIocByLength,
  suggestedLength,
  topLength,
  type LengthScore,
} from "../../app/analysis/candidates";

function shiftLetters(text: string, s: number): string {
  let out = "";
  for (const ch of text) {
    out += String.fromCharCode(65 + ((ch.charCodeAt(0) - 65 + s) % 26));
  }
  return out;
}

describe("repeatedSequences", () => {
  it("reports CIPHER at positions 0 and 6 with distance 6 and factors 2, 3 and 6", () => {
    const repeats = repeatedSequences("CIPHERCIPHER");
    expect(repeats).toHaveLength(1);
    const [first] = repeats;
    expect(first?.sequence).toBe("CIPHER");
    expect(first?.length).toBe(6);
    expect(first?.positions).toEqual([0, 6]);
    expect(first?.distances).toEqual([6]);
    expect(first?.factors).toEqual([2, 3, 6]);
  });

  it("returns an empty list when no three letters repeat", () => {
    expect(repeatedSequences("ABCDEFG")).toEqual([]);
  });

  it("returns an empty list for empty input", () => {
    expect(repeatedSequences("")).toEqual([]);
  });

  it("does not report HER separately from the longer CIPHER", () => {
    const sequences = repeatedSequences("CIPHERCIPHER").map((r) => r.sequence);
    expect(sequences).not.toContain("HER");
    expect(sequences).not.toContain("CIP");
  });

  it("keeps at most maxRows rows", () => {
    const repeats = repeatedSequences("ABCXABCYABCZABCW", {
      minLength: 3,
      maxRows: 1,
    });
    expect(repeats.length).toBeLessThanOrEqual(1);
  });
});

describe("columnsOf", () => {
  it("puts letter i in column i mod m", () => {
    expect(columnsOf("ABCDEF", 2)).toEqual(["ACE", "BDF"]);
  });
});

describe("reduceKey", () => {
  it("reduces repeating keys to their shortest period", () => {
    expect(reduceKey([1, 2, 1, 2])).toEqual([1, 2]);
    expect(reduceKey([3, 3, 3])).toEqual([3]);
    expect(reduceKey([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("maps shifts to letters", () => {
    expect(keyToString([11, 4])).toBe("LE");
  });
});

describe("chiSquared and bestShift", () => {
  it("is 0 for an empty string", () => {
    expect(chiSquared("")).toBe(0);
  });

  it("recovers a shift of 4 from a repeated English sentence", () => {
    const sentence = "THEQUICKBROWNFOXJUMPSOVERTHELAZYDOG";
    const plain = sentence.repeat(3);
    const column = shiftLetters(plain, 4);
    expect(bestShift(column).shift).toBe(4);
  });
});

describe("candidate length scores", () => {
  it("gives IoC 1 at length 1 for AAAA and a null mean where fewer than two letters per column", () => {
    const scores = meanIocByLength("AAAA");
    expect(scores[0]?.meanIoc).toBe(1);
    expect(scores[2]?.meanIoc).toBeNull();
  });

  it("returns the smaller length on a tie for the top length", () => {
    const scores: LengthScore[] = [
      { length: 1, meanIoc: 0.04 },
      { length: 2, meanIoc: 0.07 },
      { length: 3, meanIoc: 0.07 },
    ];
    expect(topLength(scores)).toBe(2);
  });

  it("returns null for the top length when every mean is null", () => {
    expect(topLength([{ length: 1, meanIoc: null }])).toBeNull();
  });

  it("suggests the shortest length within the tolerance of the top", () => {
    expect(SUGGESTED_TOLERANCE).toBe(0.01);
    const scores: LengthScore[] = [
      { length: 1, meanIoc: 0.045 },
      { length: 2, meanIoc: 0.05 },
      { length: 3, meanIoc: 0.066 },
      { length: 4, meanIoc: 0.04 },
    ];
    expect(suggestedLength(scores)).toBe(3);
  });

  it("keeps the five highest lengths by mean", () => {
    const scores: LengthScore[] = [1, 2, 3, 4, 5, 6, 7].map((length) => ({
      length,
      meanIoc: length / 100,
    }));
    const kept = keepTopLengths(scores);
    expect(kept).toHaveLength(CANDIDATE_LENGTHS);
    expect(kept).toEqual([7, 6, 5, 4, 3]);
  });

  it("flags the top length and its multiples, and null means as not enough letters", () => {
    const scores: LengthScore[] = [
      { length: 1, meanIoc: 0.04 },
      { length: 2, meanIoc: 0.05 },
      { length: 3, meanIoc: 0.07 },
      { length: 4, meanIoc: 0.05 },
      { length: 6, meanIoc: null },
    ];
    expect(flagFor(3, scores)).toBe("top");
    expect(flagFor(6, scores)).toBe("not-enough-letters");
    const withMultiple: LengthScore[] = [
      { length: 3, meanIoc: 0.07 },
      { length: 6, meanIoc: 0.05 },
    ];
    expect(flagFor(6, withMultiple)).toBe("multiple");
    expect(flagFor(4, scores)).toBe("none");
  });
});
