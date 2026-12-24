// Pseudocode for the simple substitution cipher, in both modes. Both modes use the same four line ids,
// so a step's highlight means the same thing in encrypt and in decrypt. Only the wording changes. The
// decrypt listing builds the inverse key first, and then looks each cipher letter up in it.

export const SUBSTITUTION_LISTING_ID = "substitution";

export interface ListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "init-key", code: "key ← the cipher letter for each of A to Z" },
  {
    id: "check-key",
    code: "for each character p of P: if p is not in A to Z, output p unchanged",
  },
  { id: "map", code: "  c ← key[p]" },
  { id: "emit", code: "  output c as a letter" },
];

const DECRYPT_LINES: readonly ListingLine[] = [
  {
    id: "init-key",
    code: "inv ← for each cipher letter c, the plaintext letter p with key[p] = c",
  },
  {
    id: "check-key",
    code: "for each character c of C: if c is not in A to Z, output c unchanged",
  },
  { id: "map", code: "  p ← inv[c]" },
  { id: "emit", code: "  output p as a letter" },
];

export function substitutionLines(
  mode: "encrypt" | "decrypt",
): readonly ListingLine[] {
  return mode === "encrypt" ? ENCRYPT_LINES : DECRYPT_LINES;
}
