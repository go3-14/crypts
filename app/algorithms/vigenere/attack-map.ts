// The Vigenere attack map: six rows in table order. This is the single source for the rows on the
// page. The rows are static, so the map shows the same values whatever text the learner enters.
import type { AttackMapRow } from "../../attacks/types";

export const VIGENERE_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "kasiski",
    name: "Kasiski examination",
    needs: "Ciphertext with repeated sequences",
    exploits: "Repeats recur at distances that are multiples of the key length",
    result: "Candidate key lengths (evidence, with chance repeats)",
    complexity:
      "Linear in text length to find repeats, then distances per repeat",
    cause: "algorithm",
    causeNote: "repeating key",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-above",
    demoNote: "Live, above",
  },
  {
    id: "ioc-by-length",
    name: "Index of coincidence by key length",
    needs: "Ciphertext and a range of key lengths",
    exploits:
      "Each key column is a Caesar cipher, which keeps a language-like index of coincidence",
    result: "Ranked key lengths",
    complexity: "Linear in text length, per candidate length",
    cause: "algorithm",
    causeNote: "repeating key",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-above",
    demoNote: "Live, above",
  },
  {
    id: "column-frequency",
    name: "Per-column frequency analysis",
    needs: "Ciphertext and a key length",
    exploits:
      "Each column is one Caesar shift, so ranking shifts per column recovers each key letter",
    result: "Ranked key candidates, one letter per column",
    complexity: "26 candidates per column",
    cause: "algorithm",
    causeNote: "repeating key",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "Live, above by hand and below automatically",
  },
  {
    id: "known-plaintext",
    name: "Known plaintext",
    needs: "A known fragment of plaintext at a known position",
    exploits:
      "Subtracting known plaintext from ciphertext gives key letters directly",
    result: "Key letters covered; full key if every key position is covered",
    complexity: "Linear in fragment length",
    cause: "algorithm",
    causeNote: "linear key",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "Live, below",
  },
  {
    id: "brute-force",
    name: "Brute force over keys",
    needs: "Ciphertext and a way to recognise plaintext",
    exploits: "Key space is 26 to the power of m",
    result: "Full key",
    complexity: "26 to the power of m trials",
    cause: "parameters",
    causeNote: "short key",
    feasibility: "toy-only",
    feasibilityNote: "toy parameters only (short keys)",
    demo: "live-below-limited",
    demoNote: "Live, below, up to 5 letters; key count shown beyond that",
  },
  {
    id: "key-reuse",
    name: "Key reuse across messages",
    needs: "Two ciphertexts under the same key",
    exploits:
      "The key cancels when the ciphertexts are combined, so the plaintexts relate directly",
    result: "A relation between two messages",
    complexity: "Linear in message length",
    cause: "misuse",
    causeNote: "same key on two messages",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "text-only",
    demoNote: "Text only, linked to the planned one-time pad page",
  },
];

// The limits the reliability note quotes. They match the measured table in reliability.ts, which
// reads text shorter than the first and key lengths above the second as not measured.
export const VIGENERE_RELIABILITY_LIMITS = {
  shortestMeasured: 31,
  longestMeasuredKey: 12,
} as const;
