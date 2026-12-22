// The shape every algorithm page's manifest follows. The Overview section reads it, and the attack
// map reads its rows. Each algorithm folder owns its own manifest.
import type { AttackMapRow } from "../attacks/types";
import type { Status } from "../catalogue/types";

export interface AlgorithmFacts {
  // TeX for the general formula, and the decrypt formula shown below it.
  formulaGeneral: string;
  formulaDecrypt: string;
  keyRule: string;
  blockSize: string;
  alphabet: string;
  inputRule: string;
  securityStatus: Status;
  quantum: string;
}

export interface AlgorithmNote {
  title: string;
  body: string;
}

export interface AlgorithmManifest {
  slug: string;
  // Summary sentences, shown in order as one paragraph.
  summary: readonly string[];
  facts: AlgorithmFacts;
  notes: readonly AlgorithmNote[];
  attacks: readonly AttackMapRow[];
}
