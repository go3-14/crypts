// The Playfair attack map rows, in table order. Both rows run live below the map, because the break offers
// both scorers in one panel. The row ids are public anchors
// (attack-<id>, and demo-<id> for a live demo), so they do not change after release.
import type { AttackMapRow } from "../../attacks/types";

export const PLAYFAIR_ATTACK_ROWS: readonly AttackMapRow[] = [
  {
    id: "quadgram-anneal",
    name: "Quadgram annealing",
    technique: { id: "quadgram-anneal", name: "Quadgram annealing" },
    needs: "Ciphertext and a table of English quadgrams",
    exploits:
      "A square is scored by how English its decryption looks, and a search keeps the best one",
    result: "A square that decrypts the text, or a near miss",
    complexity: "A fixed number of annealing steps for each text length",
    cause: "algorithm",
    causeNote: "One square fixes every pair, so the search space is small",
    feasibility: "practical",
    feasibilityNote: "Practical at the measured text lengths",
    demo: "live-below",
    demoNote: "The search runs on this page, below the map.",
  },
  {
    id: "pair-scoring",
    name: "Letter-pair scoring",
    technique: { id: "letter-pair-scoring", name: "Letter-pair scoring" },
    needs: "Ciphertext and English letter-pair frequencies",
    exploits:
      "A square is scored on its pairs only, so a near miss can score as well as the key",
    result: "The squares ranked by how English their letter pairs look",
    complexity: "The same fixed number of steps as quadgram annealing",
    cause: "algorithm",
    causeNote: "One square fixes every pair, so the search space is small",
    feasibility: "practical",
    feasibilityNote: "Practical at the measured text lengths",
    demo: "live-below",
    demoNote: "The search runs on this page, below the map.",
  },
];
