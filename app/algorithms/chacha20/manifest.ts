import type { AlgorithmManifest } from "../types";

// The ChaCha20 page's manifest. The attack rows are in attack-map.ts and are not repeated here.
export const CHACHA_MANIFEST: AlgorithmManifest = {
  slug: "chacha20",
  summary: [
    "ChaCha20 stretches a 32-byte key into a long keystream and XORs it with the message.",
    "It mixes 16 words using only addition, XOR and rotation, which are fast on ordinary processors and take the same time for every key.",
    "Each message needs its own nonce. Use one twice with the same key, and both messages can be read.",
  ],
  facts: {
    formulaGeneral: "C = M \\oplus \\mathrm{ChaCha20}(key, counter, nonce)",
    formulaDecrypt: "M = C \\oplus \\mathrm{ChaCha20}(key, counter, nonce)",
    keyRule: "32 bytes of random key, and a 12-byte nonce used once per key",
    blockSize: "None for the message. The keystream is made 64 bytes at a time",
    alphabet: "All 256 byte values",
    inputRule: "Up to 256 bytes on this page, which is 4 blocks",
    securityStatus: "secure",
    quantum:
      "Not broken. Grover's search would take about 2^128 steps for a 256-bit key, which is still out of reach.",
  },
  notes: [
    {
      title: "Why the starting state is added at the end",
      body: "Each add, XOR and rotate can be undone. Without the last addition, anyone who knew 64 bytes of message and ciphertext could run the 20 rounds backwards and read the key from the starting state. The addition mixes in the secret words again, and no practical way to undo it is known.",
    },
    {
      title: "Two versions of the nonce",
      body: "This page follows RFC 8439, the version used in TLS: a 12-byte nonce and a 4-byte counter, so up to 256 GiB for each nonce. Daniel J. Bernstein's original design has an 8-byte nonce and an 8-byte counter. The rounds are the same.",
    },
    {
      title: "Why it is used with Poly1305",
      body: "ChaCha20 hides a message but does not show whether it was changed. Poly1305 computes a short tag from the ciphertext and a one-time key, and the receiver checks it before using the message. The pair is called ChaCha20-Poly1305.",
    },
  ],
  attacks: [],
};
