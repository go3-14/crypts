// The AES rows of the attack map (UI spec, How it breaks, AES attack map). The columns are the same
// as on every page. No work figure appears here: a published attack's work needs a cited source (D-31).
// The 2^128 in the full-cipher row is the size of the key space, not the work of an attack.
import type { AttackMapRow } from "../../attacks/types";

export const AES_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "square-4",
    name: "Square attack, 4 rounds",
    technique: {
      id: "square-balanced-sums",
      name: "Square attack on balanced sums",
    },
    needs:
      "Chosen plaintexts, 513 for AES-128 (two sets and a check block), and encryption under the key",
    exploits:
      "Balanced sums: after three full rounds, the XOR of one byte over all 256 values is 00 for every byte",
    result: "Recovers the key of the 4-round cut of the cipher",
    complexity:
      "Chosen plaintexts and per-byte key guesses. Browser time is shown in the runner",
    cause: "parameters",
    causeNote: "4 rounds",
    feasibility: "toy-only",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "Live, below",
  },
  {
    id: "full-key",
    name: "Full AES key recovery",
    technique: { id: "full-key-recovery", name: "Full key recovery" },
    needs: "Ciphertext and plaintext pairs, and a way to check a key",
    exploits: "No practical weakness known in the full cipher",
    result: "No key recovered",
    complexity: "2^128 keys for exhaustive search, the size of the key space",
    complexityParts: [
      "2",
      { sup: "128" },
      " keys for exhaustive search, the size of the key space",
    ],
    cause: "none-known",
    causeNote: "",
    feasibility: "none-known",
    feasibilityNote: "",
    demo: "text-only",
    demoNote: "Text only",
  },
  {
    id: "timing-cache",
    name: "Table-lookup timing (cache)",
    technique: { id: "table-timing", name: "Table-lookup timing" },
    needs:
      "Timing or cache observation on the same machine, and a table-based implementation",
    exploits: "Secret-dependent table lookups touch different cache lines",
    result: "Key bytes can leak in some implementations",
    complexity: "Depends on the implementation and the measurement",
    cause: "implementation",
    causeNote: "",
    feasibility: "practical",
    feasibilityNote: "on some implementations",
    demo: "simulated-below",
    demoNote: "Simulated, below",
  },
];
