import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
import bigramData from "../../app/analysis/data/english-bigrams.json";
import { measureStatistics } from "../../app/lab/identify/statistics";
import reference from "../../app/lab/data/english-digram-reference.json";

// The reference file is numbers and source metadata only. Its values come from
// scripts/gen-english-digram-reference.mjs, which reads Moby-Dick through CORPUS_REF_FILE. The corpus
// is not in the repository, so these tests check the file's shape and bounds, and the shared statistic.

const RAW = readFileSync(
  new URL("../../app/lab/data/english-digram-reference.json", import.meta.url),
  "utf8",
);

function allStrings(value: unknown, found: string[] = []): string[] {
  if (typeof value === "string") {
    found.push(value);
  } else if (typeof value === "object" && value !== null) {
    for (const item of Object.values(value)) {
      allStrings(item, found);
    }
  }
  return found;
}

// The letters A to Z of a text as values 0 to 25, after case folding.
function valuesOf(text: string): number[] {
  return Array.from(
    text.replace(/[^a-z]/gi, "").toUpperCase(),
    (letter) => letter.charCodeAt(0) - 65,
  );
}

test("the source block names the book and records the corpus digest and letter count", () => {
  expect(reference.source.title).toBe("Moby-Dick; or, The Whale");
  expect(reference.source.url).toContain("2701");
  expect(reference.source.licence).toContain("eBook 2701");
  expect(reference.source.corpusSha256).toMatch(/^[0-9a-f]{64}$/);
  expect(Number.isInteger(reference.source.corpusLetters)).toBe(true);
  expect(reference.source.corpusLetters).toBeGreaterThan(100000);
});

test("the file holds no corpus text and no local path", () => {
  for (const text of allStrings(reference)) {
    expect(text.length).toBeLessThanOrEqual(200);
  }
  expect(RAW).not.toContain("/home/");
  expect(RAW).not.toContain("gsd-handoff");
  expect(RAW).not.toContain("CORPUS_REF_FILE");
});

test("the mean pair score lies between the uniform chance value and the most common pair", () => {
  // Pair log probabilities as measureStatistics uses them: log10 of the pair share, floored at 0.01.
  const chance = Math.log10(1 / (26 * 26));
  let largest = -Infinity;
  for (const row of bigramData.counts) {
    for (const count of row) {
      largest = Math.max(
        largest,
        Math.log10(Math.max(count, 0.01) / bigramData.pairs),
      );
    }
  }
  expect(Number.isFinite(reference.meanPairScore)).toBe(true);
  expect(reference.meanPairScore).toBeGreaterThan(chance);
  expect(reference.meanPairScore).toBeLessThan(largest);
});

test("the block statistics are finite shares from 0 to 1", () => {
  for (const value of Object.values(reference.blocks)) {
    expect(Number.isFinite(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(1);
  }
});

test("the shared pair-score statistic equals a direct mean over neighbouring pairs", () => {
  // A fixed passage, so the check needs no corpus. The direct mean uses the same table and formula as
  // the statistic, written out here so a change to either one shows up.
  const passage =
    "the quick brown fox jumps over the lazy dog while the rain falls on the old stone wall";
  const values = valuesOf(`${passage} ${passage} ${passage}`);
  let total = 0;
  for (let i = 0; i + 1 < values.length; i++) {
    const count = bigramData.counts[values[i] ?? 0]?.[values[i + 1] ?? 0] ?? 0;
    total += Math.log10(Math.max(count, 0.01) / bigramData.pairs);
  }
  expect(measureStatistics(values).digPer).toBeCloseTo(
    total / (values.length - 1),
    12,
  );
});
