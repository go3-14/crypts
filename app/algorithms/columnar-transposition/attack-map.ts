// The columnar attack map. It is the single row set in attack-rows.ts, read by the page and the manifest.
// Row ids are part of the public anchors: attack-<id>, and demo-<id> for a live demo.
import { COLUMNAR_ATTACK_ROWS } from "./attack-rows";
import type { AttackMapRow } from "../../attacks/types";

export const COLUMNAR_ATTACK_MAP: readonly AttackMapRow[] =
  COLUMNAR_ATTACK_ROWS;
