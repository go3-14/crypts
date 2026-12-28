// Registry of the Hill attacks. The worker reads this export through import.meta.glob. The known-plaintext
// solve has no entry: it runs on the main thread (knownPlaintext.ts). The entry takes parameters that arrived
// over the message channel and casts them to the matching type.
import type { AttackRegistry } from "../../../attacks/types";
import { hillBruteForce2x2, type HillBruteForceParams } from "./bruteForce2x2";

export const HILL_ATTACKS: AttackRegistry = {
  "hill/brute-force-keys": (params) =>
    hillBruteForce2x2(params as HillBruteForceParams),
};

export const attacks: AttackRegistry = HILL_ATTACKS;
