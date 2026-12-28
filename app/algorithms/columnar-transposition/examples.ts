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
