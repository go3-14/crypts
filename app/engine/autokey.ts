// Pure Autokey engine. No DOM, no React, no routing imports (enforced by the engine tsconfig and Oxlint).
// The key stream is the primer, followed by the plaintext itself. Ciphertext letter i is
// (plaintext letter i + key letter i) mod 26, and key letter i is primer letter i for the first k
// positions and plaintext letter i - k after that. Input is normalised by lettersOf in vigenere.ts:
// ASCII letters only, folded to capitals, every other character removed.
import { lettersOf } from "./vigenere";

export const AUTOKEY_PRIMER_MIN = 1;
export const AUTOKEY_PRIMER_MAX = 12;

// Why a primer is refused. The engine names the reason, and the page owns the wording.
export type PrimerReason = "empty" | "length" | "not-letters";

export type PrimerCheck =
  | { ok: true; primer: string }
  | { ok: false; reason: PrimerReason; message: string };

// The UI-SPEC copy for the two refusals. The message is the default text for a page that shows it.
const PRIMER_LENGTH_MESSAGE =
  "Enter 1 to 12 letters. Digits and symbols are not part of a primer.";
const PRIMER_EMPTY_MESSAGE =
  "Enter a primer to encrypt. The primer is the start of the key.";

// Checks a primer. It must hold AUTOKEY_PRIMER_MIN to AUTOKEY_PRIMER_MAX ASCII letters. Letters are
// folded to capitals. Any other character is refused, not dropped, so a primer is never changed.
export function checkPrimer(raw: string): PrimerCheck {
  if (raw === "") {
    return { ok: false, reason: "empty", message: PRIMER_EMPTY_MESSAGE };
  }
  let folded = "";
  for (const ch of Array.from(raw)) {
    const code = ch.codePointAt(0) ?? -1;
    if (code >= 97 && code <= 122) {
      folded += String.fromCharCode(code - 32);
    } else if (code >= 65 && code <= 90) {
      folded += ch;
    } else {
      return {
        ok: false,
        reason: "not-letters",
        message: PRIMER_LENGTH_MESSAGE,
      };
    }
  }
  if (
    folded.length < AUTOKEY_PRIMER_MIN ||
    folded.length > AUTOKEY_PRIMER_MAX
  ) {
    return { ok: false, reason: "length", message: PRIMER_LENGTH_MESSAGE };
  }
  return { ok: true, primer: folded };
}

// A typed error for a refused primer. The engine throws it and produces no output.
export class AutokeyPrimerError extends RangeError {
  readonly code = "invalid-autokey-primer";
  readonly reason: PrimerReason;

  constructor(reason: PrimerReason, message: string) {
    super(message);
    this.name = "AutokeyPrimerError";
    this.reason = reason;
  }
}

function requirePrimer(raw: string): string {
  const check = checkPrimer(raw);
  if (!check.ok) {
    throw new AutokeyPrimerError(check.reason, check.message);
  }
  return check.primer;
}

// The 0 to 25 value of a capital letter.
function valueOf(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

// The capital letter for any integer, reduced mod 26.
function letterOf(n: number): string {
  return String.fromCharCode(65 + (((n % 26) + 26) % 26));
}

// The key stream for a text of plainLetters.length letters: the primer, then the plaintext letters.
// A text shorter than the primer uses only the first letters of the primer.
export function autokeyKeyStream(primer: string, plainLetters: string): string {
  const key = requirePrimer(primer);
  const plain = lettersOf(plainLetters);
  let stream = "";
  for (let i = 0; i < plain.length; i += 1) {
    stream += i < key.length ? key.charAt(i) : plain.charAt(i - key.length);
  }
  return stream;
}

export function autokeyEncrypt(text: string, primer: string): string {
  const plain = lettersOf(text);
  const stream = autokeyKeyStream(primer, plain);
  let out = "";
  for (let i = 0; i < plain.length; i += 1) {
    out += letterOf(valueOf(plain.charAt(i)) + valueOf(stream.charAt(i)));
  }
  return out;
}

// Decryption rebuilds the plaintext one letter at a time, because each key letter after the primer
// is a plaintext letter that has already been recovered.
export function autokeyDecrypt(text: string, primer: string): string {
  const key = requirePrimer(primer);
  const cipher = lettersOf(text);
  let plain = "";
  for (let i = 0; i < cipher.length; i += 1) {
    const keyLetter =
      i < key.length
        ? valueOf(key.charAt(i))
        : valueOf(plain.charAt(i - key.length));
    plain += letterOf(valueOf(cipher.charAt(i)) - keyLetter);
  }
  return plain;
}
