// The too-short example for the substitution page (plan 03-27, UI-SPEC Choice C44 and decision C). The text is
// one sentence from Chapter 56 of Pride and Prejudice (Jane Austen, 1813), Project Gutenberg eBook 1342,
// retrieved 2026-12-24, public domain in the United States. It has 40 letters.
//
// Why it exists: a text this short gives the search's score a wrong key that scores higher than the true key.
// The engine test (tests/engine/substitution-short.test.ts) checks that over many seeds before the page is built
// around it. The example runs like any other text, with a fresh seed each time, so it needs no special seed.
// No run count or rate for this text is written anywhere.
import { encryptSubstitution } from "../../engine/substitution";

export const SHORT_EXAMPLE_TEXT =
  "Has he, has my nephew, made you an offer of marriage?";

// The true key: index is the plain letter, the value is its cipher letter (encryption order).
export const SHORT_EXAMPLE_KEY = "JHNLKARBDTVOWXYFSEGCUMIPQZ";

export const SHORT_EXAMPLE_CIPHERTEXT = encryptSubstitution(
  SHORT_EXAMPLE_TEXT,
  SHORT_EXAMPLE_KEY,
);

export const SHORT_EXAMPLE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "one sentence from Chapter 56",
} as const;
