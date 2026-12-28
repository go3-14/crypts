// The Hill page's manifest: the summary, the facts table, the two notes and the attack rows. Name, family and
// status come from the catalogue entry (slug hill, family Polygraphic and transposition, status broken). The
// catalogue entry stays available false until the page ships.
import type { AlgorithmManifest } from "../types";
import { HILL_ATTACK_ROWS } from "./attack-rows";

export const HILL_MANIFEST: AlgorithmManifest = {
  slug: "hill",
  summary: [
    "Hill encrypts a block of letters at once with a matrix. Each output letter is a key-weighted sum over the block, so one input letter can change one or more output letters, depending on the key.",
    "This page shows the steps with column vectors, refuses a key that cannot be inverted, and solves a key from known plaintext.",
  ],
  facts: {
    formulaGeneral: "\\mathbf{c} = K\\,\\mathbf{p} \\bmod 26",
    formulaDecrypt: "\\mathbf{p} = K^{-1}\\,\\mathbf{c} \\bmod 26",
    keyRule:
      "A 2 by 2 or 3 by 3 matrix of whole numbers from 0 to 25, whose determinant has no factor in common with 26",
    blockSize: "2 letters or 3 letters",
    alphabet: "26 capital letters",
    inputRule:
      "Only letters are encrypted, and the last block is padded with X",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why column vectors",
      body: "The matrix multiplies a column of letters on its right, so each row of the matrix gives one output letter.",
    },
    {
      title: "Why the key must be invertible",
      body: "The inverse undoes the matrix. A determinant that shares a factor with 26 has no inverse mod 26, so such a key cannot decrypt.",
    },
  ],
  attacks: HILL_ATTACK_ROWS,
};
