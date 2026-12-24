import { describe, expect, it } from "vitest";
import { atbash, encryptAffine } from "../../app/engine/affine";

// Atbash is the affine cipher with a = 25 and b = 25 (MONO-02, UI-SPEC choice C35). These tests check
// the mirror against published worked examples, against its own inverse, and against encryptAffine.

const LETTERS = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

describe("atbash", () => {
  it("maps A to Z, Z to A and M to N", () => {
    expect(atbash("A")).toBe("Z");
    expect(atbash("Z")).toBe("A");
    expect(atbash("M")).toBe("N");
  });

  it("matches the published worked examples", () => {
    // Wikipedia's Atbash examples: ATBASH becomes ZGYZHS, and Hello becomes Svool.
    expect(atbash("ATBASH")).toBe("ZGYZHS");
    expect(atbash("Hello")).toBe("Svool");
    expect(atbash("Hello, World!")).toBe("Svool, Dliow!");
  });

  it("is its own inverse for a mixed-case passage with punctuation", () => {
    const passage =
      "It is a truth universally acknowledged, that a single man (in want of a wife).";
    expect(atbash(atbash(passage))).toBe(passage);
    expect(atbash(passage)).not.toBe(passage);
  });

  it("reflects each letter about the middle of the alphabet, in both cases", () => {
    LETTERS.forEach((upper, index) => {
      const mirror = LETTERS[25 - index] ?? "";
      expect(atbash(upper)).toBe(mirror);
      expect(atbash(upper.toLowerCase())).toBe(mirror.toLowerCase());
    });
  });

  it("equals encryptAffine with a = 25 and b = 25 for all 26 letters, in both cases", () => {
    for (const upper of LETTERS) {
      expect(atbash(upper)).toBe(encryptAffine(upper, 25, 25));
      const lower = upper.toLowerCase();
      expect(atbash(lower)).toBe(encryptAffine(lower, 25, 25));
    }
  });

  it("gives the same result as encryptAffine for a whole passage", () => {
    const passage = "Pride and Prejudice, chapter 1: it is a truth.";
    expect(atbash(passage)).toBe(encryptAffine(passage, 25, 25));
  });

  it("passes other characters through unchanged", () => {
    expect(atbash("1 + 2 = 3?")).toBe("1 + 2 = 3?");
    expect(atbash("caf\u00e9")).toBe("xzu\u00e9");
  });

  it("returns an empty string for empty input", () => {
    expect(atbash("")).toBe("");
  });
});
