// The one-time pad: each message byte is XORed with the pad byte at the same place. The same call encrypts and
// decrypts, and the XOR of a ciphertext and any message of its length is the pad that joins the two.
export function applyPad(data: Uint8Array, pad: Uint8Array): Uint8Array {
  if (pad.length < data.length) {
    // Repeating a short pad would make a different, breakable cipher.
    throw new RangeError(
      `the pad has ${pad.length} bytes and the message needs ${data.length}`,
    );
  }
  return data.map((byte, i) => byte ^ (pad[i] ?? 0));
}
