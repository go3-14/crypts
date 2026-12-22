// Pseudocode for the Vigenere cipher, in both modes. Both modes use the same ten line
// ids, so a step's highlight means the same thing in encrypt and in decrypt.
//
// The UI contract used the id "pass" for two lines. It is split here into pass-output
// and pass-continue, so every line id is unique.

export const VIGENERE_LISTING_ID = "vigenere";

export interface ListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "init-m", code: "m ← length of key K" },
  { id: "init-j", code: "j ← 0" },
  { id: "loop", code: "for each character p of P:" },
  { id: "test", code: "  if p is not in A to Z:" },
  { id: "pass-output", code: "    output p unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "key", code: "  k ← K[j mod m] as a number 0 to 25" },
  { id: "shift", code: "  c ← (p + k) mod 26" },
  { id: "emit", code: "  output c as a letter" },
  { id: "advance", code: "  j ← j + 1" },
];

const DECRYPT_LINES: readonly ListingLine[] = [
  { id: "init-m", code: "m ← length of key K" },
  { id: "init-j", code: "j ← 0" },
  { id: "loop", code: "for each character c of C:" },
  { id: "test", code: "  if c is not in A to Z:" },
  { id: "pass-output", code: "    output c unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "key", code: "  k ← K[j mod m] as a number 0 to 25" },
  { id: "shift", code: "  p ← (c - k) mod 26" },
  { id: "emit", code: "  output p as a letter" },
  { id: "advance", code: "  j ← j + 1" },
];

export function vigenereLines(
  mode: "encrypt" | "decrypt",
): readonly ListingLine[] {
  return mode === "encrypt" ? ENCRYPT_LINES : DECRYPT_LINES;
}
