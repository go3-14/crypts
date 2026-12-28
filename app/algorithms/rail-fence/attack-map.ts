// The rail fence attack map: the one row the page shows and the source of its anchors. The rows come from
// RAIL_ATTACK_ROWS, so the manifest and the page read the same values.
import type { AttackMapRow } from "../../attacks/types";
import { RAIL_ATTACK_ROWS } from "./attack-rows";

export const RAIL_FENCE_ATTACK_MAP: readonly AttackMapRow[] = RAIL_ATTACK_ROWS;
