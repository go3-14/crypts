// The ChaCha20 attack map. Row ids are public anchors: attack-<id>, and demo-<id> for a live demo.
import type { AttackMapRow } from "../../attacks/types";

export const CHACHA_ATTACK_MAP: readonly AttackMapRow[] = [
  {
    id: "nonce-reuse",
    name: "Read two messages under one nonce",
    technique: { id: "key-reuse", name: "Key reuse" },
    needs: "Two ciphertexts with the same key and nonce, and a word to guess",
    exploits:
      "The same key and nonce give the same keystream, and it cancels when the ciphertexts are combined",
    result: "Both messages, piece by piece. The key stays secret",
    complexity: "One XOR per byte, then guessing by hand",
    cause: "misuse",
    causeNote: "same nonce on two messages",
    feasibility: "misuse-only",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "bit-flipping",
    name: "Change a message without reading it",
    technique: { id: "bit-flipping", name: "Bit flipping" },
    needs: "The chance to change the ciphertext on its way",
    exploits:
      "Flipping a ciphertext bit flips the same bit of the message, and ChaCha20 alone does not detect it",
    result: "A changed message, if the attacker knows part of the original",
    complexity: "One XOR per changed byte",
    cause: "misuse",
    causeNote: "used without an authenticator such as Poly1305",
    feasibility: "misuse-only",
    feasibilityNote: "",
    demo: "live-below",
    demoNote: "",
  },
  {
    id: "full-key",
    name: "Recover the key",
    technique: { id: "full-key-recovery", name: "Full key recovery" },
    needs: "Known messages with their ciphertexts",
    exploits:
      "No weakness known in all 20 rounds. Published attacks reach 7.5 rounds, and none is practical",
    result: "No key recovered",
    complexity: "2^256 keys for exhaustive search",
    complexityParts: ["2", { sup: "256" }, " keys for exhaustive search"],
    cause: "none-known",
    causeNote: "",
    feasibility: "none-known",
    feasibilityNote: "",
    demo: "text-only",
    demoNote: "",
  },
];
