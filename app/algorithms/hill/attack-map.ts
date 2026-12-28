// The Hill attack map: the rows on the page and in the attack index. The rows are static, so the map shows the
// same values whatever text the learner enters. Row ids are part of the public anchors (attack-<id>, and
// demo-<id> for the live known-plaintext solve, which is the one live demo).
import type { AttackMapRow } from "../../attacks/types";
import { HILL_ATTACK_ROWS } from "./attack-rows";

export const HILL_ATTACK_MAP: readonly AttackMapRow[] = HILL_ATTACK_ROWS;
