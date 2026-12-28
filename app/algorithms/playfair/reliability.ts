// The Playfair reliability lookup. Every count it reads comes from attacks/reliability.json, which
// scripts/measure-playfair.mjs writes from the product search. This module types no rate: the band is
// computed from the stored rate by bandFor. Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import {
  bandFor,
  type ReliabilityBand,
} from "../../attacks/reliabilityLookup";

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
