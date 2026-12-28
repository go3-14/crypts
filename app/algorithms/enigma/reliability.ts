// The Enigma reliability lookup and the engine check values. Every rate read here comes from
// attacks/reliability.json, which scripts/measure-enigma.mjs writes from the staged search. The check values come
// from facts.json, which the same script writes from the engine. This module types no rate and no check value.
// Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import factsJson from "./facts.json";
import { bandFor, type ReliabilityBand } from "../../attacks/reliabilityLookup";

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
