import { describe, expect, it } from "vitest";
import {
  clampToTrace,
  segmentAt,
  segmentStartFor,
} from "../../../app/trace/segments";
import type { Segment } from "../../../app/trace/types";

// Three contiguous segments: indices 0 to 3, 4 to 9 and 10 to 11.
const segments: Segment[] = [
  { id: "r0", title: "Round 0", start: 0, length: 4 },
  { id: "r1", title: "Round 1", start: 4, length: 6 },
  { id: "r2", title: "Round 2", start: 10, length: 2 },
];

describe("segmentAt", () => {
  it("returns the segment whose start equals the index", () => {
    expect(segmentAt(segments, 4)?.id).toBe("r1");
    expect(segmentAt(segments, 0)?.id).toBe("r0");
  });

  it("returns the segment for the last index inside it", () => {
    expect(segmentAt(segments, 9)?.id).toBe("r1");
  });

  it("returns the next segment for the index that is the next start", () => {
    expect(segmentAt(segments, 3)?.id).toBe("r0");
    expect(segmentAt(segments, 10)?.id).toBe("r2");
  });

  it("returns undefined for an index past the last segment", () => {
    expect(segmentAt(segments, 12)).toBeUndefined();
    expect(segmentAt(segments, -1)).toBeUndefined();
  });

  it("returns undefined when the list is empty", () => {
    expect(segmentAt([], 0)).toBeUndefined();
  });
});

describe("segmentStartFor", () => {
  it("returns the start of the segment with that id", () => {
    expect(segmentStartFor(segments, "r1")).toBe(4);
    expect(segmentStartFor(segments, "r2")).toBe(10);
  });

  it("returns -1 for an id that is not present, so a jump does nothing", () => {
    expect(segmentStartFor(segments, "r9")).toBe(-1);
  });

  it("returns -1 for any id when the list is empty", () => {
    expect(segmentStartFor([], "r0")).toBe(-1);
  });
});

describe("clampToTrace", () => {
  it("keeps an index that is already inside the trace", () => {
    expect(clampToTrace(4, 10)).toBe(4);
  });

  it("clamps a negative index to 0", () => {
    expect(clampToTrace(-5, 10)).toBe(0);
  });

  it("clamps an index past the end to the last step", () => {
    expect(clampToTrace(99, 10)).toBe(9);
    expect(clampToTrace(10, 10)).toBe(9);
  });

  it("gives 0 for any index when the trace is empty", () => {
    expect(clampToTrace(0, 0)).toBe(0);
    expect(clampToTrace(7, 0)).toBe(0);
  });

  it("gives 0 for a NaN index rather than passing NaN on", () => {
    expect(clampToTrace(Number.NaN, 10)).toBe(0);
  });
});
