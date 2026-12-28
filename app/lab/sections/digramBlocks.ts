// Block counts for the digram and trigram views of the lab. A block is a non-overlapping run of two or
// three letters. Pure functions, no DOM, no UI imports, so the engine project can check them.
//
// The letters are the lab's uppercase A to Z string (LabModel.letters). Counts use the same cut as
// measureStatistics in app/lab/identify/statistics.ts: blocks of two start at letter 1 (start 0) or
// letter 2 (start 1), and blocks of three start at letter 1. A letter left over at the end is not a block.
import type { NgramRow } from "../model";
import { topNgrams } from "../../analysis/ngram";

const ALPHABET = 26;

// The letters as values 0 to 25.
function valuesOf(letters: string): number[] {
  const values: number[] = [];
  for (let i = 0; i < letters.length; i++) {
    values.push(letters.charCodeAt(i) - 65);
  }
  return values;
}

// The number of blocks of two cut from the start position.
export function blockPairTotal(letters: string, start: 0 | 1): number {
  return Math.max(0, Math.floor((letters.length - start) / 2));
}

// counts[a][b] is how often the block of two letters a then b occurs. The diagonal holds the blocks whose
// two letters are the same.
export function blockPairCounts(letters: string, start: 0 | 1): number[][] {
  const matrix = Array.from({ length: ALPHABET }, () =>
    new Array<number>(ALPHABET).fill(0),
  );
  const values = valuesOf(letters);
  for (let i = start; i + 1 < values.length; i += 2) {
    const a = values[i] ?? 0;
    const b = values[i + 1] ?? 0;
    const row = matrix[a];
    if (row) {
      row[b] = (row[b] ?? 0) + 1;
    }
  }
  return matrix;
}

// The number of blocks of three cut from letter 1.
export function blockTripleTotal(letters: string): number {
  return Math.floor(letters.length / 3);
}

// How often each block of three letters occurs, keyed by the three uppercase letters.
export function blockTripleCounts(letters: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (let i = 0; i + 2 < letters.length; i += 3) {
    const key = letters.slice(i, i + 3);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

// The most common blocks, highest count first and ties alphabetical, with each share as a percentage of
// all blocks. Reuses topNgrams, so the order matches the lab's digram and trigram lists.
export function topBlocks(
  counts: ReadonlyMap<string, number>,
  total: number,
  rows: number,
): NgramRow[] {
  return topNgrams(counts, rows).map((row) => ({
    ngram: row.ngram,
    count: row.count,
    share: total === 0 ? 0 : (100 * row.count) / total,
  }));
}
