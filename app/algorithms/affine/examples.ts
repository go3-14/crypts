// Example text for the affine page. The working example is the same Pride and Prejudice opening the
// Caesar page uses (Jane Austen, 1813), taken from Project Gutenberg eBook 1342 (retrieved
// 2026-12-24). It is in the public domain in the United States. The passage is shared, not copied,
// so the two pages always work on the same text.

import { CAESAR_EXAMPLE, type ExampleSource } from "../caesar/examples";

export type AffineExample = {
  id: string;
  label: string;
  plaintext: string;
  // The multiplier and shift the example is encrypted with. The page opens with these in Encrypt mode.
  a: number;
  b: number;
  source: ExampleSource;
};

export const AFFINE_EXAMPLE: AffineExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: CAESAR_EXAMPLE.plaintext,
  a: 5,
  b: 8,
  source: CAESAR_EXAMPLE.source,
};

// The order of the Select options in the UI. Practice texts are added with the break in a later plan.
export const AFFINE_EXAMPLES: readonly AffineExample[] = [AFFINE_EXAMPLE];
