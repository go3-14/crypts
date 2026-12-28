// The rail fence attack map: one row, copied from UI-SPEC section "Attack map rows and public anchors". Row ids
// are public anchors (attack-<id>, and demo-<id> for the live demo) and never change after release.
import type { AttackMapRow } from "../../attacks/types";

export const RAIL_ATTACK_ROWS: readonly AttackMapRow[] = [
  {
    id: "brute-force-rails",
    name: "Brute force over rail counts",
    technique: { id: "brute-force-keys", name: "Brute force over keys" },
    needs: "Ciphertext and a score for English letter sequences",
    exploits: "Only nine rail counts, so every count can be tried",
    result: "Ranked rail counts",
    complexity: "Nine trials, each scored over the whole text",
    cause: "parameters",
    causeNote: "a count from 2 to 10",
    feasibility: "practical",
    feasibilityNote: "Practical: nine counts",
    demo: "live-below",
    demoNote: "",
  },
];
