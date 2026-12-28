// The columnar reliability reading. Every rate the page quotes is read from a committed file: attacks/reliability.json
// for quadgram scoring, attacks/reliability-digram.json for letter pair scoring. scripts/measure-columnar.mjs writes
// both from the product's own width and order searches. This module types no rate. Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import reliabilityDigramJson from "./attacks/reliability-digram.json";
import type { ColumnarScorer } from "./attacks/anagramSearch";
import { bandFor, type ReliabilityBand } from "../../attacks/reliabilityLookup";
import { WIDTHS_MEASURED } from "./measured-widths";

type ColumnarRow = {
  width: number;
  letters: number;
  texts: number;
  widthSuccesses: number;
  widthRate: number;
  orderSuccesses: number;
  orderRate: number;
  searchMiss: number;
  scoringMiss: number;
};

const QUADGRAM_ROWS: readonly ColumnarRow[] = (
  reliabilityJson as { rows: readonly ColumnarRow[] }
).rows;
const DIGRAM_ROWS: readonly ColumnarRow[] = (
  reliabilityDigramJson as { rows: readonly ColumnarRow[] }
).rows;

// The rows of one scorer. Both files hold the same cells, widths and lengths.
function rowsOf(scorer: ColumnarScorer): readonly ColumnarRow[] {
  return scorer === "digram" ? DIGRAM_ROWS : QUADGRAM_ROWS;
}

// The shortest text length with a measured row. Shorter texts are not measured at all.
export const MEASURED_MINIMUM = Math.min(
  ...QUADGRAM_ROWS.map((row) => row.letters),
);

// "width" is the rate at which the search's top width is the true width. "order" is the rate at which the order
// search, with the width known, decrypts the text exactly.
export type ColumnarRateKind = "width" | "order";

export type ColumnarReliability =
  | {
      status: "measured";
      band: ReliabilityBand;
      successes: number;
      texts: number;
      note: null;
    }
  | {
      status: "not-measured";
      band: "not-measured";
      successes: null;
      texts: null;
      note: string;
    };

function notMeasured(note: string): ColumnarReliability {
  return {
    status: "not-measured",
    band: "not-measured",
    successes: null,
    texts: null,
    note,
  };
}

// The reliability for one rate at a width and a text length. The search runs anyway: a missing row gives the
// not-measured note and no rate.
export function reliabilityFor(
  kind: ColumnarRateKind,
  width: number,
  letters: number,
  scorer: ColumnarScorer = "quadgram",
): ColumnarReliability {
  if (letters < MEASURED_MINIMUM) {
    return notMeasured(
      `Not measured below ${MEASURED_MINIMUM} letters. The search runs anyway.`,
    );
  }
  const row = rowsOf(scorer).find(
    (item) => item.width === width && item.letters === letters,
  );
  if (row === undefined) {
    return notMeasured(
      `Not measured for width ${width} at ${letters} letters. The search runs anyway.`,
    );
  }
  const rate = kind === "width" ? row.widthRate : row.orderRate;
  const successes = kind === "width" ? row.widthSuccesses : row.orderSuccesses;
  return {
    status: "measured",
    band: bandFor(rate),
    successes,
    texts: row.texts,
    note: null,
  };
}

// The reliability for a text length over every measured width (2 to 12) together. The practice width is hidden,
// so a note for the length must not name it: the figures are the sums over the widths. belowRange is true when
// the text is shorter than every measured length, and then there is no figure. measuredLength is the largest
// measured length that is not longer than the text, so a text between two lengths reads the shorter one.
export type ColumnarLengthReliability = {
  requestedLength: number;
  measuredLength: number;
  texts: number;
  widthSuccesses: number;
  orderSuccesses: number;
  // The band of the lower of the two rates, so the note never reads better than its weaker half.
  band: ReliabilityBand;
};

