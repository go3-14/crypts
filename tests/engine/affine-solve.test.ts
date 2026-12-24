import { describe, expect, it } from "vitest";
import {
  AffineKeyError,
  encryptAffine,
  isValidMultiplier,
  listAffineKeys,
  mappingLines,
  solveFromPairs,
  validMultipliers,
} from "../../app/engine/affine";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Every (a, b) with a from 0 to 25 and b from 0 to 25, so the brute force also covers the refused
// values of a. The table holds the cipher index of each plaintext index, read from the mapping
// picture. Entry ((a * 26 + b) * 26 + p) is the cipher index of plaintext index p under (a, b).
const CIPHER_TABLE = new Uint8Array(26 * 26 * 26);
for (let a = 0; a < 26; a++) {
  for (let b = 0; b < 26; b++) {
    const { pairs } = mappingLines(a, b);
    for (let p = 0; p < 26; p++) {
      const pair = pairs[p];
      if (pair === undefined) throw new Error("mappingLines lost a letter");
      CIPHER_TABLE[(a * 26 + b) * 26 + p] = pair.cipherIndex;
    }
  }
}

function keyCode(a: number, b: number): number {
  return a * 26 + b;
}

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

  it("the solved key really maps both plaintext letters to their cipher letters", () => {
    const [key] = solveFromPairs("A", "I", "B", "N").keys;
    expect(key).toBeDefined();
    if (key === undefined) return;
    expect(encryptAffine("A", key.a, key.b)).toBe("I");
    expect(encryptAffine("B", key.a, key.b)).toBe("N");
  });
});

describe("listAffineKeys", () => {
  it("lists exactly 312 keys with no duplicates, each a valid multiplier and a shift from 0 to 25", () => {
    const keys = listAffineKeys();
    expect(keys).toHaveLength(312);
    const seen = new Set(keys.map((key) => keyCode(key.a, key.b)));
    expect(seen.size).toBe(312);
    const multipliers = new Set(validMultipliers());
    for (const key of keys) {
      expect(multipliers.has(key.a)).toBe(true);
      expect(key.b).toBeGreaterThanOrEqual(0);
      expect(key.b).toBeLessThanOrEqual(25);
    }
  });

  it("agrees with the cipher table for every letter of every key, so the brute force truth is sound", () => {
    for (const key of listAffineKeys()) {
      for (let p = 0; p < 26; p++) {
        const plain = LETTERS[p] ?? "";
        const cipher = encryptAffine(plain, key.a, key.b);
        const tableCipher =
          LETTERS[CIPHER_TABLE[keyCode(key.a, key.b) * 26 + p] ?? -1];
        expect(cipher).toBe(tableCipher);
      }
    }
  });
});

describe("solveFromPairs outcome rules", () => {
  it("the same plaintext letter with different cipher letters gives zero keys and a conflict", () => {
    const result = solveFromPairs("A", "C", "A", "D");
    expect(result.outcome).toBe("zero");
    expect(result.keys).toEqual([]);
    expect(result.conflict).toBe(true);
  });

  it("the same plaintext letter with the same cipher letter gives twelve keys, each fitting the pair", () => {
    const result = solveFromPairs("A", "I", "A", "I");
    expect(result.outcome).toBe("several");
    expect(result.keys).toHaveLength(12);
    expect(result.conflict).toBe(false);
    for (const key of result.keys) {
      expect(encryptAffine("A", key.a, key.b)).toBe("I");
    }
  });

  it("plaintext letters thirteen apart with cipher letters thirteen apart give twelve keys", () => {
    // A and N are thirteen apart, and so are A and N as cipher letters. Every odd a works with b = 0.
    const result = solveFromPairs("A", "A", "N", "N");
    expect(result.outcome).toBe("several");
    expect(result.keys).toHaveLength(12);
    expect(result.keys.map((key) => key.a)).toEqual(validMultipliers());
    expect(result.keys.every((key) => key.b === 0)).toBe(true);
  });

  it("a difference that shares a factor with 26 counts the refused a values and lists no key", () => {
    // A to A and C to A: the difference 2 gives a * 24 = 0 (mod 26). No valid a fits. The refused
    // a = 0 and a = 13 both fit, so they are counted. Each is refused, never a key (D-04).
    const result = solveFromPairs("A", "A", "C", "A");
    expect(result.outcome).toBe("zero");
    expect(result.keys).toEqual([]);
    expect(result.rejectedCount).toBe(2);
    expect(result.conflict).toBe(false);
  });

  it("letters are read in either case, so lower case gives the same result", () => {
    expect(solveFromPairs("a", "i", "b", "n")).toEqual(
      solveFromPairs("A", "I", "B", "N"),
    );
  });
});

