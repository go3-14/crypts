import { encrypt } from "../../engine/vigenere";

// Example texts for the Vigenere page. Each example that quotes a text records its source.
// The analysis passage is the opening of Pride and Prejudice (Jane Austen, 1813), taken from
// Project Gutenberg eBook 1342 (retrieved 2026-12-23). It is in the public domain in the United
// States. The first 300 ASCII letters are kept, with the spaces and punctuation of the source.
// The worked example is a widely published textbook example. It is a short cipher exercise,
// not copyrightable text, so its source is recorded as a textbook convention.

export type ExampleSource = {
  title: string;
  author: string;
  publisher: string;
  url: string | null;
  licence: string;
  retrieved: string;
  note: string;
};

export type Example = {
  id: string;
  label: string;
  plaintext: string;
  key: string;
  // The plaintext encrypted with the key, so Decrypt mode always has an input for every example.
  ciphertext: string;
  source: ExampleSource;
};

// Fills in the ciphertext of an example that does not state one.
function withCiphertext(
  example: Omit<Example, "ciphertext"> & { ciphertext?: string },
): Example {
  return {
    ...example,
    ciphertext: example.ciphertext ?? encrypt(example.plaintext, example.key),
  };
}

const GUTENBERG_1342: ExampleSource = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-23",
  note: "Chapter 1, opening 300 letters",
};

export const ANALYSIS_EXAMPLE: Example = withCiphertext({
  id: "analysis",
  label: "Analysis example (default)",
  plaintext:
    "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughte",
  key: "CIPHER",
  source: GUTENBERG_1342,
});

export const WORKED_EXAMPLE: Example = {
  id: "worked",
  label: "Worked example, ATTACKATDAWN with key LEMON",
  plaintext: "ATTACKATDAWN",
  key: "LEMON",
  ciphertext: "LXFOPVEFRNHR",
  source: {
    title: "ATTACKATDAWN with key LEMON",
    author: "Traditional textbook example",
    publisher: "Widely published in cryptography textbooks",
    url: null,
    licence: "Not copyrightable: a cipher exercise with no original text",
    retrieved: "2026-12-23",
    note: "Standard textbook exercise for the Vigenere cipher",
  },
};

// The first 31 ASCII letters of the analysis passage.
export const SHORT_EXAMPLE: Example = withCiphertext({
  id: "short",
  label: "Too-short example, 31 letters",
  plaintext: "It is a truth universally acknowledg",
  key: "CIPHER",
  source: {
    ...GUTENBERG_1342,
    note: "First 31 letters of the analysis passage",
  },
});

// The order of the Select options in the UI.
export const EXAMPLES: readonly Example[] = [
  ANALYSIS_EXAMPLE,
  WORKED_EXAMPLE,
  SHORT_EXAMPLE,
];
