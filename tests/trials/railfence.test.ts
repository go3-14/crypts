// The rail fence trial (plan 04-21). It reads the committed measurement file and checks it: the cells are
// complete, every rate is successes over texts, the research counts hold their rate, and the lookup reads
// Not measured where the file has no cell. Nothing here measures anything new.
import { describe, expect, it } from "vitest";
import table from "../../app/algorithms/rail-fence/attacks/reliability.json";
import {
  reliabilityFor,
  type RailReliabilityTable,
} from "../../app/algorithms/rail-fence/reliability";

const measured = table as RailReliabilityTable & {
  source: { corpusSha256: string };
  asOf: string;
};
const COUNTS = [2, 3, 4, 5, 6, 7, 8, 9, 10];
const LENGTHS = [50, 100, 200, 400];
const CORPUS_SHA256 =
  "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883";
// The research measured counts 2, 3, 4, 5, 6 and 8 at these lengths. Each must hold a rate of at least 0.9.
const RESEARCH_COUNTS = [2, 3, 4, 5, 6, 8];

function rowFor(rails: number, letters: number) {
  return measured.rows.find(
    (row) => row.rails === rails && row.letters === letters,
  );
}

describe("rail fence reliability file", () => {
  it("holds all 36 cells, one for each count from 2 to 10 at each length", () => {
    expect(measured.rows).toHaveLength(36);
    for (const rails of COUNTS) {
      for (const letters of LENGTHS) {
        expect(rowFor(rails, letters)).toMatchObject({ rails, letters });
      }
    }
  });

  it("gives every cell 20 texts, and each rate equals successes over texts", () => {
    for (const row of measured.rows) {
      expect(row.texts).toBe(20);
      expect(row.successes).toBeGreaterThanOrEqual(0);
      expect(row.successes).toBeLessThanOrEqual(row.texts);
      expect(row.rate).toBe(
        Math.round((row.successes / row.texts) * 1000) / 1000,
      );
    }
  });

  it("holds the research counts at 0.9 or better at every measured length", () => {
    for (const rails of RESEARCH_COUNTS) {
      for (const letters of LENGTHS) {
        expect(rowFor(rails, letters)?.rate ?? 0).toBeGreaterThanOrEqual(0.9);
      }
    }
  });

  it("records the committed corpus digest and the date the rates were measured", () => {
    expect(measured.source.corpusSha256).toBe(CORPUS_SHA256);
    expect(measured.asOf).toBe("2026-12-28");
  });

  it("reads Not measured for a count with no cell, and below the shortest length", () => {
    const eleven = reliabilityFor(11, 100);
    expect(eleven.status).toBe("not-measured");
    expect(eleven.band).toBe("not-measured");
    expect(eleven.reason).toBe("count");

    const short = reliabilityFor(4, 30);
    expect(short.status).toBe("not-measured");
    expect(short.reason).toBe("below");
    expect(short.minLetters).toBe(50);
  });

  it("reads the rate of the largest measured length that is not longer than the text", () => {
    const reading = reliabilityFor(4, 300);
    expect(reading.status).toBe("measured");
    expect(reading.measuredLength).toBe(200);
    expect(reading.rate).toBe(rowFor(4, 200)?.rate);
    expect(reading.successes).toBe(rowFor(4, 200)?.successes);
    expect(reading.texts).toBe(20);
  });
});
