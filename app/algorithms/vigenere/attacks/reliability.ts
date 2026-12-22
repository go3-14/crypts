// Measured reliability of the ciphertext-only attack, looked up by text length and key length.
// The table is the measured one in 01-RESEARCH.md. The reading never claims more than was measured:
// lengths outside the table say so, and a key length between tabulated lengths uses the next
// higher tabulated length. Pure data and functions, no DOM.
import reliabilityData from "./reliability.json";

export const RELIABILITY_TRIALS = 200;

// Bands by the measured probability.
const USUALLY_WORKS_AT = 0.9;
const MARGINAL_AT = 0.5;

// Texts shorter than this are not measured.
const SHORTEST_MEASURED = 31;
// The longest key length in the table. Longer keys are read from this column.
const LONGEST_MEASURED_KEY = 12;

export type ReliabilityBand =
  "usually-works" | "marginal" | "often-fails" | "not-measured";

export type ReliabilityReason = "measured" | "short" | "long-key";

export type Reliability = {
  band: ReliabilityBand;
  probability: number | null;
  trials: number;
  // The key length the reading was asked for (the estimate from the text).
  keyLength: number;
  rowN: number | null;
  columnM: number | null;
  reason: ReliabilityReason;
  source: string;
  asOf: string;
};

const TABLE_N: readonly number[] = reliabilityData.n;
const TABLE_M: readonly number[] = reliabilityData.m;
const TABLE_P: readonly (readonly number[])[] = reliabilityData.p;

function bandFor(probability: number): ReliabilityBand {
  if (probability >= USUALLY_WORKS_AT) {
    return "usually-works";
  }
  if (probability >= MARGINAL_AT) {
    return "marginal";
  }
  return "often-fails";
}

// The reliability of recovering the full key from a text of letterCount letters with a key of
// keyLength letters, by the ciphertext-only attack with bigram ranking.
export function reliabilityFor(
  letterCount: number,
  keyLength: number,
): Reliability {
  const source = reliabilityData.source;
  const asOf = reliabilityData.asOf;
  const trials = RELIABILITY_TRIALS;

  if (letterCount < SHORTEST_MEASURED) {
    return {
      band: "not-measured",
      probability: null,
      trials,
      keyLength,
      rowN: null,
      columnM: null,
      reason: "short",
      source,
      asOf,
    };
  }

  // The largest tabulated text length not greater than the letter count.
  let rowIndex = 0;
  for (let i = 0; i < TABLE_N.length; i++) {
    if ((TABLE_N[i] ?? 0) <= letterCount) {
      rowIndex = i;
    }
  }
  const row = TABLE_P[rowIndex] ?? [];

  if (keyLength > LONGEST_MEASURED_KEY) {
    // Longer keys are harder, so the rate at the longest measured key is an upper limit.
    const longestIndex = TABLE_M.indexOf(LONGEST_MEASURED_KEY);
    const limit = row[longestIndex] ?? 0;
    return {
      band: limit < MARGINAL_AT ? "often-fails" : "not-measured",
      probability: null,
      trials,
      keyLength,
      rowN: null,
      columnM: null,
      reason: "long-key",
      source,
      asOf,
    };
  }

  // The smallest tabulated key length that is at least keyLength (1 and 2 map to 3).
  const columnIndex = TABLE_M.findIndex((m) => m >= Math.max(keyLength, 3));
  const probability = row[columnIndex] ?? 0;
  return {
    band: bandFor(probability),
    probability,
    trials,
    keyLength,
    rowN: TABLE_N[rowIndex] ?? null,
    columnM: TABLE_M[columnIndex] ?? null,
    reason: "measured",
    source,
    asOf,
  };
}
