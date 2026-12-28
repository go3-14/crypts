// The Autokey page's manifest: the summary, the facts table and the two notes. The name, family and
// status come from the catalogue entry, which stays unavailable in this plan. The attack map is empty
// here, as on the affine page. The rows are in attack-rows.ts, and the page plan wires them in.
import type { AlgorithmManifest } from "../types";

// The four sections of the Autokey page, in the order UI-SPEC gives them.
export const AUTOKEY_SECTIONS = [
  "Overview",
  "How it works",
  "What it leaks",
  "How it breaks",
] as const;

export const AUTOKEY_MANIFEST: AlgorithmManifest = {
  slug: "autokey",
  summary: [
    "Autokey starts with a short primer.",
    "After the primer, the key is the plaintext itself, so the key does not repeat the way a Vigenère key does.",
    "This page shows why the repeat test fails on Autokey, and which attacks still work.",
  ],
  facts: {
    formulaGeneral: "C_i = (P_i + K_i) \\bmod 26",
    formulaDecrypt:
      "P_i = (C_i - K_i) \\bmod 26, with K_i = P_{i-k} after the primer",
    keyRule:
      "A primer of 1 to 12 letters. After the primer, the key is the plaintext itself",
    blockSize: "None: letter by letter",
    alphabet: "26 capital letters",
    inputRule:
      "Other characters are removed before encryption and do not move the key",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why the key stops repeating",
      body: "After the primer, the key is the plaintext itself, so the key repeats only where the plaintext repeats.",
    },
    {
      title: "Why the repeat test fails",
      body: "The repeat test needs repeats whose distances share a factor. Autokey gives few repeats, so the test has little to count.",
    },
  ],
  attacks: [],
};
