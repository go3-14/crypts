import { expect, test } from "vitest";
import {
  blockPairCounts,
  blockPairTotal,
  blockTripleCounts,
  blockTripleTotal,
  topBlocks,
} from "../../app/lab/sections/digramBlocks";
import { measureStatistics } from "../../app/lab/identify/statistics";

function sumOf(matrix: readonly (readonly number[])[]): number {
  return matrix.reduce((sum, row) => sum + row.reduce((a, b) => a + b, 0), 0);
}

// The pair-match chance from a grid of block counts, as measureStatistics defines it.
function matchChance(counts: readonly number[], blocks: number): number {
  let same = 0;
  for (const c of counts) same += c * (c - 1);
  return same / (blocks * (blocks - 1));
}

test("blocks of two from letter 1 are the non-overlapping pairs starting at the first letter", () => {
  const counts = blockPairCounts("ABABAB", 0);
  expect(counts[0]?.[1]).toBe(3);
  expect(blockPairTotal("ABABAB", 0)).toBe(3);
  expect(sumOf(counts)).toBe(3);
});

test("blocks of two from letter 2 start at the second letter", () => {
  const counts = blockPairCounts("ABABAB", 1);
  expect(counts[1]?.[0]).toBe(2);
  expect(blockPairTotal("ABABAB", 1)).toBe(2);
  expect(sumOf(counts)).toBe(2);
});

test("a trailing letter with no partner is not a block", () => {
  expect(blockPairTotal("ABCDE", 0)).toBe(2);
  expect(blockPairTotal("ABCDE", 1)).toBe(2);
  expect(sumOf(blockPairCounts("ABCDE", 0))).toBe(2);
});

test("the diagonal of the block grid holds the blocks whose two letters are the same", () => {
  const counts = blockPairCounts("AABBCCD", 0);
  let diagonal = 0;
  for (let i = 0; i < 26; i++) diagonal += counts[i]?.[i] ?? 0;
  expect(diagonal).toBe(3);
  expect(blockPairTotal("AABBCCD", 0)).toBe(3);
});

test("blocks of three from letter 1 are counted by their three letters", () => {
  const counts = blockTripleCounts("ABCABCAB");
  expect(counts.get("ABC")).toBe(2);
  expect(counts.get("AB")).toBeUndefined();
  expect(blockTripleTotal("ABCABCAB")).toBe(2);
});

test("the top blocks list the most common first, ties alphabetically, with shares of all blocks", () => {
  // Fifteen letters make five blocks of three from letter 1: XYZ, ABC, ABC, QQQ, QQQ.
  const text = "XYZABCABCQQQQQQ";
  const total = blockTripleTotal(text);
  expect(total).toBe(5);
  const rows = topBlocks(blockTripleCounts(text), total, 10);
  expect(rows.map((row) => row.ngram)).toEqual(["ABC", "QQQ", "XYZ"]);
  expect(rows[0]?.count).toBe(2);
  expect(rows[0]?.share).toBeCloseTo(40, 10);
  expect(rows[1]?.share).toBeCloseTo(40, 10);
  expect(rows[2]?.share).toBeCloseTo(20, 10);
});

test("the top blocks list is cut at the row limit", () => {
  const text = "AAABBBCCCDDDEEEFFFGGG";
  expect(
    topBlocks(blockTripleCounts(text), blockTripleTotal(text), 3),
  ).toHaveLength(3);
});

test("the block grids reproduce the shared statistics for the same text", () => {
  const passage =
    "it is a truth universally acknowledged that a single man in possession of a good fortune must be in want of a wife";
  const letters = passage.replace(/[^a-z]/gi, "").toUpperCase();
  const values = Array.from(letters, (letter) => letter.charCodeAt(0) - 65);
  const measured = measureStatistics(values);

  const from1 = blockPairCounts(letters, 0);
  const from2 = blockPairCounts(letters, 1);
  const blocks1 = blockPairTotal(letters, 0);
  const blocks2 = blockPairTotal(letters, 1);
  expect(matchChance(from1.flat(), blocks1)).toBeCloseTo(
    measured.blk2e ?? NaN,
    12,
  );
  expect(matchChance(from2.flat(), blocks2)).toBeCloseTo(
    measured.blk2o ?? NaN,
    12,
  );
  let diagonal = 0;
  for (let i = 0; i < 26; i++) diagonal += from1[i]?.[i] ?? 0;
  expect(diagonal / blocks1).toBeCloseTo(measured.dbl2e ?? NaN, 12);

  const triples = blockTripleCounts(letters);
  const tripleTotal = blockTripleTotal(letters);
  expect(matchChance([...triples.values()], tripleTotal)).toBeCloseTo(
    measured.blk3 ?? NaN,
    12,
  );
});
