// The Caesar attack map: three rows in table order. This is the single source for the rows on the page
// and for the manifest. The rows are static, so the map shows the same values whatever text the learner
// enters. Row ids are part of the public anchors: attack-<id>, and demo-<id> for a live demo.
import type { AttackMapRow } from "../../attacks/types";

export const CAESAR_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "brute-force",
    name: "Brute force over 26 shifts",
    technique: { id: "brute-force-keys", name: "Brute force over keys" },
    needs: "Ciphertext and a way to recognise plaintext",
    exploits: "The key has 26 values, so every shift can be tried",
    result: "Full key",
    complexity: "26 trials, each scored over the whole text",
    cause: "parameters",
    causeNote: "key of 26 values",
    feasibility: "practical",
    feasibilityNote: "Practical: 26 keys",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "frequency",
    name: "Letter frequency analysis",
    technique: { id: "frequency-analysis", name: "Letter frequency analysis" },
    needs: "Ciphertext and English letter frequencies",
    exploits:
      "Each letter keeps its frequency, so the shift that fits English best is the key",
    result: "Ranked shifts",
    complexity: "26 fits, each over the 26 letters",
    cause: "algorithm",
    causeNote: "single fixed shift",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "known-plaintext",
    name: "Known plaintext",
    technique: { id: "known-plaintext", name: "Known plaintext" },
    needs: "One known letter pair",
    exploits: "Shifting one letter reveals the shift for every letter",
    result: "Full key",
    complexity: "One subtraction",
    cause: "algorithm",
    causeNote: "single fixed shift",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "text-only",
    demoNote: "Text only. One known letter gives the whole key.",
  },
];
