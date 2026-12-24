// Example texts for the substitution page. The working example is the opening of Pride and Prejudice
// (Jane Austen, 1813), taken from Project Gutenberg eBook 1342 (retrieved 2026-12-24). It is in the
// public domain in the United States. The first 300 ASCII letters are kept, with the spaces and
// punctuation of the source. The same passage is the working example of the Caesar page.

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

// The order of the Select options in the UI. The break examples are added with the break in a later plan.
export const EXAMPLES: readonly SubstitutionExample[] = [SUBSTITUTION_EXAMPLE];
