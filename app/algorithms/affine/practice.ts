// The affine practice ciphertext. The passage is from Pride and Prejudice (Jane Austen, 1813), Project
// Gutenberg eBook 1342, retrieved 2026-12-24, public domain in the United States. It is a different part of
// the book from the working example and from the Caesar practice text, so the break never reads a passage
// the learner has already seen. The italics marks of the source are removed.
//
// The key (a, b) is drawn from a stored seed with a seeded generator (mulberry32). The same seed gives the
// same ciphertext and the same key, so a shared link reproduces the puzzle. The generator is a fixed seeded
// function, and nothing here reads the page, the network or storage.
//
// The key is hidden in the interface until the learner presses Check this key with the practice key, or
// confirms Give up and show the practice key (UI-SPEC "Working example and practice ciphertext"). It is not a
// secret: the example data ships with the site, so the rule is about the page, not about the code.
import { encryptAffine, validMultipliers } from "../../engine/affine";

// The seed the page uses. Its key is checked by a test: it is not the identity, it is not a pure shift (a is
// not 1), it is not the working example's key (a = 5, b = 8), and the search ranks it first.
export const PRACTICE_SEED = 1814;
// The shortest practice text the UI-SPEC allows, in letters.
export const PRACTICE_MIN_LETTERS = 200;
// The length the page breaks. It is cut at the end of the word that reaches this many letters.
export const PRACTICE_LETTERS = 200;

export const PRACTICE_PASSAGE =
  "Mr. Bennet was among the earliest of those who waited on Mr. Bingley. He had always intended to visit him, though to the last always assuring his wife that he should not go; and till the evening after the visit was paid she had no knowledge of it. It was then disclosed in the following manner. Observing his second daughter employed in trimming a hat, he suddenly addressed her with,";

export const PRACTICE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 2, the opening paragraphs",
} as const;

export type AffinePracticeText = {
  ciphertext: string;
  // The multiplier and shift the ciphertext was made with. The page never renders them before the
  // learner checks the key or confirms the give-up.
  a: number;
  b: number;
  // The number of letters in the passage the ciphertext was made from, at least the length asked for.
  letters: number;
};

export type PracticeLengthCode = "too-short" | "too-long";

// A typed error, so the page can tell a length that is too short from one the passage cannot supply.
export class PracticeLengthError extends Error {
  readonly code: PracticeLengthCode;

  constructor(code: PracticeLengthCode, message: string) {
    super(message);
    this.name = "PracticeLengthError";
    this.code = code;
  }
}

// mulberry32: a small seeded generator. Each call returns a number from 0 up to, not including, 1.
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isLetter(ch: string): boolean {
  return /[A-Za-z]/.test(ch);
}

// The text up to and including the word that holds the count-th letter. Null when the text has fewer
// letters than that, so the caller can refuse the length.
function cutAtLetters(text: string, count: number): string | null {
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    if (!isLetter(text.charAt(i))) continue;
    seen += 1;
    if (seen === count) {
      let end = i + 1;
      while (end < text.length && isLetter(text.charAt(end))) end += 1;
      return text.slice(0, end);
    }
  }
  return null;
}

// The practice ciphertext for a seed and a length in letters. The seed draws a multiplier from the twelve
// valid values, then an offset from 0 to 25. The passage is the bundled text, cut to the length. Throws
// PracticeLengthError when the length is too short or too long.
export function makePractice(seed: number, length: number): AffinePracticeText {
  if (!Number.isInteger(length) || length < PRACTICE_MIN_LETTERS) {
    throw new PracticeLengthError(
      "too-short",
      `A practice text needs at least ${PRACTICE_MIN_LETTERS} letters.`,
    );
  }
  const passage = cutAtLetters(PRACTICE_PASSAGE, length);
  if (passage === null) {
    throw new PracticeLengthError(
      "too-long",
      `The practice passage has fewer than ${length} letters.`,
    );
  }
  const next = mulberry32(seed);
  const multipliers = validMultipliers();
  const a = multipliers[Math.floor(next() * multipliers.length)] ?? 1;
  const b = Math.floor(next() * 26);
  return {
    ciphertext: encryptAffine(passage, a, b),
    a,
    b,
    letters: Array.from(passage).filter(isLetter).length,
  };
}

// The practice text the affine page breaks. Built once at load, because it is pure and needs no input.
export const AFFINE_PRACTICE: AffinePracticeText = makePractice(
  PRACTICE_SEED,
  PRACTICE_LETTERS,
);
