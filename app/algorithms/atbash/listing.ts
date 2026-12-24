// Pseudocode for Atbash, in both modes. The ids and wording follow the approved UI-SPEC Atbash listings.
// Encrypt and decrypt use the same ids, so a step's highlight means the same thing in both modes. Only the
// direction of the letters changes in the text of each line.

export const ATBASH_LISTING_ID = "atbash";

export interface AtbashListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly AtbashListingLine[] = [
  { id: "loop", code: "for each character p of P:" },
  { id: "test", code: "  if p is not in A to Z:" },
  { id: "pass-output", code: "    output p unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "reflect", code: "  c ← 25 - p" },
  { id: "emit", code: "  output c as a letter" },
];

const DECRYPT_LINES: readonly AtbashListingLine[] = [
  { id: "loop", code: "for each character c of C:" },
  { id: "test", code: "  if c is not in A to Z:" },
  { id: "pass-output", code: "    output c unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "reflect", code: "  p ← 25 - c" },
  { id: "emit", code: "  output p as a letter" },
];

export function atbashLines(
  mode: "encrypt" | "decrypt",
): readonly AtbashListingLine[] {
  return mode === "encrypt" ? ENCRYPT_LINES : DECRYPT_LINES;
}
