// Registry of the Vigenere attacks. The worker reads this export through import.meta.glob. Each entry
// takes parameters that arrived over the message channel and casts them to the matching type.
import type { AttackRegistry } from "../../../attacks/types";
import { ciphertextOnly, type CiphertextOnlyParams } from "./ciphertextOnly";
import { knownPlaintext, type KnownPlaintextParams } from "./knownPlaintext";
import { bruteForce, type BruteForceParams } from "./bruteForce";

export const attacks: AttackRegistry = {
  "vigenere/ciphertext-only": (params) =>
    ciphertextOnly(params as CiphertextOnlyParams),
  "vigenere/known-plaintext": (params) =>
    knownPlaintext(params as KnownPlaintextParams),
  "vigenere/brute-force": (params) => bruteForce(params as BruteForceParams),
};
