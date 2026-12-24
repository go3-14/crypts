// The affine reliability note. Every rate the note quotes is read from attacks/reliability.json, which
// scripts/measure-affine.mjs writes from the page's own bigram ranking. This module types no rate. If the
// file is absent, the note says Not measured and gives no rate. Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import {
  lookupReliability,
  type ReliabilityBand,
  type ReliabilityLookup,
  type ReliabilityTable,
} from "../../attacks/reliabilityLookup";

// The table as built. Typed as possibly undefined, so an absent file is handled the same way.
const AFFINE_TABLE = reliabilityJson as ReliabilityTable | undefined;

const BAND_WORD: Record<Exclude<ReliabilityBand, "not-measured">, string> = {
  "usually-works": "Usually works",
  marginal: "Marginal",
  "often-fails": "Often fails",
};

export type AffineReliabilityCopy = {
  // The bold word that opens the note. The caller's note component adds the full stop.
  lead: string;
  body: string;
};

// The reliability reading for a text of letterCount letters, from the committed table.
export function affineReliability(
  letterCount: number,
  table: ReliabilityTable | null | undefined = AFFINE_TABLE,
): ReliabilityLookup {
  return lookupReliability(table, letterCount);
}

// Thousands separators, as the copy shows them (1,000).
function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// The note text. It names the length the rate is read from, and says so when that is not the text's own
// length. The band is given in words, never colour alone. The copy says "key" where the Caesar copy says
// "shift", because the affine page ranks keys.
export function affineReliabilityCopy(
  lookup: ReliabilityLookup,
): AffineReliabilityCopy {
  // No letters at all: there is nothing to rank, so no rate applies to the text.
  if (lookup.requestedLength === 0) {
    return {
      lead: "Reliability",
      body: "This text has no letters, so there are no letters to rank and no success rate to show.",
    };
  }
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
  // A text shorter than every measured length gets the smallest row's sentence, with no band. The rate
  // is for the measured length, and a shorter text is likely to do worse. Such texts were not measured.
  if (lookup.belowRange) {
    return {
      lead: "Reliability",
      body: `In our tests with ${rowLetters} letters, the ranking put the right key first in ${formatCount(lookup.successes)} of ${formatCount(lookup.texts)} texts. This text has ${own} letters, which is shorter than the shortest measured length, ${rowLetters}. A shorter text is likely to do worse, and texts this short were not measured, so no band is given for this text.`,
    };
  }
  let body = `In our tests with ${rowLetters} letters, the ranking put the right key first in ${formatCount(lookup.successes)} of ${formatCount(lookup.texts)} texts. Band: ${BAND_WORD[lookup.band]}.`;
  if (rowLetters !== own) {
    body += ` Measured at ${rowLetters} letters, the next shorter measured length, because this text has ${own} letters.`;
  }
  return { lead: "Reliability", body };
}
