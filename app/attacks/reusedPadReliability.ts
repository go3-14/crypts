// The measured crib ranking figure for a message length and a crib length. The figures come from
// scripts/measure-reused-pad.mjs.
import data from "../analysis/data/reused-pad-reliability.json";

export type CribReliability = (typeof data.rows)[number];

// Longer messages and shorter cribs are harder. So the figure comes from the nearest measured message at least
// this long and the nearest measured crib at most this long, and is never better than was measured. Null when
// there is no such row.
export function cribReliability(
  messageBytes: number,
  cribBytes: number,
): CribReliability | null {
  // The rows go from short to long messages, and from short to long cribs within each.
  const longEnough = data.rows.find((row) => row.messageBytes >= messageBytes);
  return (
    data.rows.findLast(
      (row) =>
        row.messageBytes === longEnough?.messageBytes &&
        row.cribBytes <= cribBytes,
    ) ?? null
  );
}
