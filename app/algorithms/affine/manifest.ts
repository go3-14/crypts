import type { AlgorithmManifest } from "../types";

// The affine page's manifest: the summary, the facts table and the note. The attack map is empty in
// this slice. The picture, the key search and the two-pair solve arrive with plans 03-12 and 03-13.
// Name, family and status come from the catalogue entry, which this plan does not change.
export const AFFINE_MANIFEST: AlgorithmManifest = {
  slug: "affine",
  summary: [
    "An affine cipher multiplies each letter's number by a, adds b, and takes the remainder mod 26. The pair (a, b) is the key.",
    "Only some values of a can be decrypted, because a must have an inverse mod 26.",
    "Affine keeps the shape of the letter frequencies, so it leaks what a shift leaks.",
  ],
  facts: {
    formulaGeneral: "C_i = (a P_i + b) \\bmod 26",
    formulaDecrypt: "P_i = a^{-1} (C_i - b) \\bmod 26",
    keyRule:
      "a from 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25; b from 0 to 25. 12 times 26 is 312 keys",
    blockSize: "None: letter by letter",
    alphabet: "26 capital letters",
    inputRule:
      "Other characters pass through unchanged and do not change the key",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why a must have no common factor with 26",
      body: "Each letter must map to one letter and the map must be reversible. When a shares a factor with 26, two letters land on the same letter, and the one-to-one map is lost.",
    },
  ],
  attacks: [],
};
