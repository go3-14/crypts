// The Playfair budget trial (plan 04-19). It reads the committed measurement file and checks that the
// budget in budget.ts is the one the stated rule picks from the file's own rows. Nothing is measured here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { PLAYFAIR_LETTER_ITERATION_BUDGET } from "../../app/algorithms/playfair/attacks/budget";
import {
  reliabilityFor,
  type PlayfairReliabilityRow,
  type PlayfairTable,
} from "../../app/algorithms/playfair/reliability";
import {
  bandFor,
  type ReliabilityBand,
} from "../../app/attacks/reliabilityLookup";

const FILE = fileURLToPath(
  new URL(
    "../../app/algorithms/playfair/attacks/reliability.json",
    import.meta.url,
  ),
);
const CORPUS_SHA256 =
  "db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883";
const CANDIDATES = [500000000, 1000000000, 1500000000, 2000000000];
const LENGTHS = [100, 200, 300, 400, 600, 1000];

type Measured = PlayfairTable & {
  asOf: string;
  chosenBy: string;
  candidates: number[];
  source: { corpusSha256: string };
};

const measured = JSON.parse(readFileSync(FILE, "utf8")) as Measured;

// The column band of each length: 100 letters below 0.5, and 200, 300, 400, 600 and 1000 letters at least 0.9.
function columnBand(letters: number): ReliabilityBand {
  return letters === 100 ? "often-fails" : "usually-works";
}

function matchesColumn(bandAt: (letters: number) => ReliabilityBand): boolean {
  return LENGTHS.every((letters) => bandAt(letters) === columnBand(letters));
}

function quadgramBandsAt(budget: number): (letters: number) => ReliabilityBand {
  return (letters) => {
    const row = measured.rows.find(
      (candidate: PlayfairReliabilityRow) =>
        candidate.scorer === "quadgram" &&
        candidate.budget === budget &&
        candidate.letters === letters,
    );
    if (row === undefined) return "not-measured";
    return bandFor(row.successes / row.texts);
  };
}

describe("playfair budget trial", () => {
  it("holds 30 rows: 24 quadgram cells, and 6 digram cells at the chosen budget", () => {
    const quadgram = measured.rows.filter((row) => row.scorer === "quadgram");
    const digram = measured.rows.filter((row) => row.scorer === "digram");
    expect(measured.rows).toHaveLength(30);
    expect(quadgram).toHaveLength(CANDIDATES.length * LENGTHS.length);
    expect(digram).toHaveLength(LENGTHS.length);
    expect(new Set(digram.map((row) => row.budget))).toEqual(
      new Set([measured.chosenBudget]),
    );
    for (const budget of CANDIDATES) {
      for (const letters of LENGTHS) {
        expect(
          quadgram.filter(
            (row) => row.budget === budget && row.letters === letters,
          ),
        ).toHaveLength(1);
      }
    }
  });

  it("holds 20 texts in every row, and each rate is successes over texts", () => {
    for (const row of measured.rows) {
      expect(row.texts).toBe(20);
      expect(row.rate).toBeCloseTo(row.successes / row.texts, 12);
    }
  });

  it("commits the chosen budget that budget.ts holds", () => {
    expect(measured.chosenBudget).toBe(PLAYFAIR_LETTER_ITERATION_BUDGET);
    expect(measured.candidates).toEqual(CANDIDATES);
  });

  it("chooses the smallest candidate whose quadgram bands match the 15 second column, or records the override", () => {
    const matching = CANDIDATES.filter((budget) =>
      matchesColumn(quadgramBandsAt(budget)),
    );
    if (matching.length > 0) {
      expect(measured.chosenBudget).toBe(Math.min(...matching));
      expect(measured.chosenBy).toMatch(/^column rule/);
      return;
    }
    // No candidate meets the column rule in full. The planner chose the candidate with the most lengths in
    // their column band (smallest on a tie), and the file says so.
    const matchCount = (budget: number) =>
      LENGTHS.filter(
        (letters) => quadgramBandsAt(budget)(letters) === columnBand(letters),
      ).length;
    const most = Math.max(...CANDIDATES.map(matchCount));
    const closest = Math.min(
      ...CANDIDATES.filter((budget) => matchCount(budget) === most),
    );
    expect(measured.chosenBudget).toBe(closest);
    expect(measured.chosenBy).toMatch(/^override: no candidate matches/);
  });

  it("records the corpus sha256 the measurement was made from", () => {
    expect(measured.source.corpusSha256).toBe(CORPUS_SHA256);
  });

  it("reads Not measured for a length with no row, and a band for a measured one", () => {
    const missing = reliabilityFor(
      "quadgram",
      150,
      PLAYFAIR_LETTER_ITERATION_BUDGET,
    );
    expect(missing.status).toBe("not-measured");
    expect(missing.note).toBe("Not measured at 150 letters");
    const found = reliabilityFor(
      "quadgram",
      300,
      PLAYFAIR_LETTER_ITERATION_BUDGET,
    );
    expect(found.status).toBe("measured");
    expect(found.texts).toBe(20);
    expect(found.band).toBe(bandFor((found.successes ?? 0) / 20));
  });
});
