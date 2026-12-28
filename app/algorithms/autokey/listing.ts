// Pseudocode for the Autokey encrypt, following the ids in the UI-SPEC Autokey page: init-primer,
// primer-part, from-text, shift and emit. A step's highlight names the same line in every trace.

export const AUTOKEY_LISTING_ID = "autokey";

export interface ListingLine {
  id: string;
  code: string;
}

const ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "init-primer", code: "key stream K ← the primer, k letters" },
  {
    id: "loop",
    code: "for each letter p of the plaintext P, at position i from 1:",
  },
  {
    id: "primer-part",
    code: "  if i is at most k: K_i ← the primer letter at position i",
  },
  {
    id: "from-text",
    code: "  else: K_i ← the plaintext letter at position i - k",
  },
  { id: "shift", code: "  c ← (p + K_i) mod 26" },
  { id: "emit", code: "  output c as a letter" },
];

export function autokeyLines(): readonly ListingLine[] {
  return ENCRYPT_LINES;
}
