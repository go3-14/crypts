// Registry of the affine attacks. The worker reads this export through import.meta.glob, so the entry
// below is the only edit the worker needs. The entry takes parameters that arrived over the message
// channel and casts them to the matching type.
import type { AttackRegistry } from "../../../attacks/types";
import { affineBruteForce, type AffineBruteForceParams } from "./bruteForce";

export const attacks: AttackRegistry = {
  "affine/brute-force": (params) =>
    affineBruteForce(params as AffineBruteForceParams),
};
