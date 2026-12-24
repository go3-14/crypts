import type { AlgorithmManifest } from "../types";

// The Caesar page's manifest: the summary, the facts table and the two notes. The attack map is
// empty in this slice. The break, and its rows, arrive with plan 03-08.
export const CAESAR_MANIFEST: AlgorithmManifest = {
  slug: "caesar",
  summary: [
    "A Caesar cipher replaces each letter with the letter a fixed number of places later in the alphabet, wrapping from Z to A.",
    "The shift is the key.",
    "Shifting changes which letter is which, but not how often each letter appears, so the letter statistics of the plaintext reach the ciphertext unchanged.",
  ],
  facts: {
    formulaGeneral: "C_i = (P_i + k) \\bmod 26",
    formulaDecrypt: "P_i = (C_i - k) \\bmod 26",
    keyRule: "One shift from 0 to 25",
    blockSize: "None: letter by letter",
    alphabet: "26 capital letters",
    inputRule: "Other characters pass through unchanged",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why shifting keeps the frequencies",
      body: "Each letter moves to another letter, so the number of Es in the text becomes the number of some other letter. Every count survives, only its label changes.",
    },
    {
      title: "Chi-squared",
      body: "Chi-squared compares the count of each letter with its expected count in English. The smaller the total, the closer the text is to English. The page uses it to rank shifts and to fit the bars.",
    },
  ],
  attacks: [],
};
