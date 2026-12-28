// The Enigma reliability lookup and the engine check values. Every rate read here comes from
// attacks/reliability.json, which scripts/measure-enigma.mjs writes from the staged search. The check values come
// from facts.json, which the same script writes from the engine. This module types no rate and no check value.
// Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import factsJson from "./facts.json";
import timingJson from "./timing.json";
import {
  bandFor,
  lookupReliability,
  type ReliabilityBand,
  type ReliabilityLookup,
} from "../../attacks/reliabilityLookup";

export interface EnigmaReliabilityRow {
  id: string;
  group: string;
  pairs: number;
  letters: number;
  rings: string;
  texts: number;
  successes: number;
  rate: number;
  medianMs: number;
}

export interface EnigmaReliabilityTable {
  asOf: string;
  seed: number;
  restarts: number;
  rows: readonly EnigmaReliabilityRow[];
}

// The engine check values the page copy reads (plan 04-20).
export interface EnigmaFacts {
  pressFiveA: string;
  repeatOfA: { letter: string; first: number; second: number };
  selfMapCount: number;
  settings: { order: string; window: string; rings: string; plugboard: string };
  windowsChecked: number;
  lettersChecked: number;
  script: string;
}

const TABLE = reliabilityJson as EnigmaReliabilityTable;

export const ENIGMA_FACTS: EnigmaFacts = factsJson as EnigmaFacts;

export type EnigmaReliability =
  | {
      status: "measured";
      band: ReliabilityBand;
      rate: number;
      successes: number;
      texts: number;
    }
  | {
      status: "not-measured";
      band: "not-measured";
      note: string;
    };

// The reading for one measured row: the group ("four-pairs", "more-pairs" or "random-rings"), the number of true
// plugboard pairs and the text length. A row that was not measured gives the not-measured note, with no rate.
export function reliabilityFor(
  group: string,
  pairs: number,
  letters: number,
): EnigmaReliability {
  const row = TABLE.rows.find(
    (candidate) =>
      candidate.group === group &&
      candidate.pairs === pairs &&
      candidate.letters === letters,
  );
  if (row === undefined) {
    return {
      status: "not-measured",
      band: "not-measured",
      note: `Not measured for ${pairs} pairs at ${letters} letters.`,
    };
  }
  return {
    status: "measured",
    band: bandFor(row.rate),
    rate: row.rate,
    successes: row.successes,
    texts: row.texts,
  };
}

// The measured timing of the staged search in one browser worker (timing.json, plan 04-24). Provisional until
// plan 04-24 writes the file again. The page reads the seconds from here and types none.
export interface EnigmaTiming {
  provisional: boolean;
  asOf: string;
  letters: number;
  stage1: { buildMs: number; searchMs: number; runs: number };
  stage2: {
    medianMs: number;
    maxMs: number;
    candidates: number;
    restarts: number;
    runs: number;
  };
}

export const ENIGMA_TIMING: EnigmaTiming = timingJson as EnigmaTiming;

// The measured rows of one group, sorted by length. The four-pair group is the one the staged search is read
// against at its default setting.
function rowsOf(group: string, pairs: number): EnigmaReliabilityRow[] {
  return TABLE.rows
    .filter((row) => row.group === group && row.pairs === pairs)
    .sort((a, b) => a.letters - b.letters);
}

// The measured restart count of the table (every row was measured with it).
export const ENIGMA_MEASURED_RESTARTS: number = TABLE.restarts;

// The reading for the four-pair search at a text length: the largest measured length not longer than the text,
// with its band. A text shorter than the smallest measured length gets belowRange, and no rate is claimed.
export function stagedFourPairsReading(letters: number): ReliabilityLookup {
  const rows = rowsOf("four-pairs", 4).map((row) => ({
    letters: row.letters,
    texts: row.texts,
    successes: row.successes,
    rate: row.rate,
  }));
  return lookupReliability({ rows }, letters);
}

// The shortest measured four-pair length, for the not-measured sentence.
export function shortestFourPairsLength(): number {
  return rowsOf("four-pairs", 4)[0]?.letters ?? 0;
}

// The measured row for a pair count at the longest measured length, or null when the file has none. Used for
// the limits sentences above the four-pair cap, which the search cannot reach.
export function longestPairRow(
  group: "more-pairs" | "random-rings",
  pairs: number,
): EnigmaReliabilityRow | null {
  const rows = rowsOf(group, pairs);
  return rows[rows.length - 1] ?? null;
}
