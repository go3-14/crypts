// The simple substitution attack map: three rows in table order (plan 03-25, UI-SPEC "Substitution page"). This is
// the single source for the rows on the page. The rows are static, so the map shows the same values whatever text
// the learner enters. Row ids are part of the public anchors: attack-<id>, and demo-<id> for a live demo. There is
// no brute-force row (Choice C54). The page's note explains why. No row states a number.
import type { AttackMapRow } from "../../attacks/types";

export const SUBSTITUTION_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "frequency",
    name: "Letter frequency and pair hints by hand",
    technique: { id: "frequency-analysis", name: "Letter frequency analysis" },
    needs: "Ciphertext and English letter and pair frequencies",
    exploits:
      "Common letters and common pairs match common cipher letters and pairs",
    result: "A partial or full key, guessed by hand",
    complexity: "Linear in the text, then the learner's guesses",
    cause: "algorithm",
    causeNote: "fixed substitution",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "Live, below. The hand board.",
  },
  {
    id: "language-score-search",
    name: "Hill climbing on a language score",
    technique: {
      id: "language-score-search",
      name: "Language score search",
    },
    needs: "Ciphertext of enough length, and a score for English text",
    exploits:
      "Swaps that raise the English score lead to the key, with restarts to escape local peaks",
    result: "A key, ranked by score",
    complexity:
      "Per swap: one decryption and one score, over many swaps and restarts",
    cause: "algorithm",
    causeNote: "fixed substitution",
    feasibility: "practical",
    feasibilityNote:
      "Practical for texts long enough, see the reliability note",
    demo: "live-below",
    demoNote: "Live, below. The search.",
  },
  {
    id: "known-plaintext",
    name: "Known plaintext",
    technique: { id: "known-plaintext", name: "Known plaintext" },
    needs: "Some plaintext letters and their cipher letters",
    exploits: "Each known pair fixes one letter of the key",
    result: "The letters covered",
    complexity: "One lookup per pair",
    cause: "algorithm",
    causeNote: "fixed substitution",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "text-only",
    demoNote:
      "Text only. The hand board takes known letters as locked guesses.",
  },
];
