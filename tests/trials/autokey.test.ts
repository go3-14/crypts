// The Autokey measurement file (plan 04-18). It reads the committed reliability file and the script that
// wrote it, and checks that they agree. Nothing here measures anything: the rates are read from the file,
// never typed, and the attacks are not run.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import reliabilityJson from "../../app/algorithms/autokey/attacks/reliability.json";
import {
  reliabilityFor,
  type AutokeyTable,
} from "../../app/algorithms/autokey/reliability";

const table = reliabilityJson as unknown as AutokeyTable;
const SCRIPT_PATH = fileURLToPath(
  new URL("../../scripts/measure-autokey.mjs", import.meta.url),
);

function scriptCorpusSha256(): string {
  const match = /CORPUS_SHA256 =\s*"([0-9a-f]{64})"/.exec(
    readFileSync(SCRIPT_PATH, "utf8"),
  );
  if (match === null)
    throw new Error("no CORPUS_SHA256 constant in the script");
  return match[1] ?? "";
}

describe("autokey reliability file", () => {
  it("holds rates that are numbers between 0 and 1", () => {
    expect(table.rows.length).toBeGreaterThan(0);
    for (const row of table.rows) {
      expect(typeof row.rate).toBe("number");
      expect(row.rate).toBeGreaterThanOrEqual(0);
      expect(row.rate).toBeLessThanOrEqual(1);
    }
  });

  it("gives every rate as successes over texts, with the stated texts count", () => {
    for (const row of table.rows) {
      expect(row.texts).toBe(20);
      expect(row.successes).toBeGreaterThanOrEqual(0);
      expect(row.successes).toBeLessThanOrEqual(row.texts);
      expect(row.rate).toBeCloseTo(row.successes / row.texts, 12);
    }
  });

  it("holds the research cells of the primer hill climb at 100 letters", () => {
    for (const primer of [3, 6, 9, 10, 12]) {
      const cell = table.rows.find(
        (row) =>
          row.method === "primer-hill-climb" &&
          row.primerLength === primer &&
          row.letters === 100,
      );
      expect(cell, `primer ${primer} at 100 letters`).toBeDefined();
    }
  });

  it("records the corpus hash that the script refuses to run without", () => {
    expect(table.rows.length).toBe(132);
    const source = (reliabilityJson as { source: { corpusSha256: string } })
      .source;
    expect(source.corpusSha256).toBe(scriptCorpusSha256());
  });

  it("returns not-measured for a primer length the file does not hold", () => {
    const outside = reliabilityFor("primer-hill-climb", 13, 100);
    expect(outside.status).toBe("not-measured");
    expect(outside.band).toBe("not-measured");
    expect(outside.rate).toBeNull();
    expect(outside.note).toBe(
      "Not measured for primer 13 at 100 letters. The search runs anyway.",
    );
  });

  it("returns the measured band for a cell the file holds, and no rate for a missing one", () => {
    const measured = reliabilityFor("primer-hill-climb", 6, 100);
    expect(measured.status).toBe("measured");
    expect(measured.texts).toBe(20);
    expect(measured.note).toBe("");
    const missing = reliabilityFor("primer-hill-climb", 6, 75);
    expect(missing.status).toBe("not-measured");
    expect(missing.rate).toBeNull();
  });
});
