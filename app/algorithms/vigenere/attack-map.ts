// The Vigenere attack map: six rows in table order. This is the single source for the rows on the
// page. The rows are static, so the map shows the same values whatever text the learner enters.
import type { AttackMapRow } from "../../attacks/types";

export const VIGENERE_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "kasiski",
    name: "Kasiski examination",
    technique: { id: "kasiski", name: "Repeated sequences (Kasiski)" },
    needs: "Ciphertext with repeated sequences",
    exploits: "Repeats recur at distances that are multiples of the key length",
    result: "Candidate key lengths (evidence, with chance repeats)",
    complexity:
      "O(n) to index repeats of a fixed length. One pass over the text; very repetitive text can cost O(n²) in the extension step.",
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
    technique: {
      id: "ioc-by-length",
      name: "Index of coincidence by key length",
    },
    needs: "Ciphertext and a range of key lengths",
    exploits:
      "Each key column is a Caesar cipher, which keeps a language-like index of coincidence",
    result: "Ranked key lengths",
    complexity:
      "O(n) per key length, O(20n) over the 20 lengths tried. One pass over the text for each length.",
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
    technique: { id: "frequency-analysis", name: "Letter frequency analysis" },
    needs: "Ciphertext and a key length",
    exploits:
      "Each column is one Caesar shift, so ranking shifts per column recovers each key letter",
    result: "Ranked key candidates, one letter per column",
    complexity:
      "O(n + 26 × 26 × m). 26 shifts tried per column, each scored against English.",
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
    technique: { id: "known-plaintext", name: "Known plaintext" },
    needs: "A known fragment of plaintext at a known position",
    exploits:
      "Subtracting known plaintext from ciphertext gives key letters directly",
    result: "Key letters covered; full key if every key position is covered",
    complexity:
      "O(L), where L is the length of the known text. One pass over the known text.",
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
    technique: { id: "brute-force-keys", name: "Brute force over keys" },
    needs: "Ciphertext and a way to recognise plaintext",
    exploits:
      "A key of m letters has 26 to the power of m values, so a short key can be found by trying them all",
    result: "Full key",
    complexity: "O(26^m × n). Every key is scored over the whole text.",
    cause: "parameters",
    causeNote: "short key",
    feasibility: "toy-only",
    feasibilityNote: "Toy parameters only (short keys)",
    demo: "live-below-limited",
    demoNote: "Live, below, up to 5 letters; key count shown beyond that",
  },
  {
    id: "key-reuse",
    name: "Key reuse across messages",
    technique: { id: "key-reuse", name: "Key reuse" },
    needs: "Two ciphertexts under the same key",
    exploits:
      "The key cancels when the ciphertexts are combined, so the plaintexts relate directly",
    result: "A relation between two messages",
    complexity: "O(n). One subtraction per letter of the two ciphertexts.",
    cause: "misuse",
    causeNote: "same key on two messages",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "text-only",
    demoNote:
      "Text only. The page explains the attack and links to its planned page.",
    demoLink: { to: "/ciphers/one-time-pad", label: "One-time pad page" },
  },
];

// The limits the reliability note quotes. They match the measured table in reliability.ts, which
// reads text shorter than the first and key lengths above the second as not measured.
export const VIGENERE_RELIABILITY_LIMITS = {
  shortestMeasured: 31,
  longestMeasuredKey: 12,
} as const;
