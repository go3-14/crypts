// Example text for the Playfair page. The working example is the opening of Pride and Prejudice (Jane
// Austen, 1813), taken from Project Gutenberg eBook 1342 (retrieved 2026-12-24). It is in the public
// domain in the United States. The text is the first 302 letters of the opening, cut at the end of the word
// that reaches that count. The keyword PLAYFAIR fills the square.
//
// The too-short break text is not here. It is the first 100 letters of the practice passage, and only its
// ciphertext ships (see practice.ts), so no practice plaintext is exported for the page to show.
import { type ExampleSource } from "../caesar/examples";

export const PLAYFAIR_KEYWORD = "PLAYFAIR";

export const PLAYFAIR_WORKING_LETTERS = 302;

export const PLAYFAIR_WORKING_TEXT =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters";

export const PLAYFAIR_SOURCE: ExampleSource = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 1, opening 302 letters",
};

export type PlayfairExample = {
  id: string;
  label: string;
  plaintext: string;
  keyword: string;
  source: ExampleSource;
};

export const PLAYFAIR_EXAMPLE: PlayfairExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: PLAYFAIR_WORKING_TEXT,
  keyword: PLAYFAIR_KEYWORD,
  source: PLAYFAIR_SOURCE,
};

// The order of the Select options in the UI. The practice texts are added with the break in a later plan.
export const PLAYFAIR_EXAMPLES: readonly PlayfairExample[] = [PLAYFAIR_EXAMPLE];
