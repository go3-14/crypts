// Pure Vigenere engine. No DOM, no React, no routing imports (enforced by Oxlint).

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
// character other than an ASCII letter.
function shiftsOf(key: string): number[] {
  const shifts: number[] = [];
  for (const ch of Array.from(key)) {
    const code = foldCode(ch.codePointAt(0) ?? -1);
    if (!isAsciiUpper(code)) {
      throw new RangeError(`Key must contain only A to Z, found ${JSON.stringify(ch)}`);
    }
    shifts.push(code - 65);
  }
  if (shifts.length === 0) {
    throw new RangeError("Key must not be empty");
  }
  return shifts;
}

export function encrypt(text: string, key: string): string {
  const shifts = shiftsOf(key);
  let j = 0;
  let out = "";
  for (const ch of Array.from(text)) {
    const code = foldCode(ch.codePointAt(0) ?? -1);
    if (isAsciiUpper(code)) {
      const shift = shifts[j % shifts.length] ?? 0;
      out += String.fromCharCode(65 + ((code - 65 + shift) % 26));
      j += 1;
    } else {
      // Pass-through: spaces, punctuation, digits and accented letters keep
      // their original code point and do not advance the key index.
      out += ch;
    }
  }
  return out;
}
