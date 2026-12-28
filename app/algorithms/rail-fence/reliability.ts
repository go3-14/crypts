// The rail fence reliability lookup. Every rate it reads comes from attacks/reliability.json, which
// scripts/measure-rail-fence.mjs writes from the page's own ranking (rankRails). This module types no rate.
// Pure functions, no DOM, no React.
//
// A count with no row in the file is "Not measured" for that count. A text shorter than every measured
// length is "Not measured below {m} letters". Both still let the ranking run; the page says so.
import reliabilityJson from "./attacks/reliability.json";
import { RAIL_MAX, RAIL_MIN } from "../../engine/railfence";
import {
  bandFor,
  lookupReliability,
  type ReliabilityBand,
  type ReliabilityRow,
} from "../../attacks/reliabilityLookup";

export interface RailReliabilityRow extends ReliabilityRow {
  readonly rails: number;
}

export interface RailReliabilityTable {
  readonly rows: readonly RailReliabilityRow[];
}

const RAIL_TABLE = reliabilityJson as RailReliabilityTable;

// Why a reading is not measured. "count": no row holds this rail count. "below": the text is shorter than
// every measured length for this count.
export type RailNotMeasuredReason = "count" | "below";

export interface RailReliability {
  readonly status: "measured" | "not-measured";
  readonly band: ReliabilityBand;
  readonly rails: number;
  readonly letters: number;
  // The measured length the rate is read from, or null when nothing was measured.
  readonly measuredLength: number | null;
  readonly rate: number | null;
  readonly successes: number | null;
  readonly texts: number | null;
  readonly reason: RailNotMeasuredReason | null;
  // The shortest measured length for this count, or null when the count has no rows.
  readonly minLetters: number | null;
}

// The reading for a text of letters letters, ranked as the count rails. Pass a table to read another file.
export function reliabilityFor(
  rails: number,
  letters: number,
  table: RailReliabilityTable = RAIL_TABLE,
): RailReliability {
  const rows = table.rows.filter((row) => row.rails === rails);
  const notMeasured = (
    reason: RailNotMeasuredReason,
    minLetters: number | null,
  ): RailReliability => ({
    status: "not-measured",
    band: "not-measured",
    rails,
    letters,
    measuredLength: null,
    rate: null,
    successes: null,
    texts: null,
    reason,
    minLetters,
  });

  if (rows.length === 0) return notMeasured("count", null);
  const minLetters = Math.min(...rows.map((row) => row.letters));
  if (letters < minLetters) return notMeasured("below", minLetters);

  const lookup = lookupReliability({ rows }, letters);
  if (lookup.status === "not-measured") return notMeasured("count", minLetters);
  return {
    status: "measured",
    band: lookup.band,
    rails,
    letters,
    measuredLength: lookup.measuredLength,
    rate: lookup.rate,
    successes: lookup.successes,
    texts: lookup.texts,
    reason: null,
    minLetters,
  };
}

// The reading for the ranking as a whole, at a text length. The ranking tries every count from RAIL_MIN
// to RAIL_MAX, so its rate pools the cells of those counts at that length. A count with no reading makes
// the whole reading Not measured, and the reason names that count or the shortest length.
export interface RailRankingReliability {
  readonly status: "measured" | "not-measured";
  readonly band: ReliabilityBand;
  readonly letters: number;
  readonly measuredLength: number | null;
  readonly successes: number | null;
  readonly texts: number | null;
  readonly reason: RailNotMeasuredReason | null;
  // The count that has no reading, when the reason is "count".
  readonly rails: number | null;
  readonly minLetters: number | null;
}

export function rankingReliability(
  letters: number,
  table: RailReliabilityTable = RAIL_TABLE,
): RailRankingReliability {
  const readings: RailReliability[] = [];
  for (let rails = RAIL_MIN; rails <= RAIL_MAX; rails++) {
    const reading = reliabilityFor(rails, letters, table);
    if (reading.status === "not-measured") {
      return {
        status: "not-measured",
        band: "not-measured",
        letters,
        measuredLength: null,
        successes: null,
        texts: null,
        reason: reading.reason,
        rails: reading.reason === "count" ? rails : null,
        minLetters: reading.minLetters,
      };
    }
    readings.push(reading);
  }
  const successes = readings.reduce((sum, r) => sum + (r.successes ?? 0), 0);
  const texts = readings.reduce((sum, r) => sum + (r.texts ?? 0), 0);
  const measuredLength = readings[0]?.measuredLength ?? null;
  return {
    status: "measured",
    band: bandFor(texts === 0 ? 0 : successes / texts),
    letters,
    measuredLength,
    successes,
    texts,
    reason: null,
    rails: null,
    minLetters: readings[0]?.minLetters ?? null,
  };
}
