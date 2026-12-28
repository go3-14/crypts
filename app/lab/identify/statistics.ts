// The nine statistics that identify a cipher family. Pure functions, no DOM, no file reads.
//
// The arithmetic is ported from the research stats function (m5-identify), so the committed
// profiles and the accuracy figures stay comparable with the research. The IoC and the English
// letter shares come from the shared analysis modules, not from copies.
import bigramData from "../../analysis/data/english-bigrams.json";
import { ENGLISH_FREQUENCY_PERCENT } from "../../analysis/english";
import { indexOfCoincidence } from "../../analysis/ioc";

// The statistic keys, in the order the ranking reports them.
export const STATISTIC_NAMES = [
  "ioc",
  "peak",
  "chi2n",
  "sortedL1",
  "digPer",
  "blk2e",
  "blk2o",
  "dbl2e",
  "blk3",
] as const;

export type StatisticName = (typeof STATISTIC_NAMES)[number];

// One value per statistic. A value is null when the text is too short for that statistic.
export type Measurements = Record<StatisticName, number | null>;

// Every statistic except the IoC needs at least this many letters. Below it they are null.
export const STATISTIC_MIN_LETTERS = 50;

// The periodic peak looks at key lengths from 2 to 20 only.
const PERIOD_MIN = 2;
const PERIOD_MAX = 20;

const ALPHABET = 26;
const ENGLISH_SORTED: readonly number[] = [...ENGLISH_FREQUENCY_PERCENT].sort(
  (a, b) => b - a,
);

// Log10 probability of each neighbouring pair, from the Moby-Dick pair counts. Same form as the
// research table: log10(max(count, 0.01) / pairs). Index a * 26 + b.
const PAIR_LOG10 = buildPairLog10();

function buildPairLog10(): Float64Array {
  const table = new Float64Array(ALPHABET * ALPHABET);
  for (let a = 0; a < ALPHABET; a++) {
    for (let b = 0; b < ALPHABET; b++) {
      const count = bigramData.counts[a]?.[b] ?? 0;
      table[a * ALPHABET + b] = Math.log10(
        Math.max(count, 0.01) / bigramData.pairs,
      );
    }
  }
  return table;
}

// The IoC of a list of letter values (0 to 25), through the shared IoC helper.
function iocOf(values: readonly number[]): number | null {
  let letters = "";
  for (const value of values) {
    letters += String.fromCharCode(65 + value);
  }
  return indexOfCoincidence(letters);
}

// The key length with the highest mean IoC of its letter columns, for key lengths 2 to 20, with that mean. The
// smallest length wins a tie. Null when no length has a column of two letters or more.
export function keyLengthPeak(
  values: readonly number[],
): { value: number; period: number } | null {
  const n = values.length;
  let best: { value: number; period: number } | null = null;
  for (let period = PERIOD_MIN; period <= PERIOD_MAX; period++) {
    let total = 0;
    let columns = 0;
    for (let col = 0; col < period; col++) {
      const column: number[] = [];
      for (let i = col; i < n; i += period) {
        column.push(values[i] ?? 0);
      }
      if (column.length >= 2) {
        const value = iocOf(column);
        if (value !== null) {
          total += value;
          columns++;
        }
      }
    }
    if (columns > 0) {
      const mean = total / columns;
      if (best === null || mean > best.value) {
        best = { value: mean, period };
      }
    }
  }
  return best;
}

// The IoC of the non-overlapping blocks of two, cut from a start position.
function blockPairMatch(
  values: readonly number[],
  start: number,
): number | null {
  const n = values.length;
  const counts = new Float64Array(ALPHABET * ALPHABET);
  let blocks = 0;
  for (let i = start; i + 1 < n; i += 2) {
    const index = (values[i] ?? 0) * ALPHABET + (values[i + 1] ?? 0);
    counts[index] = (counts[index] ?? 0) + 1;
    blocks++;
  }
  if (blocks <= 1) {
    return null;
  }
  let same = 0;
  for (let k = 0; k < counts.length; k++) {
    same += (counts[k] ?? 0) * ((counts[k] ?? 0) - 1);
  }
  return same / (blocks * (blocks - 1));
}

// The share of blocks of two, cut from letter 1, whose two letters are the same.
function doubleLetterShare(values: readonly number[]): number | null {
  const n = values.length;
  let pairs = 0;
  let doubles = 0;
  for (let i = 0; i + 1 < n; i += 2) {
    pairs++;
    if (values[i] === values[i + 1]) {
      doubles++;
    }
  }
  return pairs > 0 ? doubles / pairs : null;
}

// The IoC of the non-overlapping blocks of three, cut from letter 1.
function blockTripleMatch(values: readonly number[]): number | null {
  const n = values.length;
  const counts = new Float64Array(ALPHABET * ALPHABET * ALPHABET);
  let blocks = 0;
  for (let i = 0; i + 2 < n; i += 3) {
    const index =
      ((values[i] ?? 0) * ALPHABET + (values[i + 1] ?? 0)) * ALPHABET +
      (values[i + 2] ?? 0);
    counts[index] = (counts[index] ?? 0) + 1;
    blocks++;
  }
  if (blocks <= 1) {
    return null;
  }
  let same = 0;
  for (let k = 0; k < counts.length; k++) {
    same += (counts[k] ?? 0) * ((counts[k] ?? 0) - 1);
  }
  return same / (blocks * (blocks - 1));
}

// Measures the nine statistics of a text. The input is the letters of the text as integers 0 to 25.
// The caller passes at most the analysis character limit, so the work is bounded.
export function measureStatistics(values: readonly number[]): Measurements {
  const n = values.length;
  const ioc = iocOf(values);

  if (n < STATISTIC_MIN_LETTERS) {
    return {
      ioc,
      peak: null,
      chi2n: null,
      sortedL1: null,
      digPer: null,
      blk2e: null,
      blk2o: null,
      dbl2e: null,
      blk3: null,
    };
  }

  const counts = new Array<number>(ALPHABET).fill(0);
  for (const value of values) {
    counts[value] = (counts[value] ?? 0) + 1;
  }

  // Identity chi-squared per letter against English.
  let chi = 0;
  for (let i = 0; i < ALPHABET; i++) {
    const expected = (n * (ENGLISH_FREQUENCY_PERCENT[i] ?? 0)) / 100;
    chi += ((counts[i] ?? 0) - expected) ** 2 / expected;
  }

  // Sorted letter shares, as an L1 distance from the sorted English shares, in percentage points.
  const shares = counts.map((c) => (100 * c) / n).sort((a, b) => b - a);
  let sortedL1 = 0;
  for (let i = 0; i < ALPHABET; i++) {
    sortedL1 += Math.abs((shares[i] ?? 0) - (ENGLISH_SORTED[i] ?? 0));
  }

  // Mean English pair score over every neighbouring pair.
  let pairScore = 0;
  for (let i = 0; i + 1 < n; i++) {
    pairScore +=
      PAIR_LOG10[(values[i] ?? 0) * ALPHABET + (values[i + 1] ?? 0)] ?? 0;
  }

  return {
    ioc,
    peak: keyLengthPeak(values)?.value ?? null,
    chi2n: chi / n,
    sortedL1,
    digPer: pairScore / Math.max(1, n - 1),
    blk2e: blockPairMatch(values, 0),
    blk2o: blockPairMatch(values, 1),
    dbl2e: doubleLetterShare(values),
    blk3: blockTripleMatch(values),
  };
}
