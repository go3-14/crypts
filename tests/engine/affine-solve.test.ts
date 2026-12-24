import { describe, expect, it } from "vitest";
import {
  encryptAffine,
  listAffineKeys,
  solveFromPairs,
  validMultipliers,
} from "../../app/engine/affine";

describe("listAffineKeys", () => {
  it("lists exactly 312 keys with no duplicates, each a valid multiplier and a shift from 0 to 25", () => {
    const keys = listAffineKeys();
    expect(keys).toHaveLength(312);
    const seen = new Set(keys.map((key) => `${key.a},${key.b}`));
    expect(seen.size).toBe(312);
    const multipliers = new Set(validMultipliers());
    for (const key of keys) {
      expect(multipliers.has(key.a)).toBe(true);
      expect(Number.isInteger(key.b)).toBe(true);
      expect(key.b).toBeGreaterThanOrEqual(0);
      expect(key.b).toBeLessThanOrEqual(25);
    }
  });
});

describe("solveFromPairs, the tracer", () => {
  // With a = 5 and b = 8, A maps to I (0 becomes 8) and B maps to N (1 becomes 13).
  it("returns exactly the key a = 5, b = 8 for the pairs A to I and B to N", () => {
    expect(encryptAffine("A", 5, 8)).toBe("I");
    expect(encryptAffine("B", 5, 8)).toBe("N");
    const result = solveFromPairs("A", "I", "B", "N");
    expect(result.keys).toEqual([{ a: 5, b: 8 }]);
  });

  it("reports the outcome one for that example", () => {
    expect(solveFromPairs("A", "I", "B", "N").outcome).toBe("one");
  });
});

describe("encryption as a check of the solver", () => {
  it("the solved key really maps both plaintext letters to their cipher letters", () => {
    const [key] = solveFromPairs("A", "I", "B", "N").keys;
    expect(key).toBeDefined();
    if (key === undefined) return;
    expect(encryptAffine("A", key.a, key.b)).toBe("I");
    expect(encryptAffine("B", key.a, key.b)).toBe("N");
  });
});
