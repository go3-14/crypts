// How the reused-pad tool writes bytes. A byte is shown as its character when it is printable ASCII and as two
// hex digits when it is not, so a revealed byte is never hidden.

export function isText(byte: number): boolean {
  return byte >= 0x20 && byte <= 0x7e;
}

export function hexByte(byte: number): string {
  return byte.toString(16).toUpperCase().padStart(2, "0");
}

// What a cell shows. A space gets a visible mark.
export function byteCell(byte: number): string {
  if (byte === 0x20) return "\u2423";
  return isText(byte) ? String.fromCharCode(byte) : hexByte(byte);
}

// What a screen reader says for a cell.
export function byteName(byte: number): string {
  if (byte === 0x20) return "space";
  return isText(byte)
    ? String.fromCharCode(byte)
    : `${hexByte(byte)}, not text`;
}

// Bytes as running text. Bytes that are not text are written in hex between angle brackets.
export function byteString(bytes: Iterable<number>): string {
  return Array.from(bytes, (byte) =>
    isText(byte) ? String.fromCharCode(byte) : `<${hexByte(byte)}>`,
  ).join("");
}

// "Byte 4" or "Bytes 4 to 9", counting from 1.
export function byteRange(position: number, length: number): string {
  return length === 1
    ? `Byte ${position + 1}`
    : `Bytes ${position + 1} to ${position + length}`;
}
