// The text lab view model. It builds every lab measure from one text in one pass over one letter
// stream. Pure functions, no rendering, no network call, no DOM types.
//
// Lab counting uses only A to Z after case folding. Every other character, including accented
// letters, is dropped, with no Unicode normalisation (ANLZ-01). The page enforces the 4,000
// character limit (plan 03-18), so this module expects text within that limit and never cuts it.
import { letterCounts, letterPercentages } from "../analysis/frequency";
import {
  digramCounts,
  letterValues,
  topNgrams,
  trigramCounts,
} from "../analysis/ngram";

// How many common digrams and trigrams the lab lists.
export const TOP_NGRAM_ROWS = 10;

export type NgramRow = {
  ngram: string;
  count: number;
  // Share of all windows of this size, in percent (0 to 100).
  share: number;
};

export type LabEmptyCopy = {
  letters: boolean;
  digrams: boolean;
  trigrams: boolean;
};

export type LabModel = {
  // The A to Z letters of the text, uppercase, with everything else removed.
  letters: string;
  letterCount: number;
  // Count of each letter, A to Z. All zero when there are no letters.
  counts: number[];
  // Percentage of each letter among the letters. Null when there are no letters, so no
  // percentage is computed from zero letters.
  percentages: number[] | null;
  // digrams[a][b] is how often letter b follows letter a (0 = A ... 25 = Z).
  digrams: number[][];
  // Adjacent letter pairs, which is the number of letters minus one, or zero.
  digramPairs: number;
  topDigrams: NgramRow[];
  // Three-letter windows, which is the number of letters minus two, or zero.
  trigramWindows: number;
  topTrigrams: NgramRow[];
  emptyCopy: LabEmptyCopy;
};

// The A to Z letters of a text as one uppercase string, in reading order.
export function labLetters(text: string): string {
  let out = "";
  for (const value of letterValues(text)) {
    out += String.fromCharCode(65 + value);
  }
  return out;
}

function percentOf(count: number, total: number): number {
  return total === 0 ? 0 : (100 * count) / total;
}

// Digram counts as a map from the two-letter string to its count, for topNgrams.
function digramMap(
  matrix: readonly (readonly number[])[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (let a = 0; a < matrix.length; a++) {
    const row = matrix[a] ?? [];
    for (let b = 0; b < row.length; b++) {
      const count = row[b] ?? 0;
      if (count > 0) {
        map.set(String.fromCharCode(65 + a, 65 + b), count);
      }
    }
  }
  return map;
}

export function labModel(text: string): LabModel {
  const letters = labLetters(text);
  const n = letters.length;

  const counts = letterCounts(letters);
  const percentages = n === 0 ? null : letterPercentages(letters);

  const digrams = digramCounts(letters);
  const digramPairs = Math.max(0, n - 1);
  const topDigrams = topNgrams(digramMap(digrams), TOP_NGRAM_ROWS).map(
    (row) => ({ ...row, share: percentOf(row.count, digramPairs) }),
  );

  const trigramWindows = Math.max(0, n - 2);
  const topTrigrams = topNgrams(trigramCounts(letters), TOP_NGRAM_ROWS).map(
    (row) => ({ ...row, share: percentOf(row.count, trigramWindows) }),
  );

  return {
    letters,
    letterCount: n,
    counts,
    percentages,
    digrams,
    digramPairs,
    topDigrams,
    trigramWindows,
    topTrigrams,
    emptyCopy: {
      letters: n === 0,
      digrams: n < 2,
      trigrams: n < 3,
    },
  };
}
