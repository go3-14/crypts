// Pseudocode for one block. Encrypt and decrypt are the same, because the keystream undoes itself.
export const CHACHA_LISTING_ID = "chacha20";

export const CHACHA_LISTING = [
  { id: "setup", code: "s ← constants, key, counter, nonce" },
  { id: "copy", code: "x ← s" },
  { id: "loop", code: "repeat 10 times:" },
  { id: "columns", code: "  QR on each column of x" },
  { id: "diagonals", code: "  QR on each diagonal of x" },
  { id: "add", code: "x ← x + s" },
  { id: "bytes", code: "keystream ← bytes of x" },
  { id: "xor", code: "out ← in ⊕ keystream" },
  { id: "qr", code: "QR(a, b, c, d):", plain: true },
  { id: "q1", code: "  a += b;  d ^= a;  d <<<= 16", plain: true },
  { id: "q2", code: "  c += d;  b ^= c;  b <<<= 12", plain: true },
  { id: "q3", code: "  a += b;  d ^= a;  d <<<= 8", plain: true },
  { id: "q4", code: "  c += d;  b ^= c;  b <<<= 7", plain: true },
] as const;
