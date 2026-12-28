// The one-sentence result of the Kasiski repeat test on the Autokey leak panels. The distances come from
// the existing analysis (repeatedSequences, minimum length 3). Integer arithmetic only, and no DOM.
// The panels always use the working example, never the practice text.
import { repeatedSequences } from "../../../analysis/kasiski";
import { encrypt, lettersOf } from "../../../engine/vigenere";
import { autokeyEncrypt } from "../../../engine/autokey";
import { AUTOKEY_EXAMPLE } from "../examples";

const MIN_REPEAT_LENGTH = 3;
const MIN_FACTOR = 2;
const MAX_FACTOR = 20;
// Every repeat is kept, so the panel can count all of them. The table shows its own first rows.
const ALL_REPEATS = 1_000_000;

export const KASISKI_FEW =
  "Few repeats were found, so the test has little to count.";
export const KASISKI_NO_POINT = "The repeats do not point to one key length.";

export interface KasiskiCounts {
  // The number of repeat distances.
  total: number;
  // How many distances the best factor divides.
  divisibleBy: number;
  // The factor from 2 to 20 that divides the most distances. A tie goes to the smaller factor.
  k: number;
}

// The gaps between consecutive occurrences of each repeated sequence, from the existing analysis.
export function kasiskiDistances(letters: string): number[] {
  return repeatedSequences(letters, {
    minLength: MIN_REPEAT_LENGTH,
    maxRows: ALL_REPEATS,
  }).flatMap((repeat) => repeat.distances);
}

export function kasiskiCounts(distances: readonly number[]): KasiskiCounts {
  let best = { divisibleBy: -1, k: MIN_FACTOR };
  for (let k = MIN_FACTOR; k <= MAX_FACTOR; k++) {
    let divisible = 0;
    for (const distance of distances) {
      if (distance % k === 0) divisible += 1;
    }
    // Strictly greater, so an equal count keeps the smaller factor.
    if (divisible > best.divisibleBy) {
      best = { divisibleBy: divisible, k };
    }
  }
  return { total: distances.length, divisibleBy: best.divisibleBy, k: best.k };
}

// The sentence for a list of repeat distances. Fewer than 3 distances gives no result. Otherwise the best
// factor is named when it divides at least half of the distances.
export function kasiskiSentence(distances: readonly number[]): string {
  if (distances.length < 3) return KASISKI_FEW;
  const { total, divisibleBy, k } = kasiskiCounts(distances);
  if (2 * divisibleBy >= total) {
    return `The repeats point to key length ${k}.`;
  }
  return KASISKI_NO_POINT;
}

const WORKING_KEY = AUTOKEY_EXAMPLE.primer;
const WORKING_TEXT = AUTOKEY_EXAMPLE.plaintext;

// The two working-passage results, computed from the ciphertexts with the same keyword and the same text.
export const KASISKI_VIGENERE_WORKING = kasiskiSentence(
  kasiskiDistances(lettersOf(encrypt(WORKING_TEXT, WORKING_KEY))),
);
export const KASISKI_AUTOKEY_WORKING = kasiskiSentence(
  kasiskiDistances(autokeyEncrypt(WORKING_TEXT, WORKING_KEY)),
);
