// Registry entry for the columnar attacks. The attack worker reads this export through import.meta.glob, and the
// key must be unique across folders. The export is named attacks, as the substitution entry names it. The key is the algorithm slug and the attack name, as the rail fence and
// Playfair entries use them.
import type { AttackRegistry } from "../../../attacks/types";
import { columnarAnagramJob } from "./anagramSearch";

export const attacks: AttackRegistry = {
  "columnar-transposition/column-anagramming": (params) =>
    columnarAnagramJob(params),
};
