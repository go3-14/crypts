// Registry of the Autokey worker jobs. The attack worker merges every attacks module by its `attacks`
// export, so the keys carry the folder prefix. Only the two jobs that run in the worker are here. The
// probable-word attack runs on the main thread and has no key.
import type { AttackRegistry } from "../../../attacks/types";
import { primerHillClimb, type PrimerHillClimbParams } from "./primerHillClimb";
import { perChainRun, type PerChainRunParams } from "./perChain";

export const AUTOKEY_ATTACKS: AttackRegistry = {
  "autokey/primer-hill-climb": (params) =>
    primerHillClimb(params as PrimerHillClimbParams),
  "autokey/per-chain-chi": (params) => perChainRun(params as PerChainRunParams),
};

// The worker reads this name, as every other attacks module exports it.
export const attacks: AttackRegistry = AUTOKEY_ATTACKS;
