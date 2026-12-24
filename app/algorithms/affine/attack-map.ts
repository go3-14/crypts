// The affine attack map: three rows in table order. This is the single source for the rows on the page and
// for the manifest. The rows are static, so the map shows the same values whatever text the learner enters.
// Row ids are part of the public anchors: attack-<id>, and demo-<id> for a live demo. The known-plaintext
// row is live: its demo is the two-pair solve below the map.
import type { AttackMapRow } from "../../attacks/types";

export const AFFINE_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "brute-force",
    name: "Brute force over 312 keys",
    technique: { id: "brute-force-keys", name: "Brute force over keys" },
    needs: "Ciphertext and a way to recognise plaintext",
    exploits: "Only 312 valid keys, so every key can be tried",
    result: "Full key",
    complexity: "312 trials, each scored over the whole text",
    cause: "parameters",
    causeNote: "key of 312 values",
    feasibility: "practical",
    feasibilityNote: "Practical: 312 keys",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "frequency",
    name: "Letter frequency analysis",
    technique: { id: "frequency-analysis", name: "Letter frequency analysis" },
    needs: "Ciphertext and English letter frequencies",
    exploits: "The mapping relabels letters, so the frequency pattern survives",
    result: "Ranked keys",
    complexity: "Over the 312 keys",
    cause: "algorithm",
    causeNote: "single fixed mapping",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-above",
    demoNote: "",
  },
  {
    id: "known-plaintext",
    name: "Solve from two known letter pairs",
    technique: { id: "known-plaintext", name: "Known plaintext" },
    needs:
      "Two known letter pairs, for example I becomes W and T becomes Z in the working example",
    exploits:
      "Two equations in a and b, solved mod 26. A difference that shares a factor with 26 gives no solution or several, and only a valid a makes a key.",
    result: "Keys that fit both pairs, or none",
    complexity: "Constant time, 26 by 26 checks",
    cause: "algorithm",
    causeNote: "linear mapping",
    feasibility: "practical",
    feasibilityNote:
      "Practical, with no solution or several solutions possible",
    demo: "live-below",
    demoNote: "",
  },
];
