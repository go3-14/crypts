// Pseudocode. N is the state size and L the key length. Encrypt and decrypt are the same, because the keystream
// undoes itself.
export const RC4_LISTING_ID = "rc4";

export const RC4_LISTING = [
  { id: "init", code: "S ← 0, 1, ..., N-1;  j ← 0" },
  { id: "ksa", code: "for i from 0 to N-1:" },
  { id: "ksa-j", code: "  j ← (j + S[i] + key[i mod L]) mod N" },
  { id: "ksa-swap", code: "  swap S[i] and S[j]" },
  { id: "reset", code: "i ← 0;  j ← 0" },
  { id: "out", code: "for each input value:" },
  { id: "out-i", code: "  i ← (i + 1) mod N" },
  { id: "out-j", code: "  j ← (j + S[i]) mod N" },
  { id: "out-swap", code: "  swap S[i] and S[j]" },
  { id: "out-t", code: "  t ← (S[i] + S[j]) mod N" },
  { id: "out-xor", code: "  out ← in ⊕ S[t]" },
] as const;
