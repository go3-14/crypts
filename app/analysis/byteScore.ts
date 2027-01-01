// How much a run of bytes looks like English text, spaces and punctuation included. The other scorers in this
// folder read letters only. Pure functions, no DOM.
import { ENGLISH_FREQUENCY_PERCENT } from "./english";

const FIRST_PRINTABLE = 0x20;
const LAST_PRINTABLE = 0x7e;
const SPACE = 0x20;
const COMMON_PUNCTUATION = ".,;:'\"!?-";
const DIGITS = 10;
// Printable ASCII has 95 characters. These are the ones left after 52 letters, the space, the digits and the
// common punctuation.
const OTHER = 95 - 52 - 1 - DIGITS - COMMON_PUNCTUATION.length;

// The share of a text each group takes. Chosen by hand as round figures for English prose, not fitted to a text.
// They add up to 1. The two cases of a letter count as one character.
const LETTER_RATE = 0.8;
const SPACE_RATE = 0.17;
const PUNCTUATION_RATE = 0.02;
const DIGIT_RATE = 0.005;
const OTHER_RATE = 0.005;

const FREQUENCY_TOTAL = ENGLISH_FREQUENCY_PERCENT.reduce((a, b) => a + b, 0);

function rate(byte: number): number {
  const character = String.fromCharCode(byte).toUpperCase();
  const letter = character.charCodeAt(0) - 65;
  const frequency = ENGLISH_FREQUENCY_PERCENT[letter];
  if (frequency !== undefined) {
    return (LETTER_RATE * frequency) / FREQUENCY_TOTAL;
  }
  if (byte === SPACE) return SPACE_RATE;
  if (COMMON_PUNCTUATION.includes(character)) {
    return PUNCTUATION_RATE / COMMON_PUNCTUATION.length;
  }
  if (character >= "0" && character <= "9") return DIGIT_RATE / DIGITS;
  return OTHER_RATE / OTHER;
}

// The log rate of each printable byte, computed once. Index 0 is the space.
const LOG_RATE: readonly number[] = Array.from(
  { length: LAST_PRINTABLE - FIRST_PRINTABLE + 1 },
  (_, i) => Math.log(rate(FIRST_PRINTABLE + i)),
);

// The mean log rate per byte. Higher is more like English. There is no score for an empty input, or when any
// byte is outside printable ASCII.
export function byteScore(data: Uint8Array): number | null {
  if (data.length === 0) return null;
  let total = 0;
  for (const byte of data) {
    const logRate = LOG_RATE[byte - FIRST_PRINTABLE];
    if (logRate === undefined) return null;
    total += logRate;
  }
  return total / data.length;
}
