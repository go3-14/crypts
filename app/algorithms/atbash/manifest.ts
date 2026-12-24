import type { AlgorithmManifest } from "../types";

// The Atbash page's manifest: the summary, the facts table and the note. Name, family and status come from
// the catalogue entry. The attack rows are in attack-map.ts and are not repeated here.
export const ATBASH_MANIFEST: AlgorithmManifest = {
  slug: "atbash",
  summary: [
    "Atbash reverses the alphabet: A becomes Z, B becomes Y, and so on.",
    "It has no key, so anyone who knows the method can read it.",
    "It is the affine cipher with a = 25 and b = 25.",
  ],
  facts: {
    formulaGeneral: "C_i = 25 - P_i = (25 P_i + 25) \\bmod 26",
    formulaDecrypt: "P_i = 25 - C_i",
    keyRule: "None. The mapping is fixed.",
    blockSize: "None: letter by letter",
    alphabet: "26 capital letters",
    inputRule: "Other characters pass through unchanged",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why it has no key",
      body: "The mapping comes from the alphabet itself. A key would change the mapping, and Atbash has none, so there is nothing to search.",
    },
  ],
  attacks: [],
};
