// The attack index reads every page's attack map through import.meta.glob and takes the export whose name
// ends in _ATTACK_MAP (app/ui/attacks/AttackIndex.tsx). This file gives the Playfair rows that name.
export { PLAYFAIR_ATTACK_ROWS as PLAYFAIR_ATTACK_MAP } from "./attack-rows";
