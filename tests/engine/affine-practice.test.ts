// The affine practice ciphertext: seeded, reproducible, long enough to rank, and its hidden key ranks first
// among the 312 valid keys.
import { describe, expect, test } from "vitest";
import {
  AFFINE_PRACTICE,
  PRACTICE_LETTERS,
  PRACTICE_MIN_LETTERS,
  PRACTICE_PASSAGE,
  PRACTICE_SEED,
  PracticeLengthError,
  makePractice,
} from "../../app/algorithms/affine/practice";
import { AFFINE_EXAMPLE } from "../../app/algorithms/affine/examples";
import { affineBruteForce } from "../../app/algorithms/affine/attacks/bruteForce";
import type { AffineBruteForceResult } from "../../app/algorithms/affine/attacks/bruteForce";
import { decryptAffine } from "../../app/engine/affine";
import { lettersOf } from "../../app/analysis/shiftRanking";
import type { AttackProgress } from "../../app/attacks/types";

function letterCount(text: string): number {
  return lettersOf(text).length;
}

// Runs the 312-key search to the end, as the worker does, and returns its result.
function searchAll(ciphertext: string): AffineBruteForceResult {
  const run = affineBruteForce({ ciphertext });
  let step: IteratorResult<AttackProgress, AffineBruteForceResult> = run.next();
  while (!step.done) step = run.next();
  return step.value;
}

describe("the affine practice text", () => {
  test("a practice text of 200 letters has at least 200 letters", () => {
    const practice = makePractice(PRACTICE_SEED, PRACTICE_MIN_LETTERS);
    expect(letterCount(practice.ciphertext)).toBeGreaterThanOrEqual(200);
    expect(practice.letters).toBeGreaterThanOrEqual(200);
    expect(AFFINE_PRACTICE.letters).toBeGreaterThanOrEqual(PRACTICE_LETTERS);
  });

  test("the same seed gives the same ciphertext and the same key on two calls", () => {
    const first = makePractice(PRACTICE_SEED, 200);
    const second = makePractice(PRACTICE_SEED, 200);
    expect(second.ciphertext).toBe(first.ciphertext);
    expect(second.a).toBe(first.a);
    expect(second.b).toBe(first.b);
  });

  test("the stored key is a valid affine key: a has no common factor with 26 and b is 0 to 25", () => {
    expect([1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25]).toContain(
      AFFINE_PRACTICE.a,
    );
    expect(AFFINE_PRACTICE.b).toBeGreaterThanOrEqual(0);
    expect(AFFINE_PRACTICE.b).toBeLessThanOrEqual(25);
  });

  test("the stored key is a real key: not the identity, not a pure shift, not the working example's key", () => {
    expect(AFFINE_PRACTICE.a).not.toBe(1);
    expect(AFFINE_PRACTICE.a === 1 && AFFINE_PRACTICE.b === 0).toBe(false);
    expect(
      AFFINE_PRACTICE.a === AFFINE_EXAMPLE.a &&
        AFFINE_PRACTICE.b === AFFINE_EXAMPLE.b,
    ).toBe(false);
  });

  test("the top candidate from scoring all 312 keys with the bigram reference is the hidden key", () => {
    const result = searchAll(AFFINE_PRACTICE.ciphertext);
    expect(result.keysTried).toBe(312);
    expect(result.candidates.length).toBeGreaterThan(0);
    const top = result.candidates[0];
    expect(top?.a).toBe(AFFINE_PRACTICE.a);
    expect(top?.b).toBe(AFFINE_PRACTICE.b);
  });

  test("a length below 200 letters is refused with a typed too-short error", () => {
    expect(() => makePractice(PRACTICE_SEED, 199)).toThrow(PracticeLengthError);
    try {
      makePractice(PRACTICE_SEED, 0);
      throw new Error("expected a PracticeLengthError");
    } catch (error) {
      expect(error).toBeInstanceOf(PracticeLengthError);
      expect((error as PracticeLengthError).code).toBe("too-short");
    }
  });

  test("a length the passage cannot supply is refused with a typed too-long error", () => {
    const passageLetters = letterCount(PRACTICE_PASSAGE);
    try {
      makePractice(PRACTICE_SEED, passageLetters + 1);
      throw new Error("expected a PracticeLengthError");
    } catch (error) {
      expect(error).toBeInstanceOf(PracticeLengthError);
      expect((error as PracticeLengthError).code).toBe("too-long");
    }
  });

  test("the hidden key does not appear in the ciphertext string", () => {
    const practice = makePractice(PRACTICE_SEED, 200);
    expect(practice.ciphertext).not.toMatch(/\d/);
    // Decrypting with the hidden key gives back the passage letters the text was cut from.
    expect(
      lettersOf(decryptAffine(practice.ciphertext, practice.a, practice.b)),
    ).toEqual(lettersOf(PRACTICE_PASSAGE).slice(0, practice.letters));
  });

  test("the passage shares no three words in a row with the working example, which the page shows", () => {
    const words = (text: string) => text.toLowerCase().match(/[a-z]+/g) ?? [];
    const runs = (text: string) => {
      const list = words(text);
      const out = new Set<string>();
      for (let i = 0; i + 3 <= list.length; i++) {
        out.add(list.slice(i, i + 3).join(" "));
      }
      return out;
    };
    const practiceRuns = runs(PRACTICE_PASSAGE);
    const shared = [...runs(AFFINE_EXAMPLE.plaintext)].filter((run) =>
      practiceRuns.has(run),
    );
    expect(shared).toEqual([]);
  });
});