describe("solveFromPairs refuses anything that is not a letter", () => {
  const cases: [string, string, string, string, string][] = [
    ["", "A", "B", "C", "p1"],
    ["A", "", "B", "C", "c1"],
    ["A", "B", "AB", "C", "p2"],
    ["A", "B", "C", "1", "c2"],
    ["A", "B", "C", "\u00e9", "c2"],
  ];
  for (const [p1, c1, p2, c2, field] of cases) {
    it(`throws AffineKeyError naming ${field} for input ${JSON.stringify([p1, c1, p2, c2])}`, () => {
      try {
        solveFromPairs(p1, c1, p2, c2);
        expect.unreachable("a non-letter must throw");
      } catch (error) {
        expect(error).toBeInstanceOf(AffineKeyError);
        const refused = error as AffineKeyError;
        expect(refused.field).toBe(field);
        expect(refused.reason).toBe("not-letter");
      }
    });
  }
});

describe("solveFromPairs against brute force over all 312 keys", () => {
  it("agrees with filtering every key for every pair of known letter pairs, all 26 to the power 4 combinations", () => {
    let checked = 0;
    const outcomes = { zero: 0, one: 0, several: 0 };
    const mismatches: string[] = [];
    for (let p1 = 0; p1 < 26; p1++) {
      for (let c1 = 0; c1 < 26; c1++) {
        for (let p2 = 0; p2 < 26; p2++) {
          for (let c2 = 0; c2 < 26; c2++) {
            // Brute force: test every (a, b), then keep the valid keys and count the refused a.
            const truthValid: number[] = [];
            let truthRejected = 0;
            for (let a = 0; a < 26; a++) {
              for (let b = 0; b < 26; b++) {
                const base = (a * 26 + b) * 26;
                if (
                  CIPHER_TABLE[base + p1] === c1 &&
                  CIPHER_TABLE[base + p2] === c2
                ) {
                  if (isValidMultiplier(a)) {
                    truthValid.push(keyCode(a, b));
                  } else {
                    truthRejected++;
                  }
                }
              }
            }
            const expectedOutcome =
              truthValid.length === 0
                ? "zero"
                : truthValid.length === 1
                  ? "one"
                  : "several";
            const expectedConflict = p1 === p2 && c1 !== c2;

            const result = solveFromPairs(
              LETTERS[p1] ?? "",
              LETTERS[c1] ?? "",
              LETTERS[p2] ?? "",
              LETTERS[c2] ?? "",
            );
            const got = result.keys.map((key) => keyCode(key.a, key.b));
            const sameKeys =
              got.length === truthValid.length &&
              got.every((code, i) => code === truthValid[i]);

            if (
              !sameKeys ||
              result.rejectedCount !== truthRejected ||
              result.outcome !== expectedOutcome ||
              result.conflict !== expectedConflict
            ) {
              if (mismatches.length < 10) {
                mismatches.push(
                  `${LETTERS[p1]}->${LETTERS[c1]}, ${LETTERS[p2]}->${LETTERS[c2]}: ` +
                    `expected ${expectedOutcome} with ${truthValid.length} keys and ${truthRejected} refused, ` +
                    `got ${result.outcome} with ${got.length} keys and ${result.rejectedCount} refused`,
                );
              }
            }
            outcomes[expectedOutcome]++;
            checked++;
          }
        }
      }
    }
    expect(mismatches).toEqual([]);
    expect(checked).toBe(26 ** 4);
    // The grid must reach all three outcomes, or the check would prove less than it claims.
    expect(outcomes.zero).toBeGreaterThan(0);
    expect(outcomes.one).toBeGreaterThan(0);
    expect(outcomes.several).toBeGreaterThan(0);
  }, 60_000);
});

// The solve panel and the attack map state these rules to the learner, so they are checked over every pair.
describe("the difference rules the page states", () => {
  const all = [...LETTERS].map((_, i) => i);

  it("no common factor with 26: exactly one solution of the equations", () => {
    for (const d of all.filter((x) => x % 2 === 1 && x !== 13)) {
      for (const c of all) {
        const solutions = all.filter((a) => (a * d) % 26 === c);
        expect(solutions, `difference ${d}, cipher ${c}`).toHaveLength(1);
      }
    }
  });

  it("a common factor with 26: no solution or several, leaving no key, one key or several", () => {
    const keyCounts = new Set<number>();
    for (const d of all.filter((x) => x > 0 && (x % 2 === 0 || x === 13))) {
      for (const c of all) {
        const solutions = all.filter((a) => (a * d) % 26 === c);
        expect(solutions.length, `difference ${d}, cipher ${c}`).not.toBe(1);
        const result = solveFromPairs(
          LETTERS.charAt(d),
          LETTERS.charAt(c),
          "A",
          "A",
        );
        expect(result.keys).toHaveLength(
          solutions.filter((a) => isValidMultiplier(a)).length,
        );
        keyCounts.add(result.keys.length);
      }
    }
    expect([...keyCounts].sort((x, y) => x - y)).toEqual([0, 1, 12]);
  });

  it("C to B and A to Z have an even difference and still leave one key", () => {
    expect(solveFromPairs("C", "B", "A", "Z").keys).toEqual([{ a: 1, b: 25 }]);
  });
});
