import type { AlgorithmManifest } from "../types";
import { VIGENERE_ATTACK_MAP } from "./attack-map";

// The Vigenère page's manifest: the summary, the facts table, the two notes and the attack map.
export const VIGENERE_MANIFEST: AlgorithmManifest = {
  slug: "vigenere",
  summary: [
    "Vigenère encrypts each letter with a Caesar shift.",
    "The shift comes from a keyword that repeats along the text, so letters that are a key length apart share a shift.",
    "That repetition is the weakness: it leaves statistical traces that reveal the key length and then each shift.",
  ],
  facts: {
    formulaGeneral: "C_i = (P_i + K_{i \\bmod m}) \\bmod 26",
    formulaDecrypt: "P_i = (C_i - K_{i \\bmod m}) \\bmod 26",
    keyRule: "A keyword of m letters, m from 1 upward",
    blockSize: "None: letter by letter, A to Z only",
    alphabet: "26 capital letters",
    inputRule:
      "Other characters pass through unchanged and do not advance the key",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Index of coincidence",
      body: "The index of coincidence is the chance that two letters picked at random from a text are the same letter. English is about 0.067 and random text about 0.038. A key of length m splits the text into m Caesar columns, and their average index moves towards English when m is the true length.",
    },
    {
      title: "Kasiski examination",
      body: "Find repeated sequences and measure the distances between them. Repeats are often spaced by a multiple of the key length. Some repeats are chance, so distances are evidence, not a result.",
    },
  ],
  attacks: VIGENERE_ATTACK_MAP,
};
