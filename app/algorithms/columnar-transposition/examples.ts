// Example text for the columnar page. The working example is the standard worked example for columnar
// transposition, not a passage from a book. Its 25 letters are not a multiple of the width 6, so its
// hand board uses the recut rule.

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

// The too-short example is the start of the working example, so it adds no new text and the practice passage stays
// hidden until the reveal. The UI-SPEC length is 30 letters. The working example has only 25 letters, so the
// example is the whole working text and reports its real length.
export const COLUMNAR_TOO_SHORT_LETTERS = 30;

export type ColumnarShortExample = {
  id: string;
  label: string;
  plaintext: string;
  keyword: string;
  sourceNote: string;
};

export function columnarShortExample(): ColumnarShortExample {
  const plaintext = COLUMNAR_EXAMPLE.plaintext.slice(
    0,
    COLUMNAR_TOO_SHORT_LETTERS,
  );
  return {
    id: "too-short",
    label: `Too-short example, ${plaintext.length} letters`,
    plaintext,
    keyword: COLUMNAR_EXAMPLE.keyword,
    sourceNote: "The start of the working example, not a passage from a book.",
  };
}
