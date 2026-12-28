// Checks the three timing files the pages read against the rules of plan 04-24. The test reads the committed
// files and the budget; it measures nothing and changes no value. Until the real timing run writes the files,
// the provisional checks fail, as expected.
import { describe, expect, test } from "vitest";
import enigmaTiming from "../../app/algorithms/enigma/timing.json";
import { PLAYFAIR_LETTER_ITERATION_BUDGET } from "../../app/algorithms/playfair/attacks/budget";
import playfairTiming from "../../app/algorithms/playfair/timing.json";
import identifyTiming from "../../app/lab/identify/timing.json";

const LENGTHS = ["100", "200", "300", "400", "600", "1000"];
const SCORERS = ["quadgram", "letterPairs"] as const;
// The grid plan 04-19 measured. A lowering step can only land on one of these values.
const GRID = [500000000, 1000000000, 1500000000, 2000000000, 3000000000];
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

interface Cell {
  medianMs: number | null;
  maxMs: number;
  trials: number;
  iterations: number;
  loadMs?: number;
  aboveTarget?: boolean;
  overLimit?: boolean;
}

interface Lowering {
  from: number;
  to: number;
  reason: string;
}

const cells = playfairTiming.lengths as unknown as Record<
  string,
  Record<(typeof SCORERS)[number], Cell>
>;
const lowered = playfairTiming.lowered as unknown as Lowering[];

// Every string value in a parsed file, at any depth.
function stringValues(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringValues);
  if (value !== null && typeof value === "object") {
    return Object.values(value).flatMap(stringValues);
  }
  return [];
}

describe("Playfair timing", () => {
  test("has the six lengths, and each length has a quadgram and a letter-pair cell", () => {
    expect(Object.keys(cells).sort()).toEqual([...LENGTHS].sort());
    for (const length of LENGTHS) {
      for (const scorer of SCORERS) {
        expect(cells[length]?.[scorer]).toBeDefined();
      }
    }
  });

  test("the budget recorded is the budget budget.ts holds", () => {
    expect(playfairTiming.budget).toBe(PLAYFAIR_LETTER_ITERATION_BUDGET);
  });

  test("each cell has a median at or below its maximum and three trials, or a null median when over limit", () => {
    for (const length of LENGTHS) {
      for (const scorer of SCORERS) {
        const cell = cells[length]?.[scorer];
        if (cell === undefined)
          throw new Error(`missing cell ${length} ${scorer}`);
        expect(cell.trials).toBe(playfairTiming.trials);
        if (cell.overLimit === true) {
          expect(cell.medianMs).toBeNull();
        } else {
          expect(typeof cell.medianMs).toBe("number");
          expect(cell.medianMs as number).toBeLessThanOrEqual(cell.maxMs);
        }
      }
    }
  });

  test("no maximum is over 20 seconds unless the cell is over limit with a null median", () => {
    for (const length of LENGTHS) {
      for (const scorer of SCORERS) {
        const cell = cells[length]?.[scorer];
        if (cell === undefined)
          throw new Error(`missing cell ${length} ${scorer}`);
        if (cell.overLimit === true) {
          expect(cell.maxMs).toBeGreaterThan(playfairTiming.hardMs);
        } else {
          expect(cell.maxMs).toBeLessThanOrEqual(playfairTiming.hardMs);
        }
      }
    }
  });

  test("a cell with a maximum above 15 seconds carries aboveTarget true", () => {
    for (const length of LENGTHS) {
      for (const scorer of SCORERS) {
        const cell = cells[length]?.[scorer];
        if (cell === undefined)
          throw new Error(`missing cell ${length} ${scorer}`);
        if (cell.maxMs > playfairTiming.targetMs) {
          expect(cell.aboveTarget).toBe(true);
        }
      }
    }
  });

  test("the lowered list is an ordered chain of lowering steps that ends at the recorded budget", () => {
    let previous: number | undefined;
    for (const step of lowered) {
      expect(GRID).toContain(step.to);
      expect(step.to).toBeLessThan(step.from);
      if (previous !== undefined) expect(step.from).toBe(previous);
      previous = step.to;
    }
    if (lowered.length > 0) {
      expect(lowered[lowered.length - 1]?.to).toBe(playfairTiming.budget);
    }
  });

  test("the file is no longer provisional and carries no note", () => {
    expect(playfairTiming).not.toHaveProperty("provisional");
    expect(playfairTiming).not.toHaveProperty("note");
  });
});

describe("Enigma timing", () => {
  test("stage 2 is timed at 300 letters with 20 candidates, 20 restarts and three runs", () => {
    expect(enigmaTiming.letters).toBe(300);
    expect(enigmaTiming.stage2.candidates).toBe(20);
    expect(enigmaTiming.stage2.restarts).toBe(20);
    expect(enigmaTiming.stage2.runs).toBe(3);
    expect(enigmaTiming.stage2.medianMs).toBeLessThanOrEqual(
      enigmaTiming.stage2.maxMs,
    );
  });

  test("stage 1 has a build time and a search time from three runs", () => {
    expect(typeof enigmaTiming.stage1.buildMs).toBe("number");
    expect(typeof enigmaTiming.stage1.searchMs).toBe("number");
    expect(enigmaTiming.stage1.runs).toBe(3);
  });

  test("the file is no longer provisional and carries no note", () => {
    expect(enigmaTiming).not.toHaveProperty("provisional");
    expect(enigmaTiming).not.toHaveProperty("note");
  });
});

describe("Identify timing", () => {
  test("the decision is main thread at a median of 100 ms or less, and worker above it", () => {
    const expected =
      identifyTiming.medianMs <= identifyTiming.targetMs
        ? "main thread"
        : "worker";
    expect(identifyTiming.decision).toBe(expected);
  });

  test("there is one run time per trial, and the median lies between the smallest and largest", () => {
    expect(identifyTiming.runsMs).toHaveLength(identifyTiming.trials);
    expect(Math.min(...identifyTiming.runsMs)).toBeLessThanOrEqual(
      identifyTiming.medianMs,
    );
    expect(identifyTiming.medianMs).toBeLessThanOrEqual(identifyTiming.maxMs);
  });
});

describe("the three timing files", () => {
  const files: Record<
    string,
    { asOf: unknown; browser?: unknown; cores?: unknown; node?: unknown }
  > = {
    playfair: playfairTiming,
    enigma: enigmaTiming,
    identify: identifyTiming,
  };

  test("hold no absolute path and no corpus text", () => {
    for (const file of Object.values(files)) {
      for (const text of stringValues(file)) {
        expect(text).not.toMatch(/\/home\//);
        expect(text).not.toMatch(/[A-Za-z]{30,}/);
      }
    }
  });

  test("record the date, the browser, the core count and the Node version", () => {
    for (const file of Object.values(files)) {
      expect(file.asOf).toMatch(ISO_DATE);
      expect(typeof file.browser).toBe("string");
      expect(typeof file.cores).toBe("number");
      expect(typeof file.node).toBe("string");
    }
  });
});
