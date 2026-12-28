import type { AlgorithmManifest } from "../types";

// The columnar page's manifest: the summary, the facts table and the two notes. The attack map row
// is kept in attack-rows.ts and the page reads it there. Name, family and status come from the catalogue
// entry, which this plan does not change.
export const COLUMNAR_MANIFEST: AlgorithmManifest = {
  slug: "columnar-transposition",
  summary: [
    "Columnar transposition writes the message in rows of a fixed width, then reads the columns in the order of a keyword. Like the rail fence, it moves letters without changing them. This page shows the grid, the unchanged letter chart, a hand method for reordering columns, and the search.",
  ],
  facts: {
    formulaGeneral:
      "\\text{Write the letters in rows of the keyword's length. Read the columns in the order of the keyword's letters.}",
    formulaDecrypt:
      "\\text{Write the ciphertext down the columns in key order, then read the rows.}",
    keyRule:
      "A keyword of 2 to 12 letters. Its length is the width of the grid.",
    blockSize: "The width, which is the keyword length",
    alphabet: "26 capital letters",
    inputRule: "Letters only. Other characters are removed",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why the width is the keyword length",
      body: "The keyword sets both the width of the grid and the order in which the columns are read. A keyword of 6 letters gives 6 columns, and the letters of the keyword give the reading order.",
    },
    {
      title: "Why a short last row has empty cells",
      body: "The text fills the rows from left to right. When the letters do not fill the last row, its missing cells stay empty, and no filler letter is added. Those empty cells are skipped when the columns are read.",
    },
  ],
  attacks: [],
};
