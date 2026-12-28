// The Playfair reliability lookup. Every count it reads comes from attacks/reliability.json, which
// scripts/measure-playfair.mjs writes from the product search. This module types no rate: the band is
// computed from the stored rate by bandFor. Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import { bandFor, type ReliabilityBand } from "../../attacks/reliabilityLookup";

export type PlayfairScorer = "quadgram" | "digram";

export interface PlayfairReliabilityRow {
  readonly scorer: PlayfairScorer;
  readonly budget: number;
  readonly letters: number;
  readonly texts: number;
  readonly successes: number;
  readonly rate: number;
}

export interface PlayfairTable {
  readonly chosenBudget: number;
  readonly rows: readonly PlayfairReliabilityRow[];
}

const PLAYFAIR_TABLE = reliabilityJson as PlayfairTable;

export interface PlayfairReliability {
  readonly status: "measured" | "not-measured";
  readonly band: ReliabilityBand;
  readonly letters: number;
  readonly budget: number;
  readonly texts: number | null;
  readonly successes: number | null;
  // The copy for a row that was not measured, such as "Not measured at 150 letters". Null when measured.
  readonly note: string | null;
}

// The reliability of one scorer, text length and budget. A length or budget with no stored row is
// "Not measured", and the search still runs on the page.
export function reliabilityFor(
  scorer: PlayfairScorer,
  letters: number,
  budget: number,
  table: PlayfairTable = PLAYFAIR_TABLE,
): PlayfairReliability {
  const row = table.rows.find(
    (candidate) =>
      candidate.scorer === scorer &&
      candidate.letters === letters &&
      candidate.budget === budget,
  );
  if (row === undefined) {
    return {
      status: "not-measured",
      band: "not-measured",
      letters,
      budget,
      texts: null,
      successes: null,
      note: `Not measured at ${letters} letters`,
    };
  }
  return {
    status: "measured",
    band: bandFor(row.rate),
    letters,
    budget,
    texts: row.texts,
    successes: row.successes,
    note: null,
  };
}

// The rows of one scorer at one budget, shortest text first.
function rowsOf(
  scorer: PlayfairScorer,
  budget: number,
  table: PlayfairTable = PLAYFAIR_TABLE,
): PlayfairReliabilityRow[] {
  return table.rows
    .filter((row) => row.scorer === scorer && row.budget === budget)
    .sort((a, b) => a.letters - b.letters);
}

// The shortest measured length, or null when the table has no row for this scorer and budget.
export function minimumMeasuredLength(
  scorer: PlayfairScorer,
  budget: number,
  table: PlayfairTable = PLAYFAIR_TABLE,
): number | null {
  return rowsOf(scorer, budget, table)[0]?.letters ?? null;
}

// The largest measured length that is not longer than the text, or null when the text is shorter than every
// measured length. The page reads its rate from this length, so a text between two measured lengths gets the
// lower, conservative one.
export function measuredLengthAtOrBelow(
  scorer: PlayfairScorer,
  letters: number,
  budget: number,
  table: PlayfairTable = PLAYFAIR_TABLE,
): number | null {
  let found: number | null = null;
  for (const row of rowsOf(scorer, budget, table)) {
    if (row.letters <= letters) found = row.letters;
  }
  return found;
}

// The length the page names as enough: the shortest measured length from which every longer measured length
// also reads Usually works. A single measured length that happens to pass, with a failing one above it, is not
// enough. Null when the last measured length does not read Usually works.
export function usuallyWorksFrom(
  scorer: PlayfairScorer,
  budget: number,
  table: PlayfairTable = PLAYFAIR_TABLE,
): number | null {
  const rows = rowsOf(scorer, budget, table);
  let from: number | null = null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const row = rows[i];
    if (row === undefined) continue;
    if (bandFor(row.rate) !== "usually-works") break;
    from = row.letters;
  }
  return from;
}
