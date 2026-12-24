// Example texts for the substitution page. The working example is the opening of Pride and Prejudice
// (Jane Austen, 1813), taken from Project Gutenberg eBook 1342 (retrieved 2026-12-24). It is in the
// public domain in the United States. The first 300 ASCII letters are kept, with the spaces and
// punctuation of the source. The same passage is the working example of the Caesar page.

import {
  SHORT_EXAMPLE_KEY,
  SHORT_EXAMPLE_SOURCE,
  SHORT_EXAMPLE_TEXT,
} from "./short-example";

export type ExampleSource = {
  title: string;
  author: string;
  publisher: string;
  url: string | null;
  licence: string;
  retrieved: string;
  note: string;
};

export type SubstitutionExample = {
  id: string;
  label: string;
  plaintext: string;
  // The valid key the example is encrypted with. The page opens with it in Encrypt mode. It is a
  // rearrangement of A to Z, and a test checks that it is valid.
  key: string;
  source: ExampleSource;
  // The exact source line under the select, when the example needs its own copy (plan 03-27).
  sourceCopy?: string;
  // The break source the example loads with. Absent means the break source is left as it is.
  breakSource?: "practice" | "input";
};

export const SUBSTITUTION_EXAMPLE: SubstitutionExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext:
    "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughte",
  key: "PHQGIUMEAYLNOFDXJKRCVSTZWB",
  source: {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    publisher: "Project Gutenberg, eBook 1342",
    url: "https://www.gutenberg.org/ebooks/1342",
    licence: "Public domain in the United States",
    retrieved: "2026-12-24",
    note: "Chapter 1, opening 300 letters",
  },
};

// The too-short example (plan 03-27, UI-SPEC C44). Choosing it loads the sentence and its key into the input and
// switches the break to the ciphertext from the input, so the search comparison is one click away.
export const SHORT_EXAMPLE_OPTION: SubstitutionExample = {
  id: "too-short",
  label: "Too-short example, 40 letters",
  plaintext: SHORT_EXAMPLE_TEXT,
  key: SHORT_EXAMPLE_KEY,
  source: {
    title: SHORT_EXAMPLE_SOURCE.title,
    author: SHORT_EXAMPLE_SOURCE.author,
    publisher: SHORT_EXAMPLE_SOURCE.publisher,
    url: SHORT_EXAMPLE_SOURCE.url,
    licence: SHORT_EXAMPLE_SOURCE.licence,
    retrieved: SHORT_EXAMPLE_SOURCE.retrieved,
    note: SHORT_EXAMPLE_SOURCE.note,
  },
  sourceCopy:
    "Source: Pride and Prejudice, Project Gutenberg eBook 1342, one sentence from Chapter 56, public domain in the United States. Choosing it loads the sentence and its key into the input and switches the break to Ciphertext from the input.",
  breakSource: "input",
};

// The order of the Select options in the UI.
export const EXAMPLES: readonly SubstitutionExample[] = [
  SUBSTITUTION_EXAMPLE,
  SHORT_EXAMPLE_OPTION,
];
