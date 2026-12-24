// Pseudocode for the affine cipher, in both modes. The ids and wording follow the approved UI-SPEC
// affine listing. Encrypt and decrypt share the ids for the loop, the test and the pass-through
// lines, so a step's highlight means the same thing in both modes. Decrypt adds inv-a and unshift.

export const AFFINE_LISTING_ID = "affine";

export interface ListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "check-a", code: "check a has no common factor with 26" },
  { id: "loop", code: "for each character p of P:" },
  { id: "test", code: "  if p is not in A to Z:" },
  { id: "pass-output", code: "    output p unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "shift", code: "  c ← (a * p + b) mod 26" },
  { id: "emit", code: "  output c as a letter" },
];

const DECRYPT_LINES: readonly ListingLine[] = [
  { id: "check-a", code: "check a has no common factor with 26" },
  { id: "inv-a", code: "inv-a ← the inverse of a mod 26" },
  { id: "loop", code: "for each character c of C:" },
  { id: "test", code: "  if c is not in A to Z:" },
  { id: "pass-output", code: "    output c unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "unshift", code: "  p ← inv-a * (c - b) mod 26" },
  { id: "emit", code: "  output p as a letter" },
];

export function affineLines(
  mode: "encrypt" | "decrypt",
): readonly ListingLine[] {
  return mode === "encrypt" ? ENCRYPT_LINES : DECRYPT_LINES;
}
