import { describe, expect, it } from "vitest";
import type { AttackProgress } from "../../app/attacks/types";
import { attacks } from "../../app/algorithms/affine/attacks/index";
import {
  affineBruteForce,
  type AffineBruteForceResult,
} from "../../app/algorithms/affine/attacks/bruteForce";
import { AFFINE_EXAMPLE } from "../../app/algorithms/affine/examples";
import { bigramScore, toValues } from "../../app/analysis/bigram";
import {
  decryptAffine,
  encryptAffine,
  listAffineKeys,
} from "../../app/engine/affine";

// Runs a generator to the end and records every progress yield, then the returned result.
function runAll(run: Generator<AttackProgress, AffineBruteForceResult, void>): {
  progresses: AttackProgress[];
  result: AffineBruteForceResult;
} {
  const progresses: AttackProgress[] = [];
  let step = run.next();
  while (!step.done) {
    progresses.push(step.value);
    step = run.next();
  }
  return { progresses, result: step.value };
}

const plaintext = AFFINE_EXAMPLE.plaintext;
const ciphertext = encryptAffine(plaintext, AFFINE_EXAMPLE.a, AFFINE_EXAMPLE.b);

describe("affine brute force over the 312 keys", () => {
  it("tries 312 keys in order, with one progress message every 26 keys", () => {
    const { progresses, result } = runAll(affineBruteForce({ ciphertext }));
    expect(progresses.map((p) => p.done)).toEqual(
      Array.from({ length: 12 }, (_, i) => (i + 1) * 26),
    );
    expect(progresses.every((p) => p.total === 312)).toBe(true);
    expect(result.keysTried).toBe(312);
    expect(result.total).toBe(312);
    expect(result.complete).toBe(true);
    expect(result.candidates.map((c) => c.rank)).toEqual(
      Array.from({ length: 10 }, (_, i) => i + 1),
    );
  });

  it("lists the 312 valid keys in listAffineKeys order, so the search covers every key once", () => {
    // The search walks the same list the engine exports. The count and the first and last keys match.
    const keys = listAffineKeys();
    expect(keys.length).toBe(312);
    expect(keys[0]).toEqual({ a: 1, b: 0 });
    expect(keys[311]).toEqual({ a: 25, b: 25 });
  });

  it("ranks the key the text was made with first, for the working example", () => {
    const { result } = runAll(affineBruteForce({ ciphertext }));
    const top = result.candidates[0];
    expect(top?.a).toBe(AFFINE_EXAMPLE.a);
    expect(top?.b).toBe(AFFINE_EXAMPLE.b);
    expect(top?.key).toBe("a = 5, b = 8");
  });

  it("scores each candidate with the bigram average of its own decryption", () => {
    const { result } = runAll(affineBruteForce({ ciphertext }));
    for (const candidate of result.candidates) {
      const decrypted = decryptAffine(ciphertext, candidate.a, candidate.b);
      // toValues reads capital letters only, and the decryption keeps the case of each letter.
      const expected = bigramScore(toValues(decrypted.toUpperCase()));
      expect(candidate.score).toBeCloseTo(expected ?? Number.NaN, 10);
    }
  });

  it("keeps the candidates sorted by score, highest first, and ties in key order", () => {
    const { result } = runAll(affineBruteForce({ ciphertext }));
    for (let i = 1; i < result.candidates.length; i++) {
      const prev = result.candidates[i - 1];
      const cur = result.candidates[i];
      if (prev === undefined || cur === undefined) continue;
      expect(prev.score).toBeGreaterThanOrEqual(cur.score);
      if (prev.score === cur.score) {
        const inKeyOrder =
          prev.a < cur.a || (prev.a === cur.a && prev.b < cur.b);
        expect(inKeyOrder).toBe(true);
      }
    }
  });

  it("gives each candidate a 32 letter preview of its decryption", () => {
    const { result } = runAll(affineBruteForce({ ciphertext }));
    const top = result.candidates[0];
    expect(top?.preview).toBe(
      Array.from(decryptAffine(ciphertext, 5, 8))
        .slice(0, 32)
        .join(""),
    );
  });

  it("refuses a text with fewer than two letters when the attack is created", () => {
    expect(() => affineBruteForce({ ciphertext: "A 1 ?" })).toThrow(RangeError);
  });

  it("is registered in the attack registry as affine/brute-force", () => {
    expect(Object.hasOwn(attacks, "affine/brute-force")).toBe(true);
    const run = attacks["affine/brute-force"]?.({ ciphertext });
    expect(run).toBeDefined();
  });
});
