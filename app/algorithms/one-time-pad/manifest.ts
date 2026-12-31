import type { AlgorithmManifest } from "../types";

// The one-time pad page's manifest. The attack rows are in attack-map.ts and are not repeated here.
export const OTP_MANIFEST: AlgorithmManifest = {
  slug: "one-time-pad",
  summary: [
    "The one-time pad XORs each byte of a message with a byte of a random pad that is just as long.",
    "Used correctly, the ciphertext shows only how long the message is, no matter how much computing power an attacker has.",
    "Use the same pad twice, and both messages can be read.",
  ],
  facts: {
    formulaGeneral: "C_i = M_i \\oplus K_i",
    formulaDecrypt: "M_i = C_i \\oplus K_i",
    keyRule:
      "A random pad at least as long as the message, kept secret and used once",
    blockSize: "None: byte by byte",
    alphabet: "All 256 byte values",
    inputRule: "Up to 256 bytes on this page",
    securityStatus: "secure",
    quantum:
      "Not affected. The proof sets no limit on the attacker's computer.",
  },
  notes: [
    {
      title: "Why the proof works",
      body: "For any ciphertext and any message of the same length, exactly one pad joins them. When every pad is equally likely, the ciphertext fits every message equally well, so it adds nothing to what the attacker already knew. Claude Shannon published the proof in 1949.",
    },
    {
      title: "Why it is rarely used",
      body: "The pad is as long as everything you will ever send, and it must reach the other person in secret first. Stream ciphers such as ChaCha20 stretch a short key into a long keystream instead. They give up the proof to get a key that is easy to share.",
    },
    {
      title: "When pads were used twice",
      body: "In the 1940s some Soviet messages were encrypted with pad pages that had been printed twice. In a project later called Venona, American and British codebreakers used the repeats to read part of the traffic.",
    },
  ],
  attacks: [],
};
