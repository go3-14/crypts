// Pseudocode for AES encryption. The same listing serves every key size: Nr is set by the key.
// Each line id is a stable name for an operation, never a line number. Decryption is added later.

export const AES_LISTING_ID = "aes";

export interface ListingLine {
  id: string;
  code: string;
}

export const AES_ENCRYPT_LISTING: readonly ListingLine[] = [
  { id: "load", code: "state ← input block, column by column" },
  { id: "ark0", code: "state ← state XOR round key 0" },
  { id: "loop", code: "for round r = 1 to Nr - 1:" },
  { id: "sub", code: "  state ← SubBytes(state)" },
  { id: "shift", code: "  state ← ShiftRows(state)" },
  { id: "mix", code: "  state ← MixColumns(state)" },
  { id: "ark", code: "  state ← state XOR round key r" },
  { id: "sub-last", code: "state ← SubBytes(state)" },
  { id: "shift-last", code: "state ← ShiftRows(state)" },
  { id: "ark-last", code: "state ← state XOR round key Nr" },
  { id: "out", code: "output state as ciphertext" },
];
