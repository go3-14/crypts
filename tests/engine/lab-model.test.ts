// The text lab view model. Expected values are worked out by hand or from the defining formulas.
import { describe, expect, it } from "vitest";
import { ANALYSIS_CHAR_LIMIT } from "../../app/engine/limits";
import { labModel } from "../../app/lab/model";

const PASSAGE =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife.";

describe("labModel letter counts and digrams", () => {
  it("counts 26 letters whose sum equals the A to Z letters in the passage", () => {
    const model = labModel(PASSAGE);
    const lettersOnly = PASSAGE.replace(/[^A-Za-z]/g, "").length;
    expect(model.counts).toHaveLength(26);
    expect(model.counts.reduce((sum, c) => sum + c, 0)).toBe(lettersOnly);
    expect(model.letters).toHaveLength(lettersOnly);
  });

  it("ignores accented letters and digits, and gives the same model for either case", () => {
    const plain = labModel("cafe 42");
    const upper = labModel("CAFE 42");
    const accented = labModel("café 42");
    expect(upper).toEqual(plain);
    expect(accented.letters).toBe("CAF");
    expect(accented.counts[0]).toBe(1);
    expect(accented.counts[2]).toBe(1);
    expect(accented.counts[5]).toBe(1);
  });

  it("builds a digram matrix whose total is the adjacent letter pairs after removing non-letters", () => {
    // Letters: T H E C A T, so five adjacent pairs once spaces and punctuation are removed.
    const model = labModel("THE, CAT!");
    const total = model.digrams.reduce(
      (sum, row) => sum + row.reduce((rowSum, c) => rowSum + c, 0),
      0,
    );
    expect(model.letters).toBe("THECAT");
    expect(total).toBe(model.letters.length - 1);
    expect(total).toBe(5);
    expect(model.digramPairs).toBe(5);
    expect(model.digrams[19]?.[7]).toBe(1); // T then H
    expect(model.digrams[7]?.[4]).toBe(1); // H then E
    expect(model.digrams[4]?.[2]).toBe(1); // E then C
  });

  it("gives each letter percentage as its count over the letter total", () => {
    const model = labModel("AAAABBC");
    expect(model.percentages).not.toBeNull();
    const percent = model.percentages?.[0] ?? -1;
    expect(percent).toBeCloseTo((100 * 4) / 7, 10);
    expect(model.percentages?.[1]).toBeCloseTo((100 * 2) / 7, 10);
  });

  it("returns the empty-copy flag and no percentages for text with no letters", () => {
    const model = labModel("  1234 , !? é ");
    expect(model.letters).toBe("");
    expect(model.percentages).toBeNull();
    expect(model.counts.every((c) => c === 0)).toBe(true);
    expect(model.emptyCopy.letters).toBe(true);
    expect(model.emptyCopy.digrams).toBe(true);
    expect(model.emptyCopy.trigrams).toBe(true);
    expect(model.topDigrams).toEqual([]);
    expect(model.topTrigrams).toEqual([]);
  });
});

describe("labModel index of coincidence, entropy and autocorrelation", () => {
  const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

  it("gives an unbiased index of coincidence of zero for 26 letters each used once", () => {
    expect(labModel(ALPHABET).indexOfCoincidence).toBe(0);
  });

  it("gives the unbiased index of coincidence for 26 letters each used twice", () => {
    // Pairs of equal letters: 26 letters with count 2 give 26 times 2 times 1 = 52.
    // Ordered pairs of letters in the text: 52 times 51 = 2652, so the index is 52 over 2652.
    const model = labModel(ALPHABET + ALPHABET);
    expect(model.indexOfCoincidence).toBeCloseTo(52 / 2652, 12);
  });

  it("gives the entropy of 26 equal letter counts as log2 of 26 to six decimals", () => {
    const model = labModel(ALPHABET + ALPHABET);
    expect(model.entropyBits).not.toBeNull();
    expect(model.entropyBits ?? NaN).toBeCloseTo(Math.log2(26), 6);
  });

  it("returns 20 autocorrelation values, and no value for a lag with no pairs", () => {
    const model = labModel("AB");
    expect(model.autocorrelation).toHaveLength(20);
    expect(model.autocorrelation[0]).toBe(0); // lag 1: A and B differ
    expect(model.autocorrelation[4]).toBeNull(); // lag 5: no pairs in a two letter text
  });

  it("measures autocorrelation at distance k as matches over the n minus k positions", () => {
    // ABABAB at lag 2 has 4 pairs, all matching. At lag 1 it has 5 pairs, none matching.
    const model = labModel("ABABAB");
    expect(model.autocorrelation[1]).toBe(1);
    expect(model.autocorrelation[0]).toBe(0);
  });
});

describe("labModel key lengths and repeats", () => {
  it("covers key lengths 1 to 20 and gives null where a length has too few letters", () => {
    // Ten letters: length 5 has two letters per column, length 6 needs twelve letters.
    const model = labModel("ABCDEFGHIJ");
    expect(model.keyLength.scores).toHaveLength(20);
    expect(model.keyLength.scores.map((s) => s.length)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
    expect(model.keyLength.scores[4]?.meanIoc).not.toBeNull();
    expect(model.keyLength.scores[5]?.meanIoc).toBeNull();
    expect(model.keyLength.flags).toHaveLength(20);
  });

  it("finds a repeated trigram at distance 9 with factors 3 and 9", () => {
    // XYZ starts at positions 0 and 9. No other trigram repeats.
    const model = labModel("XYZABCDEFXYZ");
    expect(model.repeats).toHaveLength(1);
    const [repeat] = model.repeats;
    expect(repeat?.sequence).toBe("XYZ");
    expect(repeat?.positions).toEqual([0, 9]);
    expect(repeat?.distances).toEqual([9]);
    expect(repeat?.factors).toEqual([3, 9]);
  });
});
