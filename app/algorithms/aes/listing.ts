// Pseudocode for AES. The same listings serve every key size: Nr is set by the key.
// Each line id is a stable name for an operation, never a line number. The ids are the ones the
// traces use, so the player can mark the current line and the operations that ran.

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

// The inverse cipher (D-06). Its loop runs from Nr - 1 down to 1, and round 0 ends with the
// inv-shift-last, inv-sub-last and ark-last lines.
export const AES_DECRYPT_LISTING: readonly ListingLine[] = [
  { id: "load", code: "state ← input block, column by column" },
  { id: "ark0", code: "state ← state XOR round key Nr" },
  { id: "loop", code: "for round r = Nr - 1 down to 1:" },
  { id: "inv-shift", code: "  state ← InvShiftRows(state)" },
  { id: "inv-sub", code: "  state ← InvSubBytes(state)" },
  { id: "ark", code: "  state ← state XOR round key r" },
  { id: "inv-mix", code: "  state ← InvMixColumns(state)" },
  { id: "inv-shift-last", code: "state ← InvShiftRows(state)" },
  { id: "inv-sub-last", code: "state ← InvSubBytes(state)" },
  { id: "ark-last", code: "state ← state XOR round key 0" },
  { id: "out", code: "output state as plaintext" },
];
