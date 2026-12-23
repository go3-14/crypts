import type { Segment } from "./types";

// The segment that contains a step index. A segment holds the indices from its start up
// to, but not including, start plus length. Undefined when no segment holds the index.
export function segmentAt(
  segments: readonly Segment[],
  index: number,
): Segment | undefined {
  return segments.find(
    (segment) =>
      segment.start <= index && index < segment.start + segment.length,
  );
}

// The start index of the segment with this id, or -1 when no segment has the id. A round
// jump to an unknown id must do nothing, so callers test for -1.
export function segmentStartFor(
  segments: readonly Segment[],
  id: string,
): number {
  const segment = segments.find((candidate) => candidate.id === id);
  return segment === undefined ? -1 : segment.start;
}

// The distinct start indices of the segments, in ascending order. Zero-length segments add their start
// too, so a jump can land on the start of a round key that has no steps (the round strip does the same).
export function segmentStartsOf(segments: readonly Segment[]): number[] {
  return [...new Set(segments.map((segment) => segment.start))].sort(
    (a, b) => a - b,
  );
}

// Limits a step index to the trace: 0 up to length minus 1. An empty trace gives 0. A NaN
// index gives 0, so a bad input never reaches the player as NaN.
export function clampToTrace(index: number, length: number): number {
  if (Number.isNaN(index)) {
    return 0;
  }
  const last = Math.max(length - 1, 0);
  return Math.min(Math.max(index, 0), last);
}
