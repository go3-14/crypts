// Pure simple substitution maths. No DOM, no React, no routing imports (enforced by Oxlint).
// A key is a rearrangement of A to Z: the cipher letter for each plaintext letter, each letter once.

export const SUBSTITUTION_KEY_LENGTH = 26;

const CODE_A = 65;
const CODE_Z = 90;
const LOWER_OFFSET = 32;

// Why a key is not valid. A key is checked in this order: a character that is not an ASCII letter
// is reported first, then the length, then the letters (a repeated letter and the letters it leaves
// out). A 26 letter key with no repeat is always a rearrangement, so the missing letters are named
// inside the duplicate reason rather than as a reason of their own.
export type KeyCheck =
  | { valid: true; key: string }
  | { valid: false; reason: "not-letter"; char: string; index: number }
  | { valid: false; reason: "length"; length: number }
  | {
      valid: false;
      reason: "duplicate";
      repeated: { letter: string; count: number }[];
      missing: string[];
    };

export type InvalidKeyCheck = Exclude<KeyCheck, { valid: true }>;

// Thrown when a cipher or an inverse is asked for with a key that is not a rearrangement. The page
// checks the key first and keeps its last valid key, so this error marks a caller bug, not a learner
// mistake. The check is kept on the error, so a caller can say why.
export class SubstitutionKeyError extends RangeError {
  readonly code = "invalid-key";
  readonly check: InvalidKeyCheck;

  constructor(check: InvalidKeyCheck) {
    super(`Substitution key is not a rearrangement of A to Z: ${check.reason}`);
    this.name = "SubstitutionKeyError";
    this.check = check;
  }
}

// The capital letter for a code, when the code is an ASCII letter, folded to capitals. Otherwise -1.
function capitalIndexOf(code: number): number {
  const upper = code >= 97 && code <= 122 ? code - LOWER_OFFSET : code;
  return upper >= CODE_A && upper <= CODE_Z ? upper - CODE_A : -1;
}

// Checks a typed key. Lower case letters are accepted and folded to capitals. Nothing is trimmed, so a
// space is a character that is not a letter.
export function validateKey(raw: string): KeyCheck {
  const chars = Array.from(raw);
  for (let index = 0; index < chars.length; index++) {
    const char = chars[index] ?? "";
    if (capitalIndexOf(char.codePointAt(0) ?? -1) < 0) {
      return { valid: false, reason: "not-letter", char, index };
    }
  }
  if (chars.length !== SUBSTITUTION_KEY_LENGTH) {
    return { valid: false, reason: "length", length: chars.length };
  }

  const counts = new Array<number>(SUBSTITUTION_KEY_LENGTH).fill(0);
  let key = "";
  for (const char of chars) {
    const index = capitalIndexOf(char.codePointAt(0) ?? -1);
    counts[index] = (counts[index] ?? 0) + 1;
    key += String.fromCharCode(CODE_A + index);
  }

  const repeated: { letter: string; count: number }[] = [];
  const missing: string[] = [];
  counts.forEach((count, index) => {
    const letter = String.fromCharCode(CODE_A + index);
    if (count > 1) repeated.push({ letter, count });
    if (count === 0) missing.push(letter);
  });
  if (repeated.length > 0 || missing.length > 0) {
    return { valid: false, reason: "duplicate", repeated, missing };
  }
  return { valid: true, key };
}

// The valid key as capitals, or a SubstitutionKeyError carrying the reason.
function requireKey(raw: string): string {
  const check = validateKey(raw);
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  return check.key;
}

// The inverse of a valid key: for each cipher letter, the plaintext letter that maps to it. Index 0 is
// the plaintext letter for cipher A, and so on. Throws a SubstitutionKeyError for an invalid key.
export function inverseKey(raw: string): string {
  const key = requireKey(raw);
  const inverse = new Array<string>(SUBSTITUTION_KEY_LENGTH).fill("");
  for (let plain = 0; plain < SUBSTITUTION_KEY_LENGTH; plain++) {
    const cipher = key.charCodeAt(plain) - CODE_A;
    inverse[cipher] = String.fromCharCode(CODE_A + plain);
  }
  return inverse.join("");
}

// Maps each ASCII letter through table, which is indexed by the letter's position in A to Z. Upper case
// stays upper case and lower case stays lower case. Every other code point is copied unchanged.
function mapText(text: string, table: string): string {
  let out = "";
  for (const char of Array.from(text)) {
    const index = capitalIndexOf(char.codePointAt(0) ?? -1);
    if (index < 0) {
      out += char;
      continue;
    }
    const mapped = table.charAt(index);
    const isLower = (char.codePointAt(0) ?? 0) >= 97;
    out += isLower ? mapped.toLowerCase() : mapped;
  }
  return out;
}

// Each plaintext letter becomes the cipher letter at its position in the key. Throws a
// SubstitutionKeyError for an invalid key, and returns no output in that case.
export function encryptSubstitution(text: string, key: string): string {
  return mapText(text, requireKey(key));
}

// Each cipher letter becomes the plaintext letter that maps to it. Throws a SubstitutionKeyError for an
// invalid key, and returns no output in that case.
export function decryptSubstitution(text: string, key: string): string {
  return mapText(text, inverseKey(key));
}
