// N-gram counting and quadgram scoring for the substitution search and the text lab. Pure
// functions, no DOM.
//
// The quadgram table is app/analysis/data/english-quadgrams.q8, built by scripts/gen-quadgram-table.mjs
// from Moby-Dick (Project Gutenberg eBook 2701). This module does not load that file. The search
// worker reads the bytes and passes them in, so the table stays out of the main bundle.

const ALPHABET = 26;

// Number of entries in the quadgram table, one per four-letter sequence (26 to the power 4).
export const QUADGRAM_TABLE_SIZE = ALPHABET * ALPHABET * ALPHABET * ALPHABET;

// The value of one quantised byte q, using the range lo to hi with 255 steps.
export function dequantise(q: number, lo: number, hi: number): number {
  return lo + (q * (hi - lo)) / 255;
}

// Dequantise every byte of a quadgram table. The result has one log10 value per quadgram.
export function dequantiseTable(
  bytes: Uint8Array,
  lo: number,
  hi: number,
): Float64Array {
  if (bytes.length !== QUADGRAM_TABLE_SIZE) {
    throw new RangeError(
      `quadgram table must have ${QUADGRAM_TABLE_SIZE} bytes, got ${bytes.length}`,
    );
  }
  const table = new Float64Array(QUADGRAM_TABLE_SIZE);
  for (let i = 0; i < bytes.length; i++) {
    table[i] = dequantise(bytes[i] ?? 0, lo, hi);
  }
  return table;
}

// The letters A to Z as values 0 to 25, after case folding. Every other character is dropped,
// including accented letters. There is no Unicode normalisation.
export function letterValues(text: string): number[] {
  const values: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) {
      values.push(code - 65);
    } else if (code >= 97 && code <= 122) {
      values.push(code - 97);
    }
  }
  return values;
}

// Counts of consecutive letter pairs in a text, as a 26 by 26 matrix: counts[a][b] is how often
// letter b follows letter a (0 = A ... 25 = Z). Letters are taken from letterValues, so pairs can
// span a removed space or punctuation mark, as in the bigram table. Fewer than two letters gives an
// all-zero matrix.
export function digramCounts(text: string): number[][] {
  const matrix = Array.from({ length: ALPHABET }, () =>
    new Array<number>(ALPHABET).fill(0),
  );
  const v = letterValues(text);
  for (let i = 0; i + 1 < v.length; i++) {
    const a = v[i] ?? 0;
    const b = v[i + 1] ?? 0;
    const row = matrix[a];
    if (row) {
      row[b] = (row[b] ?? 0) + 1;
    }
  }
  return matrix;
}

// Counts of each run of three consecutive letters, keyed by the three uppercase letters.
// Fewer than three letters gives an empty map.
export function trigramCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  const v = letterValues(text);
  for (let i = 0; i + 2 < v.length; i++) {
    const key = String.fromCharCode(
      65 + (v[i] ?? 0),
      65 + (v[i + 1] ?? 0),
      65 + (v[i + 2] ?? 0),
    );
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

// The n most frequent n-grams, highest count first. Ties are ordered alphabetically.
export function topNgrams(
  counts: ReadonlyMap<string, number>,
  n: number,
): { ngram: string; count: number }[] {
  const entries = [...counts.entries()].map(([ngram, count]) => ({
    ngram,
    count,
  }));
  entries.sort(byCountThenName);
  return entries.slice(0, Math.max(0, n));
}

function byCountThenName(
  x: { ngram: string; count: number },
  y: { ngram: string; count: number },
): number {
  if (x.count !== y.count) {
    return y.count - x.count;
  }
  if (x.ngram === y.ngram) {
    return 0;
  }
  return x.ngram < y.ngram ? -1 : 1;
}

// The sum of table values over every window of four consecutive letters.
// Returns null when there are fewer than four letters, because no window exists.
export function quadgramScore(
  letters: string,
  table: Float64Array,
): number | null {
  const v = letterValues(letters);
  if (v.length < 4) {
    return null;
  }
  let total = 0;
  for (let i = 0; i + 3 < v.length; i++) {
    const a = v[i] ?? 0;
    const b = v[i + 1] ?? 0;
    const c = v[i + 2] ?? 0;
    const d = v[i + 3] ?? 0;
    total += table[((a * ALPHABET + b) * ALPHABET + c) * ALPHABET + d] ?? 0;
  }
  return total;
}
