// The Hill attack map: two rows in table order, from UI-SPEC section Attack map rows. Row ids are part of the
// public anchors: attack-<id>, and demo-<id> for a live demo. The known-plaintext row is live below the map
// and its demo anchor is demo-known-plaintext. The brute-force row is text only and has no demo anchor.
import type { AttackMapRow } from "../../attacks/types";

export const HILL_ATTACK_ROWS: readonly AttackMapRow[] = [
  {
    id: "known-plaintext",
    name: "Solve the key from known blocks",
    technique: { id: "known-plaintext", name: "Known plaintext" },
    needs:
      "Known plaintext blocks and their ciphertext: two blocks for a 2 by 2 key, three for a 3 by 3 key, each block the size of the key",
    exploits:
      "The cipher is linear: C = K P mod 26. When the plaintext matrix has an inverse mod 26, K = C P-1 gives the whole key",
    exploitsParts: [
      "The cipher is linear: C = K P mod 26. When the plaintext matrix has an inverse mod 26, K = C P",
      { sup: "-1" },
      " gives the whole key",
    ],
    result: "The full key, or a refusal when no invertible key fits the blocks",
    complexity: "Constant time: one matrix inverse mod 26",
    cause: "algorithm",
    causeNote: "linear mapping",
    feasibility: "practical",
    feasibilityNote: "Practical with two known blocks",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "brute-force-2x2",
    name: "Brute force over 2 by 2 keys",
    technique: { id: "brute-force-keys", name: "Brute force over keys" },
    needs: "Ciphertext and a way to recognise plaintext",
    exploits:
      "Only 26 to the power 4 matrices exist, and only those with an inverse mod 26 can decrypt",
    result: "Full key",
    complexity: "26^4 keys, and only those with an inverse are tried",
    complexityParts: [
      "26",
      { sup: "4" },
      " keys, and only those with an inverse are tried",
    ],
    cause: "parameters",
    causeNote: "key of four numbers from 0 to 25",
    feasibility: "practical",
    feasibilityNote: "Practical: 26 to the power 4 keys",
    demo: "text-only",
    demoNote: "",
  },
];
