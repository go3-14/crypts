import type { SHARE_ALGORITHMS } from "./codec";

// One map from a share algorithm value to the page that owns it. The wrong-cipher banner
// reads it, so a link opened on the wrong page names the right page and links to it.
// The keys are the picklist values in codec.ts, checked by the tests.
export type ShareAlgorithm = (typeof SHARE_ALGORITHMS)[number];

export type CipherPage = {
  readonly name: string;
  readonly slug: string;
  readonly route: string;
};

export const CIPHER_PAGES: Readonly<Record<ShareAlgorithm, CipherPage>> = {
  aes: { name: "AES", slug: "aes", route: "/ciphers/aes" },
  vig: {
    name: "Vigenère cipher",
    slug: "vigenere",
    route: "/ciphers/vigenere",
  },
  caesar: { name: "Caesar cipher", slug: "caesar", route: "/ciphers/caesar" },
  atbash: { name: "Atbash cipher", slug: "atbash", route: "/ciphers/atbash" },
  affine: { name: "Affine cipher", slug: "affine", route: "/ciphers/affine" },
  subst: {
    name: "Simple substitution cipher",
    slug: "substitution",
    route: "/ciphers/substitution",
  },
  autokey: {
    name: "Autokey cipher",
    slug: "autokey",
    route: "/ciphers/autokey",
  },
  enigma: {
    name: "Enigma machine",
    slug: "enigma",
    route: "/ciphers/enigma",
  },
  playfair: {
    name: "Playfair cipher",
    slug: "playfair",
    route: "/ciphers/playfair",
  },
  hill: {
    name: "Hill cipher",
    slug: "hill",
    route: "/ciphers/hill",
  },
  rail: {
    name: "Rail fence cipher",
    slug: "rail-fence",
    route: "/ciphers/rail-fence",
  },
  columnar: {
    name: "Columnar transposition",
    slug: "columnar-transposition",
    route: "/ciphers/columnar-transposition",
  },
  otp: {
    name: "One-time pad",
    slug: "one-time-pad",
    route: "/ciphers/one-time-pad",
  },
  chacha: {
    name: "ChaCha20",
    slug: "chacha20",
    route: "/ciphers/chacha20",
  },
  rc4: {
    name: "RC4",
    slug: "rc4",
    route: "/ciphers/rc4",
  },
};
