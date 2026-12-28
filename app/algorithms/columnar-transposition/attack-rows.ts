// The columnar attack map rows. This is the single source for the row on the page and its attack index
// entry. Row ids are part of the public anchors: attack-<id>, and demo-<id> for a live demo. The row is
// copied from the UI-SPEC attack map rows (Columnar, column anagramming, algorithm, practical, live below
// with limits).
import type { AttackMapRow } from "../../attacks/types";

export const COLUMNAR_ATTACK_ROWS: readonly AttackMapRow[] = [
  {
    id: "anagram-columns",
    name: "Anagram the columns",
    technique: { id: "column-anagramming", name: "Column anagramming" },
    needs: "Ciphertext, and a way to recognise English",
    exploits:
      "Each column keeps its letters together, so the columns can be moved into an order until the text reads as English",
    result: "The width and the column order",
    complexity:
      "Every column order at the widths the search enumerates in full, and a restart climb at the wider widths",
    cause: "algorithm",
    causeNote: "letters move in whole columns",
    feasibility: "practical",
    feasibilityNote:
      "Practical for short texts and widths. The search can miss the order, so its rate is measured",
    demo: "live-below-limited",
    demoNote:
      "A search over the widths and orders, with a reliability note for the length tested. Its rates come from the measured file",
  },
];
