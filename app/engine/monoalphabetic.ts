// Pure monoalphabetic maths. No DOM, no React, no routing imports (enforced by Oxlint).
// Phase 3 adds Atbash and affine functions to this file. This plan adds the Caesar shift only.

// A typed error for a shift outside 0 to 25. The code lets a caller tell it apart from other errors.
export class ShiftError extends RangeError {
  readonly code = "invalid-shift";

  constructor(value: number) {
    super(`Shift must be a whole number from 0 to 25, found ${String(value)}`);
    this.name = "ShiftError";
  }
}

// True for a whole number from 0 to 25. A non-integer, NaN and any value outside the range are refused.
export function isValidShift(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value <= 25;
}

// Returns the shift when it is valid, and throws a ShiftError otherwise.
function assertShift(value: number): number {
  if (!isValidShift(value)) {
    throw new ShiftError(value);
  }
  return value;
}

// Fold a code point to its position in the alphabet, keeping the case in the output. Returns -1 for
// anything that is not an ASCII letter. String.prototype.toUpperCase is not used, because it changes
// the length of some accented letters.
function letterIndexOf(code: number): number {
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  return -1;
}

// direction 1 encrypts, -1 decrypts. Upper case stays upper case and lower case stays lower case.
// Every other code point is copied unchanged.
function shiftText(text: string, shift: number, direction: 1 | -1): string {
  const k = assertShift(shift) * direction;
  let out = "";
  for (const ch of Array.from(text)) {
    const code = ch.codePointAt(0) ?? -1;
    const index = letterIndexOf(code);
    if (index < 0) {
      out += ch;
      continue;
    }
    const base = code <= 90 ? 65 : 97;
    out += String.fromCharCode(base + ((((index + k) % 26) + 26) % 26));
  }
  return out;
}

// Each letter moves forward by the shift, wrapping from Z to A. A shift outside 0 to 25 throws.
export function caesarEncrypt(text: string, shift: number): string {
  return shiftText(text, shift, 1);
}

// Each letter moves back by the shift, wrapping from A to Z. A shift outside 0 to 25 throws.
export function caesarDecrypt(text: string, shift: number): string {
  return shiftText(text, shift, -1);
}
