// Example data for the Hill page. The working text is the Pride and Prejudice opening that the Caesar,
// affine and Vigenere pages share, so the pages always work on the same text. Project Gutenberg eBook 1342
// (Jane Austen, 1813), public domain in the United States.
import type { HillKey } from "../../engine/hill";
import { CAESAR_EXAMPLE, type ExampleSource } from "../caesar/examples";

// The textbook 2 by 2 key. Its determinant is 9, which has no factor in common with 26.
export const HILL_WORKING_KEY: HillKey = [
  [3, 3],
  [2, 5],
];

// The 3 by 3 example key, GYBNQKURP in row order (UI-SPEC, Hill page). It sends ACT to POH.
export const HILL_3_EXAMPLE_KEY: HillKey = [
  [6, 24, 1],
  [13, 16, 10],
  [20, 17, 15],
];

// The block the 3 by 3 example encrypts, and what the example key makes of it (UI-SPEC, Hill page).
export const HILL_3_EXAMPLE_BLOCK = "ACT";
export const HILL_3_EXAMPLE_OUTPUT = "POH";

// The first block of the working text, and what the working key makes of it (UI-SPEC, Hill page).
export const HILL_WORKING_BLOCK = "IT";
export const HILL_WORKING_OUTPUT = "DH";

// The shared passage. It holds 300 letters, so it has 150 blocks of 2 and needs no X padding.
export const HILL_WORKING_TEXT: string = CAESAR_EXAMPLE.plaintext;

export type HillExample = {
  id: string;
  label: string;
  text: string;
  key: HillKey;
  block: string;
  source: ExampleSource;
};

export const HILL_EXAMPLE: HillExample = {
  id: "analysis",
  label: "Analysis example (default)",
  text: HILL_WORKING_TEXT,
  key: HILL_WORKING_KEY,
  block: HILL_WORKING_BLOCK,
  source: CAESAR_EXAMPLE.source,
};
