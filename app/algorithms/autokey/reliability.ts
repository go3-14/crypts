// The Autokey reliability lookup. Every rate it returns comes from attacks/reliability.json, which
// scripts/measure-autokey.mjs writes from the page's own attacks. This module types no rate. A cell the
// file does not hold is reported as not-measured, and the search still runs. Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import { bandFor, type ReliabilityBand } from "../../attacks/reliabilityLookup";

export type AutokeyMethod =
  | "primer-hill-climb"
  | "primer-hill-climb-try-all"
  | "probable-word"
  | "per-chain-chi";

export interface AutokeyRow {
  readonly method: string;
  // The primer length of the cell, or null for the try-every-length cells.
  readonly primerLength: number | null;
  readonly letters: number;
  readonly texts: number;
  readonly successes: number;
  readonly rate: number;
  // Only the probable-word rows hold refusals: runs the word did not fit.
  readonly refusals?: number;
}

export interface AutokeyTable {
  readonly rows: readonly AutokeyRow[];
}

export interface AutokeyReliability {
  readonly status: "measured" | "not-measured";
  readonly band: ReliabilityBand;
  readonly method: string;
  readonly primerLength: number | null;
  readonly letters: number;
  readonly texts: number | null;
  readonly successes: number | null;
  readonly rate: number | null;
  readonly refusals: number | null;
  // The copy for a cell the file does not hold. Empty when the cell is measured.
  readonly note: string;
}

const AUTOKEY_TABLE = reliabilityJson as unknown as AutokeyTable;

// The reliability of one attack at one primer length and text length. The lookup is exact: a text length
// the file does not hold is not measured, so no rate is borrowed from a neighbouring length.
export function reliabilityFor(
  method: string,
  primerLength: number | null,
  letters: number,
  table: AutokeyTable = AUTOKEY_TABLE,
): AutokeyReliability {
  const row = table.rows.find(
    (candidate) =>
      candidate.method === method &&
      candidate.primerLength === primerLength &&
      candidate.letters === letters,
  );
  if (row === undefined) {
    const note =
      primerLength === null
        ? `Not measured for ${letters} letters with every primer length from 1 to 12. The search runs anyway.`
        : `Not measured for primer ${primerLength} at ${letters} letters. The search runs anyway.`;
    return {
      status: "not-measured",
      band: "not-measured",
      method,
      primerLength,
      letters,
      texts: null,
      successes: null,
      rate: null,
      refusals: null,
      note,
    };
  }
  return {
    status: "measured",
    band: bandFor(row.rate),
    method,
    primerLength,
    letters,
    texts: row.texts,
    successes: row.successes,
    rate: row.rate,
    refusals: row.refusals ?? null,
    note: "",
  };
}

// "1 letter" or "5 letters".
function lettersPhrase(count: number): string {
  return count === 1 ? "1 letter" : `${count} letters`;
}

// The copy for a primer length the file does not hold, at a text length it does hold. It names the nearest
// measured primer length below and above, with their counts from the file. Null when the file holds no row at
// that text length, so the caller keeps its plain not-measured copy. No rate is typed here.
export function nearestMeasuredCopy(
  method: string,
  primerLength: number,
  letters: number,
  table: AutokeyTable = AUTOKEY_TABLE,
): string | null {
  const rows = table.rows.filter(
    (row) =>
      row.method === method &&
      row.letters === letters &&
      row.primerLength !== null,
  );
  const below = rows
    .filter((row) => (row.primerLength ?? 0) < primerLength)
    .sort((a, b) => (b.primerLength ?? 0) - (a.primerLength ?? 0))[0];
  const above = rows
    .filter((row) => (row.primerLength ?? 0) > primerLength)
    .sort((a, b) => (a.primerLength ?? 0) - (b.primerLength ?? 0))[0];
  const head = `Not measured for a primer of ${lettersPhrase(primerLength)}.`;
  if (below !== undefined && above !== undefined) {
    return `${head} At ${letters} letters, ${lettersPhrase(below.primerLength ?? 0)} worked in ${below.successes} of ${below.texts} runs and ${lettersPhrase(above.primerLength ?? 0)} in ${above.successes} of ${above.texts}.`;
  }
  const near = below ?? above;
  if (near === undefined) return null;
  return `${head} At ${letters} letters, ${lettersPhrase(near.primerLength ?? 0)} worked in ${near.successes} of ${near.texts} runs.`;
}
