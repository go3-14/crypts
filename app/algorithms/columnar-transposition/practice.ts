// The columnar practice text. The passage is 200 letters from chapter 38 of Pride and Prejudice (Jane Austen,
// 1813), Project Gutenberg eBook 1342, retrieved 2026-12-24, public domain in the United States. It is a
// different part of the book from the working example and from the other practice texts, so the break never
// reads a passage the learner has already seen. The italics marks of the source are removed. The passage is cut
// at the end of the word that reaches 200 letters.
//
// The keyword BINGLEYS has width 8. The 200 letters make 8 whole columns of 25 letters each, so every column is
// full and every move keeps its letters together. The keyword is hidden in the interface until the learner
// presses Check the top width with the practice key, or confirms Give up and show the practice key. It is not a
// secret: the example data ships with the site, so the rule is about the page, not about the code.
import { columnarEncrypt } from "../../engine/columnar";

// The keyword the practice ciphertext was made with. The page never renders it before a match or a confirmed
// give-up, and the default view omits it.
export const COLUMNAR_PRACTICE_KEYWORD = "BINGLEYS";
// The number of letters in the passage. The page says the text is this long.
export const COLUMNAR_PRACTICE_LETTERS = 200;

export const COLUMNAR_PRACTICE_PASSAGE =
  'On Saturday morning Elizabeth and Mr. Collins met for breakfast a few minutes before the others appeared; and he took the opportunity of paying the parting civilities which he deemed indispensably necessary. "I know not, Miss Elizabeth," said he';

// The ciphertext of the passage with the keyword, as columnarEncrypt writes it. A test checks that it is the
// engine's output for the passage and the keyword.
export const COLUMNAR_PRACTICE_CIPHERTEXT =
  "OAGTOTKWBEPNTTPECEENASOSTUNAMSRATEREOPYGIICEEEIMADAOINIRSNOHAEOIIRIHESYROIANYEHLFFMEOPDHUAPISDDBSWEHTRZDNBTURERTPTNTLIMPNYTZISMLALOAIFTEHENYAVWEILANLSDNECEAESHAAKRFHGIHISENSEERIBRMEFETSDOOOTNTHDNCKIBH";

export const COLUMNAR_PRACTICE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  chapter: "Chapter 38",
  // The source line the page shows under the break. It names the chapter and never quotes the passage.
  sourceLine:
    "Pride and Prejudice, chapter 38, Project Gutenberg eBook 1342. The keyword is not shown.",
} as const;

export interface ColumnarPractice {
  ciphertext: string;
  // The keyword the ciphertext was made with. Its length is the practice width.
  hiddenKeyword: string;
  letters: number;
  source: typeof COLUMNAR_PRACTICE_SOURCE;
}

// The default view of the practice text: what the learner sees before any check. It has no hiddenKeyword and
// no width, so nothing in it tells the learner the order or the width.
export interface ColumnarPracticeView {
  ciphertext: string;
  letters: number;
  source: typeof COLUMNAR_PRACTICE_SOURCE;
}

export const COLUMNAR_PRACTICE: ColumnarPractice = {
  ciphertext: COLUMNAR_PRACTICE_CIPHERTEXT,
  hiddenKeyword: COLUMNAR_PRACTICE_KEYWORD,
  letters: COLUMNAR_PRACTICE_LETTERS,
  source: COLUMNAR_PRACTICE_SOURCE,
};

// The view the page starts from. It copies only the fields the learner may see.
export function practiceDefaultView(
  practice: ColumnarPractice = COLUMNAR_PRACTICE,
): ColumnarPracticeView {
  return {
    ciphertext: practice.ciphertext,
    letters: practice.letters,
    source: practice.source,
  };
}

// The ciphertext the engine gives for the passage and the keyword. Used by the tests to check the stored
// literal, so the two can never drift apart silently.
export function practiceCiphertextFromEngine(): string {
  return columnarEncrypt(COLUMNAR_PRACTICE_PASSAGE, COLUMNAR_PRACTICE_KEYWORD);
}
