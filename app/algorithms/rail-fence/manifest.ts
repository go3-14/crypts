import type { AlgorithmManifest } from "../types";
import { RAIL_ATTACK_ROWS } from "./attack-rows";

// The rail fence page's manifest: the summary, the facts table and the attack map. Name, family and status
// come from the catalogue entry (slug rail-fence, family Polygraphic and transposition), which this plan does
// not change, so the entry stays unavailable until the page ships. The two notes ("Why the letters do not
// change" and "Why the zigzag has empty cells") and the page sections belong to plan 04-43.
export const RAIL_MANIFEST: AlgorithmManifest = {
  slug: "rail-fence",
  summary: [
    "The rail fence writes the letters down a zigzag of rails, then reads the rails one after another. It moves letters without changing them, so the letter counts stay the same. This page shows the zigzag, the unchanged letter chart, and the rail counts you try by hand before the ranking.",
  ],
  facts: {
    // Words, not TeX: the page shows this as body text in the facts list.
    formulaGeneral:
      "Write the letters down the rails in a zigzag. Read the rails one after another.",
    formulaDecrypt:
      "\\text{Write the letters back down the rails in the same order, then read the zigzag.}",
    keyRule: "The number of rails, 2 to 10",
    blockSize: "None",
    alphabet: "26 capital letters",
    inputRule: "Letters only; other characters are removed",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why the letters do not change",
      body: "The rail fence only moves each letter to a new place. It never swaps one letter for another, so the ciphertext has the same letters as the message, with the same counts. A chart of letter counts therefore shows nothing about the rails. Trying each rail count, by hand or in a search, is what finds the key.",
    },
    {
      title: "Why the zigzag has empty cells",
      body: "The zigzag has one row per rail and one column per letter. Each letter sits on exactly one rail, so every other cell in its column is empty. An empty cell is a spot on a rail where no letter is written. Empty cells are not letters, and they are never read out.",
    },
  ],
  attacks: RAIL_ATTACK_ROWS,
};
