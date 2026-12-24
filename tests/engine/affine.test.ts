import { describe, expect, it } from "vitest";
import {
  AffineKeyError,
  decryptAffine,
  encryptAffine,
  isValidMultiplier,
  validMultipliers,
} from "../../app/engine/affine";

describe("affine multipliers", () => {
  it("lists exactly the twelve multipliers with no common factor with 26", () => {
    expect(validMultipliers()).toEqual([
      1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25,
    ]);
  });

  it("has 312 keys in total, 12 multipliers times 26 shifts", () => {
    expect(validMultipliers().length * 26).toBe(312);
  });

  it("marks only those values as valid, and refuses the rest", () => {
    for (const a of validMultipliers()) {
      expect(isValidMultiplier(a)).toBe(true);
    }
    for (const bad of [0, 2, 4, 13, 26, -1, 1.5, Number.NaN]) {
      expect(isValidMultiplier(bad)).toBe(false);
    }
  });
});

describe("affine encrypt and decrypt", () => {
  it("maps A to I with a = 5 and b = 8", () => {
    expect(encryptAffine("A", 5, 8)).toBe("I");
  });

  it("refuses a = 2 with an AffineKeyError, and never adjusts it", () => {
    expect(() => encryptAffine("HELLO", 2, 8)).toThrow(AffineKeyError);
    try {
      encryptAffine("HELLO", 2, 8);
      expect.unreachable("a = 2 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AffineKeyError);
      expect((error as AffineKeyError).reason).toBe("shares-factor");
    }
  });

  it("refuses a = 13 in decrypt, since 13 shares the factor 13 with 26", () => {
    expect(() => decryptAffine("A", 13, 0)).toThrow(AffineKeyError);
    try {
      decryptAffine("A", 13, 0);
      expect.unreachable("a = 13 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AffineKeyError);
    }
  });

  it("round-trips a mixed-case passage with punctuation", () => {
    const text = "Hello, World! It's a Test: 123 (ok?)";
    expect(decryptAffine(encryptAffine(text, 5, 8), 5, 8)).toBe(text);
  });

  it("refuses a non-integer b such as 1.5 and never rounds it", () => {
    expect(() => encryptAffine("A", 5, 1.5)).toThrow(AffineKeyError);
    expect(() => decryptAffine("A", 5, 1.5)).toThrow(AffineKeyError);
    try {
      encryptAffine("A", 5, 1.5);
      expect.unreachable("b = 1.5 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AffineKeyError);
      expect((error as AffineKeyError).reason).toBe("not-whole");
    }
  });

  it("encrypts the empty string to the empty string", () => {
    expect(encryptAffine("", 5, 8)).toBe("");
    expect(decryptAffine("", 5, 8)).toBe("");
  });

  it("keeps the case of each letter and passes other characters through", () => {
    expect(encryptAffine("Hi, 9!", 1, 3)).toBe("Kl, 9!");
    expect(decryptAffine("Kl, 9!", 1, 3)).toBe("Hi, 9!");
  });

  it("round-trips the whole alphabet for every valid key", () => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const a of validMultipliers()) {
      for (let b = 0; b <= 25; b++) {
        expect(decryptAffine(encryptAffine(alphabet, a, b), a, b)).toBe(
          alphabet,
        );
      }
    }
  });
});
