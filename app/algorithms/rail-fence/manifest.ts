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
    formulaGeneral:
      "\\text{Write the letters down the rails in a zigzag. Read the rails one after another.}",
    formulaDecrypt: "",
    keyRule: "The number of rails, 2 to 10",
    blockSize: "None",
    alphabet: "26 capital letters",
    inputRule: "Letters only; other characters are removed",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [],
  attacks: RAIL_ATTACK_ROWS,
};
