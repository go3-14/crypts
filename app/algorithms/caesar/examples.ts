// Example texts for the Caesar page. The working example is the opening of Pride and Prejudice
// (Jane Austen, 1813), taken from Project Gutenberg eBook 1342 (retrieved 2026-12-24). It is in the
// public domain in the United States. The first 300 ASCII letters are kept, with the spaces and
// punctuation of the source. The same passage is quoted by the Vigenere examples.

export type ExampleSource = {
  title: string;
  author: string;
  publisher: string;
  url: string | null;
  licence: string;
  retrieved: string;
  note: string;
};

export type CaesarExample = {
  id: string;
  label: string;
  plaintext: string;
  // The shift the example is encrypted with. The page opens with this shift in Encrypt mode.
  shift: number;
  source: ExampleSource;
};

export const CAESAR_EXAMPLE: CaesarExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext:
    "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughte",
  shift: 3,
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

// A text of 12 letters, the phrase "a good fortune" from the same opening. It is too short to rank reliably,
// so the reliability note shows the next shorter measured length (10 letters).
export const CAESAR_TOO_SHORT_EXAMPLE: CaesarExample = {
  id: "too-short",
  label: "Too-short example, 12 letters",
  plaintext: "a good fortune",
  shift: 3,
  source: {
    ...CAESAR_EXAMPLE.source,
    note: "Chapter 1, the phrase a good fortune from the opening",
  },
};

// The order of the Select options in the UI.
export const EXAMPLES: readonly CaesarExample[] = [
  CAESAR_EXAMPLE,
  CAESAR_TOO_SHORT_EXAMPLE,
];
