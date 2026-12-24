// The Caesar practice ciphertext: seeded, reproducible, long enough to rank, and its stored shift ranks first.
import { describe, expect, test } from "vitest";
import {
  CAESAR_PRACTICE,
  PRACTICE_LETTERS,
  PRACTICE_MIN_LETTERS,
  PRACTICE_PASSAGE,
  PRACTICE_SEED,
  PracticeLengthError,
  makePractice,
} from "../../app/algorithms/caesar/practice";
import { rankShifts, lettersOf } from "../../app/analysis/shiftRanking";
import { caesarDecrypt } from "../../app/engine/monoalphabetic";

function letterCount(text: string): number {
  return lettersOf(text).length;
}

describe("the Caesar practice text", () => {
  test("a practice text of 200 letters has at least 200 letters", () => {
    const practice = makePractice(PRACTICE_SEED, PRACTICE_MIN_LETTERS);
    expect(letterCount(practice.ciphertext)).toBeGreaterThanOrEqual(200);
    expect(practice.letters).toBeGreaterThanOrEqual(200);
    expect(CAESAR_PRACTICE.letters).toBe(PRACTICE_LETTERS);
  });

  test("the same seed gives the same ciphertext and the same shift on two calls", () => {
    const first = makePractice(PRACTICE_SEED, 200);
    const second = makePractice(PRACTICE_SEED, 200);
    expect(second.ciphertext).toBe(first.ciphertext);
    expect(second.key).toBe(first.key);
    expect(first.key).toBeGreaterThanOrEqual(0);
    expect(first.key).toBeLessThanOrEqual(25);
  });

  test("the top entry of the ranking on the stored practice ciphertext is the hidden shift", () => {
    const ranking = rankShifts(CAESAR_PRACTICE.ciphertext);
    expect(ranking.length).toBe(26);
    expect(ranking[0]?.shift).toBe(CAESAR_PRACTICE.key);
  });

  test("the stored shift is not 0, so the practice text is really encrypted", () => {
    expect(CAESAR_PRACTICE.key).not.toBe(0);
    expect(lettersOf(CAESAR_PRACTICE.ciphertext)).not.toBe(
      lettersOf(PRACTICE_PASSAGE).slice(0, CAESAR_PRACTICE.letters),
    );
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

  test("the shift is returned apart from the ciphertext, which holds no digits", () => {
    const practice = makePractice(PRACTICE_SEED, 200);
    expect(typeof practice.key).toBe("number");
    expect(practice.ciphertext).not.toMatch(/\d/);
    // Decrypting with the hidden shift gives back the passage letters the text was cut from.
    expect(caesarDecrypt(lettersOf(practice.ciphertext), practice.key)).toBe(
      lettersOf(PRACTICE_PASSAGE).slice(0, practice.letters),
    );
  });
});
