// Pure Vigenere engine. No DOM, no React, no routing imports (enforced by Oxlint).
import { KEY_MAX_LETTERS } from "./limits";

export type KeyError =
  | { code: "empty" }
  | { code: "invalid-char"; char: string }
  | { code: "too-long"; length: number };

export type KeyCheck =
  { ok: true; key: string } | { ok: false; error: KeyError };

// Fold ASCII a to z (97 to 122) to capitals. Other code points are unchanged.
// String.prototype.toUpperCase is deliberately not used: it changes length for
// some accented letters and for the German sharp s.
function foldCode(code: number): number {
  return code >= 97 && code <= 122 ? code - 32 : code;
}

function isAsciiUpper(code: number): boolean {
  return code >= 65 && code <= 90;
}

// Map each key letter to a shift from 0 to 25. Throws for an empty key or any
// character other than an ASCII letter. The key is folded first, so lower case
// keys work.
function shiftsOf(key: string): number[] {
  const shifts: number[] = [];
  for (const ch of Array.from(key)) {
    const code = foldCode(ch.codePointAt(0) ?? -1);
    if (!isAsciiUpper(code)) {
      throw new RangeError(
        `Key must contain only A to Z, found ${JSON.stringify(ch)}`,
      );
    }
    shifts.push(code - 65);
  }
  if (shifts.length === 0) {
    throw new RangeError("Key must not be empty");
  }
  return shifts;
}

// direction 1 encrypts, -1 decrypts. Every ASCII letter advances the key index;
// every other code point is copied unchanged and does not advance it.
function transform(text: string, key: string, direction: 1 | -1): string {
  const shifts = shiftsOf(key);
  let j = 0;
  let out = "";
  for (const ch of Array.from(text)) {
    const code = foldCode(ch.codePointAt(0) ?? -1);
    if (isAsciiUpper(code)) {
      const shift = (shifts[j % shifts.length] ?? 0) * direction;
      out += String.fromCharCode(65 + ((((code - 65 + shift) % 26) + 26) % 26));
      j += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

export function encrypt(text: string, key: string): string {
  return transform(text, key, 1);
}

export function decrypt(text: string, key: string): string {
  return transform(text, key, -1);
}

// Rules, in order: empty is rejected; the first code point that is not an ASCII
// letter is reported as invalid-char (the key is not trimmed, so a leading or
// trailing space is invalid); more than KEY_MAX_LETTERS letters is too-long.
export function checkKey(raw: string): KeyCheck {
  if (raw === "") {
    return { ok: false, error: { code: "empty" } };
  }
  let folded = "";
  let letters = 0;
  for (const ch of Array.from(raw)) {
    const code = foldCode(ch.codePointAt(0) ?? -1);
    if (!isAsciiUpper(code)) {
      return { ok: false, error: { code: "invalid-char", char: ch } };
    }
    folded += String.fromCharCode(code);
    letters += 1;
  }
  if (letters > KEY_MAX_LETTERS) {
    return { ok: false, error: { code: "too-long", length: letters } };
  }
  return { ok: true, key: folded };
}

// The ASCII letters of text, folded to capitals, with every other character removed.
export function lettersOf(text: string): string {
  let out = "";
  for (const ch of Array.from(text)) {
    const code = foldCode(ch.codePointAt(0) ?? -1);
    if (isAsciiUpper(code)) {
      out += String.fromCharCode(code);
    }
  }
  return out;
}
