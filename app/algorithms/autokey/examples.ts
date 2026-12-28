// Example texts for the Autokey page. The working example is the opening of Pride and Prejudice
// chapter 1, the first 302 letters, from Project Gutenberg eBook 1342 (public domain in the United
// States). The too-short example is the first 50 letters of the working example, with its own
// 12-letter primer. Neither example carries the practice primer or shows the opening of the practice
// passage in chapter 59.
import type { ExampleSource } from "../caesar/examples";

export type AutokeyExample = {
  id: string;
  label: string;
  plaintext: string;
  // The primer the example is encrypted with. The page opens with it in the primer field.
  primer: string;
  source: ExampleSource;
};

const WORKING_TEXT =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters";

export const AUTOKEY_EXAMPLE: AutokeyExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: WORKING_TEXT,
  primer: "LEMON",
  source: {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    publisher: "Project Gutenberg, eBook 1342",
    url: "https://www.gutenberg.org/ebooks/1342",
    licence: "Public domain in the United States",
    retrieved: "2026-12-24",
    note: "Chapter 1, opening 302 letters",
  },
};

// The first 50 letters of the working example. The text ends inside a word, because cutting at the
// word boundary would give 51 letters. Its primer is a 12-letter primer chosen for this example.
export const AUTOKEY_TOO_SHORT_EXAMPLE: AutokeyExample = {
  id: "too-short",
  label: "Too-short example, 50 letters",
  plaintext: "It is a truth universally acknowledged, that a single man in p",
  primer: "ELIZABETHBEN",
  source: {
    ...AUTOKEY_EXAMPLE.source,
    note: "Chapter 1, the first 50 letters of the working example",
  },
};

// The order of the Select options in the UI. The practice text is not an example: it has its own break.
export const AUTOKEY_EXAMPLES: readonly AutokeyExample[] = [
  AUTOKEY_EXAMPLE,
  AUTOKEY_TOO_SHORT_EXAMPLE,
];