export function columnarReliabilityAt(
  letters: number,
  scorer: ColumnarScorer = "quadgram",
): ColumnarLengthReliability | null {
  if (letters < MEASURED_MINIMUM) return null;
  const all = rowsOf(scorer);
  const lengths = [...new Set(all.map((row) => row.letters))].sort(
    (a, b) => a - b,
  );
  const measuredLength = lengths.filter((value) => value <= letters).pop();
  if (measuredLength === undefined) return null;
  const rows = all.filter(
    (row) =>
      row.letters === measuredLength && WIDTHS_MEASURED.includes(row.width),
  );
  const texts = rows.reduce((sum, row) => sum + row.texts, 0);
  const widthSuccesses = rows.reduce((sum, row) => sum + row.widthSuccesses, 0);
  const orderSuccesses = rows.reduce((sum, row) => sum + row.orderSuccesses, 0);
  const lower = Math.min(widthSuccesses, orderSuccesses) / texts;
  return {
    requestedLength: letters,
    measuredLength,
    texts,
    widthSuccesses,
    orderSuccesses,
    band: bandFor(lower),
  };
}

const BAND_SENTENCE: Record<
  Exclude<ReliabilityBand, "not-measured">,
  string
> = {
  "usually-works": "Usually works.",
  marginal: "Marginal.",
  "often-fails": "Often fails.",
};

// The reliability note for a text length. It gives the figures over widths 2 to 12 together, so it never names the
// width of the hidden practice text. The sentence about the band is its own short sentence after the counts. The
// letter pair note names its scorer; the quadgram note keeps its wording.
export function columnarReliabilityCopy(
  letters: number,
  scorer: ColumnarScorer = "quadgram",
): {
  lead: string;
  body: string;
} {
  const lookup = columnarReliabilityAt(letters, scorer);
  if (lookup === null) {
    return {
      lead: "Reliability",
      body: `Not measured below ${MEASURED_MINIMUM} letters. The search runs anyway.`,
    };
  }
  const m = lookup.measuredLength;
  const t = lookup.texts;
  const scoring = scorer === "digram" ? ", with letter-pair scoring" : "";
  let body = `At ${m} letters${scoring}, the width was exact in ${lookup.widthSuccesses} of ${t} runs. With the width known, the order was exact in ${lookup.orderSuccesses} of ${t} runs. These counts cover widths 2 to 12 together, so they do not show the width of this text. ${BAND_SENTENCE[lookup.band as Exclude<ReliabilityBand, "not-measured">]}`;
  if (m !== letters) {
    // Above the longest measured length the figures are for that longest length, not a shorter neighbour (B-19).
    const longest = Math.max(...rowsOf(scorer).map((row) => row.letters));
    body +=
      m === longest
        ? ` Measured at ${m} letters, the longest measured length, because this text has ${letters} letters.`
        : ` Measured at ${m} letters, the next shorter measured length, because this text has ${letters} letters.`;
  }
  return { lead: "Reliability", body };
}

// One sentence that says which scorer found the order in more runs at the length, from the two committed files.
// Both files share the cells, so the counts are over the same texts. Null when either scorer has no figure.
export function columnarScorerComparison(letters: number): string | null {
  const quadgram = columnarReliabilityAt(letters, "quadgram");
  const digram = columnarReliabilityAt(letters, "digram");
  if (
    quadgram === null ||
    digram === null ||
    quadgram.measuredLength !== digram.measuredLength ||
    quadgram.texts !== digram.texts
  ) {
    return null;
  }
  const { measuredLength: m, texts: t } = quadgram;
  const q = quadgram.orderSuccesses;
  const d = digram.orderSuccesses;
  if (q === d) {
    return `At ${m} letters, both scorers found the order in ${q} of ${t} runs.`;
  }
  const winner = q > d ? "Quadgrams" : "Letter pairs";
  const high = Math.max(q, d);
  const low = Math.min(q, d);
  return `At ${m} letters, ${winner} found the order in more runs: ${high} of ${t}, against ${low} of ${t}.`;
}
