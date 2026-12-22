// English bigram model that ranks Vigenere candidates. Pure functions, no DOM.
// The counts come from Moby-Dick (Project Gutenberg eBook 2701); the source record is in
// app/analysis/data/english-bigrams.json and the script that reproduces it is scripts/gen-bigram-table.mjs.
import bigramData from "./data/english-bigrams.json";

const ALPHABET = 26;

// Pair counts: BIGRAM_COUNTS[a][b] is how often letter b follows letter a (0 = A ... 25 = Z).
export const BIGRAM_COUNTS: readonly (readonly number[])[] = bigramData.counts;

// Total of each row, computed once.
const ROW_TOTALS: readonly number[] = BIGRAM_COUNTS.map((row) =>
  row.reduce((sum, c) => sum + c, 0),
);

// Log probability of each pair in a flat table, index a * 26 + b. This is the conditional form
// ln((count[a][b] + 1) / (rowTotal[a] + 26)), add-one smoothed over the 26 letters.
const LOG_PROBABILITY = new Float64Array(ALPHABET * ALPHABET);
for (let a = 0; a < ALPHABET; a++) {
  for (let b = 0; b < ALPHABET; b++) {
    const count = BIGRAM_COUNTS[a]?.[b] ?? 0;
    LOG_PROBABILITY[a * ALPHABET + b] = Math.log(
      (count + 1) / ((ROW_TOTALS[a] ?? 0) + ALPHABET),
    );
  }
}

// The log probability of letter b (0 to 25) after letter a (0 to 25).
export function logProbability(a: number, b: number): number {
  return LOG_PROBABILITY[a * ALPHABET + b] ?? Number.NaN;
}

// The mean log probability over consecutive pairs of letter values (0 to 25).
// A sequence with fewer than two values has no score, so the result is null.
export function bigramScore(values: readonly number[]): number | null {
  if (values.length < 2) {
    return null;
  }
  let total = 0;
  for (let i = 1; i < values.length; i++) {
    total += logProbability(values[i - 1] ?? 0, values[i] ?? 0);
  }
  return total / (values.length - 1);
}

// Map the letters A to Z to 0 to 25. Every other character is skipped.
export function toValues(letters: string): number[] {
  const values: number[] = [];
  for (let i = 0; i < letters.length; i++) {
    const code = letters.charCodeAt(i) - 65;
    if (code >= 0 && code < ALPHABET) {
      values.push(code);
    }
  }
  return values;
}
