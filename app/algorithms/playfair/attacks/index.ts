// Registry of the Playfair attacks. The attack worker reads the `attacks` export through
// import.meta.glob. The keys carry the playfair/ prefix, so they stay unique across folders.
// The registry takes parameters from the message channel and rebuilds them, so a page can never
// pass the test-only budget override.
import type { AttackRegistry } from "../../../attacks/types";
import { playfairSearchJob, type PlayfairSearchParams } from "./searchJob";

export const PLAYFAIR_ATTACKS: AttackRegistry = {
  "playfair/quadgram-anneal": (params) => {
    const p = params as PlayfairSearchParams;
    return playfairSearchJob({
      ciphertext: p.ciphertext,
      seed: p.seed,
      binary: p.binary,
      meta: p.meta,
      scorer: "quadgram",
    });
  },
  "playfair/letter-pair-scoring": (params) => {
    const p = params as PlayfairSearchParams;
    return playfairSearchJob({
      ciphertext: p.ciphertext,
      seed: p.seed,
      scorer: "digram",
    });
  },
};

// The worker reads this name.
export const attacks = PLAYFAIR_ATTACKS;
