// The Enigma attack map rows, in table order: crib dragging, then the staged ciphertext-only search.
// Row ids are public anchors (attack-<id>, and demo-<id> for the live demo) and never change after release.
// The rows are static, so the map reads the same whatever text the learner enters.
import type { AttackMapRow } from "../../attacks/types";

export const ENIGMA_ATTACK_ROWS: readonly AttackMapRow[] = [
  {
    id: "crib-dragging",
    name: "Crib dragging, by hand",
    technique: { id: "crib-dragging", name: "Crib dragging" },
    needs: "Ciphertext and a word you expect in the message",
    exploits:
      "A letter never encrypts to itself, so a crib cannot sit where one of its letters matches the ciphertext letter above it",
    result: "The positions where the crib is still possible",
    complexity: "One comparison per crib letter at each position",
    cause: "misuse",
    causeNote: "a guessed word from the message",
    feasibility: "misuse-only",
    feasibilityNote: "Needs a guessed word from the message",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "staged-search",
    name: "Staged ciphertext-only search",
    technique: { id: "staged-search", name: "Staged ciphertext search" },
    needs: "Ciphertext and a way to score English letters",
    exploits:
      "The rotor order and start position are ranked by letter statistics with the rings assumed AAA, then the plugboard is climbed with up to 4 pairs",
    result:
      "Rotors, start position and up to 4 plugboard pairs, when the rings are AAA",
    complexity:
      "Stage 1: 1,054,560 candidates. Stage 2: 20 candidates, each climbed with 20 restarts",
    cause: "parameters",
    causeNote: "rings assumed at AAA and at most 4 pairs",
    feasibility: "toy-only",
    feasibilityNote: "Toy only: rings fixed at AAA and at most 4 pairs",
    demo: "live-below-limited",
    demoNote: "",
  },
];
