// The text lab view model. It builds every lab measure from one text in one pass over one letter
// stream. Pure functions, no rendering, no network call, no DOM types.
//
// Lab counting uses only A to Z after case folding. Every other character, including accented
// letters, is dropped, with no Unicode normalisation (ANLZ-01). The page enforces the 4,000
// character limit (plan 03-18), so this module expects text within that limit and never cuts it.
import {
  flagFor,
  meanIocByLength,
  suggestedLength,
  topLength,
  type LengthFlag,
  type LengthScore,
} from "../analysis/candidates";
import { indexOfCoincidence } from "../analysis/ioc";
import { letterCounts, letterPercentages } from "../analysis/frequency";
import { repeatedSequences, type Repeat } from "../analysis/kasiski";
import {
  digramCounts,
  letterValues,
  topNgrams,
  trigramCounts,
} from "../analysis/ngram";

// How many common digrams and trigrams the lab lists.
export const TOP_NGRAM_ROWS = 10;
// The largest distance for autocorrelation and the largest key length (ANLZ-05, ANLZ-06).
export const LAB_LAGS = 20;
// The shortest repeated sequence that the repeats section reports (UI-SPEC, Repeats caption).
export const REPEAT_MIN_LENGTH = 3;

export type NgramRow = {
  ngram: string;
  count: number;
  // Share of all windows of this size, in percent (0 to 100).
  share: number;
};

export type KeyLengthView = {
  // One score per key length from 1 to LAB_LAGS. A null mean means too few letters for that length.
  scores: LengthScore[];
  // The lab flag for each length, in the same order as scores.
  flags: LengthFlag[];
  // The length with the highest mean (the smallest wins a tie), or null.
  top: number | null;
  // The shortest length near the top, which the lab marks as the candidate key length, or null.
  suggested: number | null;
};

export type LabEmptyCopy = {
  letters: boolean;
  digrams: boolean;
  trigrams: boolean;
  indexEntropy: boolean;
  autocorrelation: boolean;
  keyLength: boolean;
  repeats: boolean;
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
  // The unbiased index of coincidence, or null for fewer than two letters.
  indexOfCoincidence: number | null;
  // Shannon entropy of the letter counts in bits per letter, or null for fewer than two letters.
  entropyBits: number | null;
  // Index k - 1 holds the match rate at distance k, for k from 1 to LAB_LAGS. Null where n - k is 0.
  autocorrelation: (number | null)[];
  keyLength: KeyLengthView;
  // Every repeated sequence of REPEAT_MIN_LENGTH or more letters, longest first. The page shows 10.
  repeats: Repeat[];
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

// Shannon entropy of a letter distribution, in bits per letter: minus the sum of p log2 p over the
// letter frequencies. Null for fewer than two letters, where the value is not defined.
export function letterEntropyBits(counts: readonly number[]): number | null {
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total < 2) {
    return null;
  }
  let bits = 0;
  for (const c of counts) {
    if (c > 0) {
      const p = c / total;
      bits -= p * Math.log2(p);
    }
  }
  return bits;
}

// The match rate at each distance k from 1 to maxLag: the fraction of positions i where the letter
// at i equals the letter at i + k, over the n minus k positions. A distance with no positions gives
// null, not zero. Letters are the uppercase A to Z stream from labLetters.
export function autocorrelation(
  letters: string,
  maxLag: number = LAB_LAGS,
): (number | null)[] {
  const n = letters.length;
  const values: (number | null)[] = [];
  for (let k = 1; k <= maxLag; k++) {
    const pairs = n - k;
    if (pairs <= 0) {
      values.push(null);
      continue;
    }
    let matches = 0;
    for (let i = 0; i < pairs; i++) {
      if (letters.charCodeAt(i) === letters.charCodeAt(i + k)) {
        matches += 1;
      }
    }
    values.push(matches / pairs);
  }
  return values;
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

  const scores = meanIocByLength(letters, LAB_LAGS);
  const keyLength: KeyLengthView = {
    scores,
    flags: scores.map((s) => flagFor(s.length, scores)),
    top: topLength(scores),
    suggested: suggestedLength(scores),
  };

  const repeats = repeatedSequences(letters, {
    minLength: REPEAT_MIN_LENGTH,
    maxRows: Number.POSITIVE_INFINITY,
  });

  const entropyBits = letterEntropyBits(counts);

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
    indexOfCoincidence: indexOfCoincidence(letters),
    entropyBits,
    autocorrelation: autocorrelation(letters, LAB_LAGS),
    keyLength,
    repeats,
    emptyCopy: {
      letters: n === 0,
      digrams: n < 2,
      trigrams: n < 3,
      indexEntropy: n < 2,
      autocorrelation: n < 2,
      keyLength: keyLength.top === null,
      repeats: repeats.length === 0,
    },
  };
}
