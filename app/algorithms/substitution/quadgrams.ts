// The quadgram table loader for the substitution search (plan 03-24). It takes the committed binary
// (app/analysis/data/english-quadgrams.q8) and its meta record as values, so it runs in Node without a
// fetch. The search worker does the fetch and passes the bytes in. Pure: no DOM types and no UI imports.
import { dequantise, QUADGRAM_TABLE_SIZE } from "../../analysis/ngram";
import type { ScoreFn } from "../../engine/substitution-search";

const ALPHABET = 26;

export type QuadgramLoadCode = "wrong-length" | "meta-invalid";

// Thrown when the table cannot be used. The search shows the load error copy and no score (UI-SPEC row 46).
export class QuadgramLoadError extends Error {
  readonly code: QuadgramLoadCode;

  constructor(code: QuadgramLoadCode, message: string) {
    super(message);
    this.name = "QuadgramLoadError";
    this.code = code;
  }
}

// The quantisation range from the meta record, lo and hi, as written by scripts/gen-quadgram-table.mjs.
// A record without both finite numbers, with lo at or above hi, is refused.
function quantisationRange(meta: unknown): { lo: number; hi: number } {
  const quantisation =
    typeof meta === "object" && meta !== null && "quantisation" in meta
      ? (meta as { quantisation: unknown }).quantisation
      : null;
  const lo =
    typeof quantisation === "object" && quantisation !== null
      ? (quantisation as { lo?: unknown }).lo
      : undefined;
  const hi =
    typeof quantisation === "object" && quantisation !== null
      ? (quantisation as { hi?: unknown }).hi
      : undefined;
  if (
    typeof lo !== "number" ||
    typeof hi !== "number" ||
    !Number.isFinite(lo) ||
    !Number.isFinite(hi) ||
    lo >= hi
  ) {
    throw new QuadgramLoadError(
      "meta-invalid",
      "The quadgram meta record has no usable lo and hi range.",
    );
  }
  return { lo, hi };
}

// A score function over a candidate plain text, given as letter indices 0 to 25. The score is the sum of
// the dequantised log10 values of every four-letter window, the same quantity quadgramScore computes on
// strings. Indices are read from the buffer the search reuses, so the function keeps no reference to it.
export function loadQuadgrams(binary: Uint8Array, meta: unknown): ScoreFn {
  if (binary.length !== QUADGRAM_TABLE_SIZE) {
    throw new QuadgramLoadError(
      "wrong-length",
      `The quadgram table must have ${QUADGRAM_TABLE_SIZE} bytes, not ${binary.length}.`,
    );
  }
  const { lo, hi } = quantisationRange(meta);
  const values = new Float64Array(256);
  for (let q = 0; q < 256; q++) {
    values[q] = dequantise(q, lo, hi);
  }
  return (plain: Uint8Array): number => {
    let total = 0;
    for (let i = 0; i + 3 < plain.length; i++) {
      const a = plain[i] ?? 0;
      const b = plain[i + 1] ?? 0;
      const c = plain[i + 2] ?? 0;
      const d = plain[i + 3] ?? 0;
      const index = ((a * ALPHABET + b) * ALPHABET + c) * ALPHABET + d;
      total += values[binary[index] ?? 0] ?? 0;
    }
    return total;
  };
}
