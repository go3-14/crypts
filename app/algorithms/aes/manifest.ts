// The AES page's manifest: the summary, the facts, the notes and the attack map. The Overview reads
// it, and the How it breaks section reads the attack rows. Copy follows the Copywriting Contract of the
// UI spec, and no sentence here contains an em dash or an en dash.
import type { AlgorithmManifest } from "../types";
import { AES_ATTACK_MAP } from "./attack-map";

export const AES_MANIFEST: AlgorithmManifest = {
  slug: "aes",
  summary: [
    "AES encrypts one 16-byte block at a time with a 128, 192 or 256-bit key. Each round applies SubBytes, ShiftRows, MixColumns and AddRoundKey, and the key schedule expands the key into one round key for each round. This page shows one block, round by round, so every value can be checked against FIPS 197.",
  ],
  facts: {
    formulaGeneral: "C = \\mathrm{AES}_K(P)",
    formulaDecrypt: "P = \\mathrm{AES}_K^{-1}(C)",
    keyRule:
      "128, 192 or 256 bits: 16, 24 or 32 bytes, with exactly that many bytes. No padding.",
    blockSize: "128 bits (16 bytes)",
    alphabet: "Bytes, typed as text, hex, binary or Base64",
    inputRule:
      "One 16-byte block. Shorter input is padded with zero bytes shown as filler, and longer input is rejected",
    securityStatus: "secure",
    quantum:
      "No marker. Grover's search needs about 2^64 evaluations to search a 128-bit key (Grover, 1996), so the 256-bit key is the safer choice when that matters.",
  },
  notes: [
    {
      title: "Standard",
      body: "FIPS 197 (2001), with the 2023 update",
    },
    {
      title: "Rounds",
      body: "10, 12 or 14 rounds. SubBytes, ShiftRows, MixColumns and AddRoundKey, and the last round has no MixColumns.",
    },
  ],
  attacks: AES_ATTACK_MAP,
};
