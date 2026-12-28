// Example text for the columnar page. The working example is the standard worked example for columnar
// transposition, not a passage from a book. Its 25 letters are not a multiple of the width 6, so its hand board uses
// the recut rule.
import { CAESAR_EXAMPLE } from "../caesar/examples";
import { lettersOf } from "../../engine/vigenere";

export type ColumnarExample = {
  id: string;
  label: string;
  plaintext: string;
  keyword: string;
  // A plain sentence for the source line under the text. The example is not a book passage.
  sourceNote: string;
};

export const COLUMNAR_EXAMPLE: ColumnarExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: "WEAREDISCOVEREDFLEEATONCE",
  keyword: "ZEBRAS",
  sourceNote:
    "A standard worked example for columnar transposition, not a passage from a book.",
};

// The order of the Select options in the UI. The practice text is added with the break in a later plan.
export const COLUMNAR_EXAMPLES: readonly ColumnarExample[] = [COLUMNAR_EXAMPLE];

// The too-short example is 30 letters: the first 30 letters of the opening of chapter 1 of Pride and Prejudice, the
// same opening the Caesar page uses. It is not in the practice passage (chapter 38), so the break never shows a
// passage the learner has not yet reached. It is encrypted with the working example's keyword, ZEBRAS, so its width
// is 6 and its 30 letters make five full rows.
export const COLUMNAR_TOO_SHORT_LETTERS = 30;

export const COLUMNAR_TOO_SHORT_EXAMPLE: ColumnarExample = {
  id: "too-short",
  label: `Too-short example, ${COLUMNAR_TOO_SHORT_LETTERS} letters`,
  plaintext: lettersOf(CAESAR_EXAMPLE.plaintext).slice(
    0,
    COLUMNAR_TOO_SHORT_LETTERS,
  ),
  keyword: COLUMNAR_EXAMPLE.keyword,
  sourceNote:
    "The first 30 letters of chapter 1 of Pride and Prejudice, Project Gutenberg eBook 1342.",
};
