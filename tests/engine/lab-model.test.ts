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
