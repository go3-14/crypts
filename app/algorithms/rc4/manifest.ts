import type { AlgorithmManifest } from "../types";

// The RC4 page's manifest. The attack rows are in attack-map.ts and are not repeated here.
export const RC4_MANIFEST: AlgorithmManifest = {
  slug: "rc4",
  summary: [
    "RC4 keeps the 256 byte values in a shuffled list and swaps two of them for each keystream byte.",
    "The key sets the first shuffle. The keystream is then XORed with the message.",
    "The shuffle leaves patterns in the output, and with enough ciphertexts those patterns show parts of the message.",
  ],
  facts: {
    formulaGeneral: "C = M \\oplus \\mathrm{RC4}(key)",
    formulaDecrypt: "M = C \\oplus \\mathrm{RC4}(key)",
    keyRule: "1 to 256 bytes. RC4 has no nonce, so each key is for one message",
    blockSize: "None. The keystream is made one byte at a time",
    alphabet: "All 256 byte values",
    inputRule: "Up to 256 bytes on this page",
    securityStatus: "broken",
    quantum:
      "Not relevant in practice. RC4 is already broken by ordinary computers.",
  },
  notes: [
    {
      title: "Why the second byte is often 0",
      body: "Suppose that after the key schedule S[2] is 0 and S[1] is not 2. The first step moves S[1] to some place x and leaves j at x. In the second step S[2] is 0, so j stays at x, and the swap puts x in S[2] and 0 in S[x]. The sum is x, so the output is S[x], which is 0. This happens for about 1 key in 256. The other keys give 0 about 1 time in 256 as well, so together 0 comes up about twice as often as it should.",
    },
    {
      title: "Why not throw away the first bytes",
      body: "Dropping the start of the keystream removes the strongest patterns, and some systems did that. Weaker patterns continue along the whole keystream, so it is not a full repair. RFC 7465 has banned RC4 in TLS since 2015. Use ChaCha20 or AES-GCM instead.",
    },
    {
      title: "The 16-value version",
      body: "It runs the same steps on 16 values, so the whole state fits on screen. Each byte of the key and message is read as its two hex digits. It is for learning only, and nobody uses it. A key longer than 8 bytes has more than 16 digits, and only the first 16 are used there.",
    },
  ],
  attacks: [],
};
