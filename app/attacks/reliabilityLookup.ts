// The reliability lookup shared by the Caesar, affine and substitution breaks. A measured table holds
// one row per text length, with the success count, the texts count and the rate. The lookup reads
// the largest measured length that is not longer than the text, so a text between two measured
// lengths gets the lower, conservative rate. Pure functions, no DOM, no React, no fetching.

// Bands by the measured rate. A rate of exactly 0.9 is Usually works, and exactly 0.5 is Marginal.
const USUALLY_WORKS_AT = 0.9;
const MARGINAL_AT = 0.5;

export type ReliabilityRow = {
  letters: number;
  texts: number;
  successes: number;
  rate: number;
};

export type ReliabilityTable = {
  readonly rows: readonly ReliabilityRow[];
};

export type ReliabilityBand =
  "usually-works" | "marginal" | "often-fails" | "not-measured";

export type ReliabilityLookup = {
  status: "measured" | "not-measured";
  band: ReliabilityBand;
  // The text length the caller asked about.
  requestedLength: number;
  // The measured length the rate is read from, or null when nothing was measured.
  measuredLength: number | null;
  rate: number | null;
  successes: number | null;
  texts: number | null;
  // True when the text is shorter than every measured length, so the smallest row is used.
  belowRange: boolean;
};

export function bandFor(rate: number): ReliabilityBand {
  if (rate >= USUALLY_WORKS_AT) return "usually-works";
  if (rate >= MARGINAL_AT) return "marginal";
  return "often-fails";
}

function notMeasured(requestedLength: number): ReliabilityLookup {
  return {
    status: "not-measured",
    band: "not-measured",
    requestedLength,
    measuredLength: null,
    rate: null,
    successes: null,
    texts: null,
    belowRange: false,
  };
}

export function lookupReliability(
  table: ReliabilityTable | null | undefined,
  length: number,
): ReliabilityLookup {
  if (table === null || table === undefined || table.rows.length === 0) {
    return notMeasured(length);
  }
  const rows = [...table.rows].sort((a, b) => a.letters - b.letters);
  const smallest = rows[0];
  if (smallest === undefined) return notMeasured(length);

  // The largest measured length not greater than the text. Below the smallest, use the smallest row.
  let row: ReliabilityRow = smallest;
  for (const candidate of rows) {
    if (candidate.letters <= length) row = candidate;
  }

  return {
    status: "measured",
    band: bandFor(row.rate),
    requestedLength: length,
    measuredLength: row.letters,
    rate: row.rate,
    successes: row.successes,
    texts: row.texts,
    belowRange: length < smallest.letters,
  };
}
