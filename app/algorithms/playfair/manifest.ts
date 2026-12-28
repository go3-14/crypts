import type { AlgorithmManifest } from "../types";
import { PLAYFAIR_ATTACK_ROWS } from "./attack-rows";

// The Playfair page's manifest: the summary, the facts table, the two notes and the attack map rows.
// Name, family and status come from the catalogue entry, which this plan does not change. The catalogue
// entry stays unavailable until the page is complete.
export const PLAYFAIR_MANIFEST: AlgorithmManifest = {
  slug: "playfair",
  summary: [
    "Playfair encrypts letters in pairs, using a 5 by 5 square made from a keyword. It changes single letters into pairs, but the counts of pairs still show patterns.",
    "This page shows the square rules, a digram view of the ciphertext, and a quadgram search with its text length and time budget.",
  ],
  facts: {
    formulaGeneral:
      "Each pair is replaced by a pair from the square. The rule depends on the position of the two letters: the same row, the same column or a rectangle.",
    formulaDecrypt:
      "Decryption uses the same rules, with each letter moved the other way: one place left or up, or into the other letter's column.",
    keyRule:
      "A keyword fills the square, then the other letters in alphabet order: 25 letters, with J written as I",
    blockSize: "Pairs of letters",
    alphabet: "25 letters, with I and J sharing one cell",
    inputRule:
      "Letters only. A double letter inside a pair is split with X, and an odd last letter gets X",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "How the square is filled",
      body: "The keyword is written first, with repeated letters removed. The other letters follow in alphabet order. J is left out, because I and J share one cell, so J is written as I. A keyword may contain spaces, which are dropped.",
    },
    {
      title: "Why quadgrams score better than letter pairs",
      body: "A quadgram is a group of four letters. English uses some groups of four far more often than a pair model predicts, so a score over quadgrams tells a right square from a near miss better than a score over pairs. The page uses one fixed budget for both scorers, so their results can be compared.",
    },
  ],
  attacks: PLAYFAIR_ATTACK_ROWS,
};
