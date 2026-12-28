// Checks the committed letter pair rates against their own rules. The rates come from scripts/measure-columnar.mjs
// with --scorer digram, which is not run here. The file is read, and it is checked against the quadgram file: the
// same cells, texts and seed, so the two rows of a cell are comparable.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import digram from "../../app/algorithms/columnar-transposition/attacks/reliability-digram.json";
import quadgram from "../../app/algorithms/columnar-transposition/attacks/reliability.json";

type Row = (typeof digram.rows)[number];

const SCRIPT = readFileSync(
  new URL("../../scripts/measure-columnar.mjs", import.meta.url),
  "utf8",
);
const SCRIPT_CORPUS_SHA256 = /COLUMNAR_CORPUS_SHA256 =\s*"([0-9a-f]{64})"/.exec(
  SCRIPT,
)?.[1];

const WIDTHS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const LENGTHS = [50, 100, 200, 400];

function rowIn(rows: readonly Row[], width: number, letters: number) {
  return rows.find((row) => row.width === width && row.letters === letters);
}

describe("committed letter pair reliability", () => {
  it("holds 44 cells, one for each width from 2 to 12 at each length from 50 to 400", () => {
    expect(digram.rows).toHaveLength(44);
    for (const width of WIDTHS) {
      for (const letters of LENGTHS) {
        expect(rowIn(digram.rows, width, letters)).toMatchObject({
          width,
          letters,
        });
      }
    }
  });

  it("has the same cells, texts and seed as the quadgram file", () => {
    expect(digram.seed).toBe(quadgram.seed);
    expect(
      digram.rows.map((row) => [row.width, row.letters, row.texts]),
    ).toEqual(quadgram.rows.map((row) => [row.width, row.letters, row.texts]));
  });

  it("keeps every rate between 0 and 1, and each rate equals its successes over the texts", () => {
    for (const row of digram.rows) {
      expect(row.widthRate).toBeGreaterThanOrEqual(0);
      expect(row.widthRate).toBeLessThanOrEqual(1);
      expect(row.orderRate).toBeGreaterThanOrEqual(0);
      expect(row.orderRate).toBeLessThanOrEqual(1);
      expect(row.widthRate).toBe(
        Math.round((row.widthSuccesses / row.texts) * 1000) / 1000,
      );
      expect(row.orderRate).toBe(
        Math.round((row.orderSuccesses / row.texts) * 1000) / 1000,
      );
    }
  });

  it("uses 20 texts in every cell, and the order misses are the search misses plus the scoring misses", () => {
    for (const row of digram.rows) {
      expect(row.texts).toBe(20);
      expect(row.widthSuccesses).toBeLessThanOrEqual(row.texts);
      expect(row.orderSuccesses).toBeLessThanOrEqual(row.texts);
      expect(row.texts - row.orderSuccesses).toBe(
        row.searchMiss + row.scoringMiss,
      );
    }
  });

  it("was measured on the corpus whose SHA-256 the measuring script checks", () => {
    expect(SCRIPT_CORPUS_SHA256).toMatch(/^[0-9a-f]{64}$/);
    expect(digram.source.corpusSha256).toBe(SCRIPT_CORPUS_SHA256);
  });

  it("states that its searches rank by letter pairs, and keeps the product climb", () => {
    expect(digram.measure.scorer).toBe("digram");
    expect(digram.measure.widthRule).toContain("letter pair score");
    expect(digram.measure.climb).toContain("insert and swap moves");
  });

  it("the quadgram file names no scorer, so its record is unchanged", () => {
    expect(quadgram.measure).not.toHaveProperty("scorer");
  });
});
