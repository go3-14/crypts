// The data behind the two Kasiski panels of the Autokey "What it leaks" section. Both ciphertexts are made
// from the working example, and each one is reduced to its letters before any analysis, so the chart and the
// repeat distances count letters, not spaces. Pure functions, no DOM.
import {
  meanIocByLength,
  suggestedLength,
  topLength,
} from "../../../analysis/candidates";
import { repeatedSequences } from "../../../analysis/kasiski";
import { autokeyEncrypt } from "../../../engine/autokey";
import { encrypt, lettersOf } from "../../../engine/vigenere";
import { AUTOKEY_EXAMPLE } from "../examples";

// The longest key length the IoC chart shows, as the substitution and Vigenère pages use it.
export const LEAK_MAX_KEY_LENGTH = 20;
// Every repeat is kept, so the table can count them. The table shows its own first rows.
const ALL_REPEATS = 1_000_000;

// The working example's ciphertexts, both with the keyword LEMON and the same text, letters only.
export const LEAK_VIGENERE_CIPHER = lettersOf(
  encrypt(AUTOKEY_EXAMPLE.plaintext, AUTOKEY_EXAMPLE.primer),
);
export const LEAK_AUTOKEY_CIPHER = autokeyEncrypt(
  AUTOKEY_EXAMPLE.plaintext,
  AUTOKEY_EXAMPLE.primer,
);

export interface LeakPanelData {
  repeats: ReturnType<typeof repeatedSequences>;
  scores: ReturnType<typeof meanIocByLength>;
  top: number | null;
  suggested: number | null;
}

// The repeat table and the IoC chart for one ciphertext. The input may hold spaces: they are dropped first.
export function leakPanelData(cipher: string): LeakPanelData {
  const letters = lettersOf(cipher);
  const scores = meanIocByLength(letters, LEAK_MAX_KEY_LENGTH);
  return {
    repeats: repeatedSequences(letters, {
      minLength: 3,
      maxRows: ALL_REPEATS,
    }),
    scores,
    top: topLength(scores),
    suggested: suggestedLength(scores),
  };
}
