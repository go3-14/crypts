// The columnar reliability reading. Every rate the page quotes is read from attacks/reliability.json, which
// scripts/measure-columnar.mjs writes from the product's own width and order searches. This module types no rate.
// Pure functions, no DOM, no React.
import reliabilityJson from "./attacks/reliability.json";
import { bandFor, type ReliabilityBand } from "../../attacks/reliabilityLookup";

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

const ROWS: readonly ColumnarRow[] = (
  reliabilityJson as { rows: readonly ColumnarRow[] }
).rows;

// The shortest text length with a measured row. Shorter texts are not measured at all.
const MEASURED_MINIMUM = Math.min(...ROWS.map((row) => row.letters));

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
): ColumnarReliability {
  if (letters < MEASURED_MINIMUM) {
    return notMeasured(
      `Not measured below ${MEASURED_MINIMUM} letters. The search runs anyway.`,
    );
  }
  const row = ROWS.find(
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
