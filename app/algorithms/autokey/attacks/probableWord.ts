// Probable-word attack on Autokey. When the plaintext starts with a known word W, the key letter at
// each word position is the ciphertext letter minus the word letter. The first k key letters are the
// primer. Every later key letter is a plaintext letter k places earlier, so it must equal the word
// letter at that place. That is the consistency check. This is a direct computation with no search,
// so it runs on the main thread and has no registry key.
import {
  AUTOKEY_PRIMER_MAX,
  AUTOKEY_PRIMER_MIN,
  autokeyDecrypt,
} from "../../../engine/autokey";
import { lettersOf } from "../../../engine/vigenere";

export type ProbableWordRefusal =
  "inconsistent" | "too-long" | "bad-length" | "short-word";

export type ProbableWordResult =
  | { status: "found"; primer: string; plaintext: string }
  | { status: "refused"; reason: ProbableWordRefusal };

function valueOf(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

function letterOf(n: number): string {
  return String.fromCharCode(65 + (((n % 26) + 26) % 26));
}

// The attack for one word and one primer length. The word is normalised like the text, so spaces and
// punctuation in it are dropped.
export function probableWordAttack(
  ciphertext: string,
  word: string,
  primerLength: number,
): ProbableWordResult {
  if (
    !Number.isInteger(primerLength) ||
    primerLength < AUTOKEY_PRIMER_MIN ||
    primerLength > AUTOKEY_PRIMER_MAX
  ) {
    return { status: "refused", reason: "bad-length" };
  }
  const cipher = lettersOf(ciphertext);
  const known = lettersOf(word);
  if (known.length > cipher.length) {
    return { status: "refused", reason: "too-long" };
  }
  // A word shorter than the primer does not fix every primer letter, so no primer can be given.
  if (known.length < primerLength) {
    return { status: "refused", reason: "short-word" };
  }

  // Key letter i for every word position: ciphertext minus the word letter.
  const keys: number[] = [];
  for (let i = 0; i < known.length; i++) {
    keys.push(valueOf(cipher.charAt(i)) - valueOf(known.charAt(i)));
  }
  // Each later key letter copies the word letter k places earlier.
  for (let i = primerLength; i < known.length; i++) {
    if (
      (((keys[i] ?? 0) % 26) + 26) % 26 !==
      valueOf(known.charAt(i - primerLength))
    ) {
      return { status: "refused", reason: "inconsistent" };
    }
  }

  let primer = "";
  for (let i = 0; i < primerLength; i++) {
    primer += letterOf(keys[i] ?? 0);
  }
  return {
    status: "found",
    primer,
    plaintext: autokeyDecrypt(cipher, primer),
  };
}
