// Checks the committed columnar rates against their own rules. The rates come from scripts/measure-columnar.mjs,
// which is not run here. The test reads the committed file and the script's corpus constant.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import data from "../../app/algorithms/columnar-transposition/attacks/reliability.json";
import {
  columnarReliabilityAt,
  columnarReliabilityCopy,
  reliabilityFor,
} from "../../app/algorithms/columnar-transposition/reliability";

type Row = (typeof data.rows)[number];

const SCRIPT = readFileSync(
  new URL("../../scripts/measure-columnar.mjs", import.meta.url),
  "utf8",
);
const SCRIPT_CORPUS_SHA256 = /COLUMNAR_CORPUS_SHA256 =\s*"([0-9a-f]{64})"/.exec(
  SCRIPT,
)?.[1];

const WIDTHS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const LENGTHS = [50, 100, 200, 400];

function rowAt(width: number, letters: number): Row | undefined {
  return data.rows.find(
    (row) => row.width === width && row.letters === letters,
  );
}

describe("committed columnar reliability", () => {
  it("holds 44 cells, one for each width from 2 to 12 at each length from 50 to 400", () => {
    expect(data.rows).toHaveLength(44);
    for (const width of WIDTHS) {
      for (const letters of LENGTHS) {
        expect(rowAt(width, letters)).toMatchObject({ width, letters });
      }
    }
  });

  it("keeps every rate between 0 and 1, and each rate equals its successes over the texts", () => {
    for (const row of data.rows) {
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
    for (const row of data.rows) {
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
    expect(data.source.corpusSha256).toBe(SCRIPT_CORPUS_SHA256);
  });

  it("states the product climb, not the research swap-only climb", () => {
    expect(data.measure.climb).toContain("insert and swap moves");
    expect(data.measure.climb).toContain("not the research swap-only climb");
  });
});

describe("columnar reliability lookup", () => {
  it("reads a measured cell with its texts and successes", () => {
    const row = rowAt(8, 200);
    expect(row).toMatchObject({ width: 8, letters: 200 });
    const lookup = reliabilityFor("order", 8, 200);
    expect(lookup.status).toBe("measured");
    expect(lookup.successes).toBe(row?.orderSuccesses);
    expect(lookup.texts).toBe(20);
  });

  it("returns not-measured for width 13 with the width sentence", () => {
    const lookup = reliabilityFor("width", 13, 200);
    expect(lookup.status).toBe("not-measured");
    expect(lookup.note).toBe(
      "Not measured for width 13 at 200 letters. The search runs anyway.",
    );
  });

  it("returns not-measured below the shortest measured length", () => {
    const lookup = reliabilityFor("width", 8, 30);
    expect(lookup.status).toBe("not-measured");
    expect(lookup.note).toBe(
      "Not measured below 50 letters. The search runs anyway.",
    );
  });

  it("names a length that is not in the table, and gives no rate for it", () => {
    const lookup = reliabilityFor("order", 5, 75);
    expect(lookup.status).toBe("not-measured");
    expect(lookup.successes).toBeNull();
  });
});

describe("columnar reliability for a length, over widths 2 to 12", () => {
  it("adds the eleven widths of one length: 220 texts at 200 letters", () => {
    const lookup = columnarReliabilityAt(200);
    expect(lookup).not.toBeNull();
    const rows = data.rows.filter((row) => row.letters === 200);
    expect(rows).toHaveLength(11);
    expect(lookup?.texts).toBe(220);
    expect(lookup?.widthSuccesses).toBe(
      rows.reduce((sum, row) => sum + row.widthSuccesses, 0),
    );
    expect(lookup?.orderSuccesses).toBe(
      rows.reduce((sum, row) => sum + row.orderSuccesses, 0),
    );
  });

  it("reads the next shorter measured length between two lengths, and gives nothing below 50", () => {
    expect(columnarReliabilityAt(75)?.measuredLength).toBe(50);
    expect(columnarReliabilityAt(30)).toBeNull();
  });

  it("states the figures, the widths they cover and one band sentence, and names no width", () => {
    const copy = columnarReliabilityCopy(200);
    expect(copy.body).toContain(
      "At 200 letters, the width was exact in 220 of 220 runs.",
    );
    expect(copy.body).toContain(
      "These counts cover widths 2 to 12 together, so they do not show the width of this text.",
    );
    expect(copy.body).toMatch(/ (Usually works|Marginal|Often fails)\.$/);
    expect(columnarReliabilityCopy(30).body).toBe(
      "Not measured below 50 letters. The search runs anyway.",
    );
  });
});
