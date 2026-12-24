// Pseudocode for the simple substitution cipher, as UI-SPEC gives it (Simple substitution, pseudocode
// listings). Encrypt has six lines. Decrypt has seven, because it builds the inverse key first, as its own
// visible line, and then reads each cipher letter through it. A line's id is what the trace highlights,
// so each mode names its own lookup line: "lookup" for encrypt and "unshift" for decrypt.

export const SUBSTITUTION_LISTING_ID = "substitution";

export interface ListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "loop", code: "for each character p of P:" },
  { id: "test", code: "  if p is not in A to Z:" },
  { id: "pass-output", code: "    output p unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "lookup", code: "  c ← key[p]" },
  { id: "emit", code: "  output c as a letter" },
];

const DECRYPT_LINES: readonly ListingLine[] = [
  {
    id: "inv-key",
    code: "inv ← for each cipher letter c, the plaintext letter p with key[p] = c",
  },
  { id: "loop", code: "for each character c of C:" },
  { id: "test", code: "  if c is not in A to Z:" },
  { id: "pass-output", code: "    output c unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "unshift", code: "  p ← inv[c]" },
  { id: "emit", code: "  output p as a letter" },
];

export function substitutionLines(
  mode: "encrypt" | "decrypt",
): readonly ListingLine[] {
  return mode === "encrypt" ? ENCRYPT_LINES : DECRYPT_LINES;
}
