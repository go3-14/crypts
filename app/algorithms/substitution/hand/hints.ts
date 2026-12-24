// Hints for the hand board (UI-SPEC C37): each ciphertext letter ranked by its count, and the most
// common ciphertext pairs. Pure functions over the ciphertext. The hints are evidence for the learner,
// and they never fill the board.

import { digramCounts } from "../../../analysis/ngram";
import { letterPercentages } from "../../../analysis/frequency";

// The English letters from most to least common, as UI-SPEC gives them.
export const ENGLISH_ORDER = "ETAOINSHRDLCUMWFGYPBVKJXQZ";

// The fixed English pairs line. Its words are copy, so they do not depend on the text.
export const ENGLISH_PAIRS_LINE =
  "Most common pairs in English: TH, HE, IN, ER, AN, RE, ON, AT, EN and ND.";

const PAIR_COUNT = 3;

export interface LetterRank {
  letter: string;
  count: number;
  percent: number;
  // 1 for the most common letter. Ties keep alphabetical order.
  rank: number;
}

export interface PairCount {
  pair: string;
  count: number;
}

// The ASCII letters of a text in capitals, with every other character dropped. Never toUpperCase on the
// whole text: it can change the length of accented letters.
export function asciiLetters(text: string): string {
  return Array.from(text)
    .filter((ch) => /[A-Za-z]/.test(ch))
    .map((ch) => ch.toUpperCase())
    .join("");
}

// The 26 letters in alphabetical order, each with its count, its share and its rank by count.
export function letterRanks(ciphertext: string): LetterRank[] {
  const letters = asciiLetters(ciphertext);
  const percent = letterPercentages(letters);
  const counts = Array.from(letters).reduce<number[]>((tally, ch) => {
    const index = ch.charCodeAt(0) - 65;
    tally[index] = (tally[index] ?? 0) + 1;
    return tally;
  }, new Array<number>(26).fill(0));
  const order = Array.from({ length: 26 }, (_, index) => index).sort(
    (a, b) => (counts[b] ?? 0) - (counts[a] ?? 0) || a - b,
  );
  const rankOf = new Map<number, number>();
  order.forEach((index, position) => rankOf.set(index, position + 1));

  return Array.from({ length: 26 }, (_, index) => ({
    letter: String.fromCharCode(65 + index),
    count: counts[index] ?? 0,
    percent: percent[index] ?? 0,
    rank: rankOf.get(index) ?? 0,
  }));
}

// The most common pairs of consecutive letters, most common first. A pair with the same count is
// listed in alphabetical order. Pairs with no count are not listed.
export function topPairs(ciphertext: string, limit = PAIR_COUNT): PairCount[] {
  const matrix = digramCounts(ciphertext);
  const pairs: PairCount[] = [];
  for (let first = 0; first < 26; first++) {
    for (let second = 0; second < 26; second++) {
      const count = matrix[first]?.[second] ?? 0;
      if (count > 0) {
        pairs.push({
          pair: String.fromCharCode(65 + first, 65 + second),
          count,
        });
      }
    }
  }
  pairs.sort((a, b) => b.count - a.count || (a.pair < b.pair ? -1 : 1));
  return pairs.slice(0, limit);
}

// The line that lists the most common pairs in the text.
export function pairsSentence(pairs: readonly PairCount[]): string {
  if (pairs.length === 0) {
    return "Most common pairs in your text: none yet.";
  }
  const listed = pairs
    .map(
      ({ pair, count }) =>
        `${pair} (${count} ${count === 1 ? "time" : "times"})`,
    )
    .join(", ");
  return `Most common pairs in your text, ignoring spaces: ${listed}.`;
}

// The line under a row: its rank in the text, and the English letter expected at that rank.
export function englishRankLine(rank: number): string {
  const expected = ENGLISH_ORDER.charAt(rank - 1);
  return `Rank ${rank} in your text. English rank ${rank}: ${expected}.`;
}
