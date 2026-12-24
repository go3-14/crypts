// Pseudocode for the Caesar cipher, in both modes. Both modes use the same seven line ids, so a
// step's highlight means the same thing in encrypt and in decrypt. Only the line that moves the
// letter changes its wording (UI-SPEC, Caesar pseudocode).

export const CAESAR_LISTING_ID = "caesar";

export interface ListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "init-k", code: "k ← shift, 0 to 25" },
  { id: "loop", code: "for each character p of P:" },
  { id: "test", code: "  if p is not in A to Z:" },
  { id: "pass-output", code: "    output p unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "shift", code: "  c ← (p + k) mod 26" },
  { id: "emit", code: "  output c as a letter" },
];

const DECRYPT_LINES: readonly ListingLine[] = [
  { id: "init-k", code: "k ← shift, 0 to 25" },
  { id: "loop", code: "for each character c of C:" },
  { id: "test", code: "  if c is not in A to Z:" },
  { id: "pass-output", code: "    output c unchanged" },
  { id: "pass-continue", code: "    continue" },
  { id: "shift", code: "  p ← (c - k) mod 26" },
  { id: "emit", code: "  output p as a letter" },
];

export function caesarLines(
  mode: "encrypt" | "decrypt",
): readonly ListingLine[] {
  return mode === "encrypt" ? ENCRYPT_LINES : DECRYPT_LINES;
}
