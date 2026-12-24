// The Atbash attack map: two rows in table order. This is the single source for the rows on the page. Atbash
// has no key and no practice ciphertext, so the break is recognition and the frequency analysis that any
// fixed substitution allows. Its break reads the text in the input, and no success rate is written for it.
// Row ids are part of the public anchors: attack-<id>, and demo-<id> for a live demo. The frequency row is
// live: its demo is the letter charts under What it leaks.
import type { AttackMapRow } from "../../attacks/types";

export const ATBASH_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "mirror",
    name: "Recognise the mirror",
    technique: {
      id: "recognition",
      name: "Recognise the cipher from its pattern",
    },
    needs: "Ciphertext and some familiarity with the alphabet",
    exploits: "The mapping is fixed, so one look at the mirror reads the text",
    result: "The plaintext",
    complexity: "One reading",
    cause: "algorithm",
    causeNote: "fixed mirror, no key",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "text-only",
    demoNote: "Text only. The picture above shows the mirror.",
  },
  {
    id: "frequency",
    name: "Letter frequency analysis",
    technique: { id: "frequency-analysis", name: "Letter frequency analysis" },
    needs: "Ciphertext and English letter frequencies",
    exploits: "The mirror keeps frequencies, so the letters rank as in English",
    result: "The plaintext, by matching ranks",
    complexity: "One count of the text",
    cause: "algorithm",
    causeNote: "fixed substitution",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-above",
    demoNote: "",
  },
];
