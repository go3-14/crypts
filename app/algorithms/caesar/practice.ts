// The Caesar practice ciphertext. The passage is from Pride and Prejudice (Jane Austen, 1813), Project
// Gutenberg eBook 1342, retrieved 2026-12-24, public domain in the United States. It is a different part of
// the book from the working example, so the break never reads the text the learner has already seen. The
// italics marks of the source are removed.
//
// The shift is drawn from a stored seed with a seeded generator (mulberry32). The same seed gives the same
// ciphertext and the same shift, so a shared link reproduces the puzzle. The generator is a fixed seeded
// function, and nothing here reads the page, the network or storage.
//
// The shift is hidden in the interface until the learner presses Rank all 26 shifts (CONTEXT D-02). It is
// not a secret: the example data ships with the site, so the rule is about the page, not about the code.
import { caesarEncrypt } from "../../engine/monoalphabetic";

// The seed the page uses. Its shift is checked by a test: the ranking puts that shift first. The seed is
// 1814, which draws shift 11. Seed 1813 drew shift 0, which leaves the practice text unencrypted, so it was
// not used.
export const PRACTICE_SEED = 1814;
// The shortest practice text the UI-SPEC allows, in letters.
export const PRACTICE_MIN_LETTERS = 200;
// The length the page breaks. It is cut at the end of the word that reaches this many letters.
export const PRACTICE_LETTERS = 200;

export const PRACTICE_PASSAGE =
  "Mr. Bennet was so odd a mixture of quick parts, sarcastic humour, reserve, and caprice, that the experience of three-and-twenty years had been insufficient to make his wife understand his character. Her mind was less difficult to develope. She was a woman of mean understanding, little information, and uncertain temper. When she was discontented, she fancied herself nervous.";

export const PRACTICE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 1, the paragraph beginning Mr. Bennet was so odd",
} as const;

export type PracticeText = {
  ciphertext: string;
  // The shift the ciphertext was made with. The page never renders it before the ranking reveals it.
  key: number;
  // The number of letters in the ciphertext, which is at least the length asked for.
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

// The practice ciphertext for a seed and a length in letters. The seed draws the shift. The passage is the
// bundled text, cut to the length. Throws PracticeLengthError when the length is too short or too long.
export function makePractice(seed: number, length: number): PracticeText {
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
  const key = Math.floor(next() * 26);
  return {
    ciphertext: caesarEncrypt(passage, key),
    key,
    letters: Array.from(passage).filter(isLetter).length,
  };
}

// The practice text the Caesar page breaks. Built once at load, because it is pure and needs no input.
export const CAESAR_PRACTICE: PracticeText = makePractice(
  PRACTICE_SEED,
  PRACTICE_LETTERS,
);
