// The Caesar reliability note. Every rate the note quotes is read from attacks/reliability.json, which
// scripts/measure-caesar.mjs writes. This module types no rate. If the file is absent, the note says
// Not measured and gives no rate. Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import {
  lookupReliability,
  type ReliabilityBand,
  type ReliabilityLookup,
  type ReliabilityTable,
} from "../../attacks/reliabilityLookup";

// The table as built. Typed as possibly undefined, so an absent file is handled the same way.
const CAESAR_TABLE = reliabilityJson as ReliabilityTable | undefined;

const BAND_WORD: Record<Exclude<ReliabilityBand, "not-measured">, string> = {
  "usually-works": "Usually works",
  marginal: "Marginal",
  "often-fails": "Often fails",
};

export type ReliabilityCopy = {
  // The bold word that opens the note. The caller's note component adds the full stop.
  lead: string;
  body: string;
};

// The reliability reading for a text of letterCount letters, from the committed table.
export function caesarReliability(
  letterCount: number,
  table: ReliabilityTable | null | undefined = CAESAR_TABLE,
): ReliabilityLookup {
  return lookupReliability(table, letterCount);
}

// Thousands separators, as the copy shows them (1,000).
function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// The note text. It names the length the rate is read from, and says so when that is not the text's own
// length. The band is given in words, never colour alone.
export function caesarReliabilityCopy(
  lookup: ReliabilityLookup,
): ReliabilityCopy {
  if (
    lookup.status !== "measured" ||
    lookup.measuredLength === null ||
    lookup.successes === null ||
    lookup.texts === null ||
    lookup.band === "not-measured"
  ) {
    return {
      lead: "Not measured",
      body: "Texts of this length were not measured, so there is no success rate to show.",
    };
  }
  const rowLetters = lookup.measuredLength;
  const own = lookup.requestedLength;
  let body = `In our tests with ${rowLetters} letters, the ranking put the right shift first in ${formatCount(lookup.successes)} of ${formatCount(lookup.texts)} texts. Band: ${BAND_WORD[lookup.band]}.`;
  if (lookup.belowRange) {
    body += ` Measured at ${rowLetters} letters, the shortest measured length, because this text has ${own} letters, which is shorter than every measured length.`;
  } else if (rowLetters !== own) {
    body += ` Measured at ${rowLetters} letters, the next shorter measured length, because this text has ${own} letters.`;
  }
  return { lead: "Reliability", body };
}
