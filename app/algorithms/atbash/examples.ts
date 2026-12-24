// Example text for the Atbash page. The working example is the same Pride and Prejudice opening the Caesar
// and affine pages use (Jane Austen, 1813), taken from Project Gutenberg eBook 1342 (retrieved 2026-12-24).
// It is in the public domain in the United States. The passage is shared, not copied, so the pages always
// work on the same text.

import { CAESAR_EXAMPLE, type ExampleSource } from "../caesar/examples";

export type AtbashExample = {
  id: string;
  label: string;
  plaintext: string;
  source: ExampleSource;
};

// Atbash has no key, so the example needs no key either: the page encrypts it with the fixed mirror.
export const ATBASH_EXAMPLE: AtbashExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: CAESAR_EXAMPLE.plaintext,
  source: CAESAR_EXAMPLE.source,
};

// The order of the Select options in the UI. There is one example, as on the affine page.
export const ATBASH_EXAMPLES: readonly AtbashExample[] = [ATBASH_EXAMPLE];
