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
