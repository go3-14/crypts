import type { AlgorithmManifest } from "../types";

// The substitution page's manifest: the summary, the facts table and the note. The attack map is empty
// in this slice. The hand board, the search and their rows arrive with plans 03-22 to 03-25.
export const SUBSTITUTION_MANIFEST: AlgorithmManifest = {
  slug: "substitution",
  summary: [
    "A simple substitution cipher gives each plaintext letter one fixed cipher letter.",
    "The key is a rearrangement of the 26 letters.",
    "There are 26 factorial keys, about 4 x 10^26, which is about 2 to the power 88. The key size is not the weak point: letter and pair statistics reveal the mapping.",
  ],
  facts: {
    formulaGeneral: "C_i = \\pi(P_i)",
    formulaDecrypt: "P_i = \\pi^{-1}(C_i)",
    keyRule:
      "A rearrangement of A to Z, each letter once. 26 factorial, about 4 x 10^26 keys.",
    blockSize: "None: letter by letter",
    alphabet: "26 capital letters",
    inputRule: "Other characters pass through unchanged",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why key size does not protect it",
      body: "A search does not need to try every key, because English text scores far higher than random letters. Common letters and common letter pairs give the mapping away.",
    },
  ],
  attacks: [],
};
