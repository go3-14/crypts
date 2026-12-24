import { describe, expect, it } from "vitest";
import {
  bandFor,
  lookupReliability,
  type ReliabilityTable,
} from "../../app/attacks/reliabilityLookup";

// A small table in the shape of the measured files: one row per text length.
const TABLE: ReliabilityTable = {
  rows: [
    { letters: 10, texts: 1000, successes: 764, rate: 0.764 },
    { letters: 120, texts: 1000, successes: 900, rate: 0.9 },
    { letters: 200, texts: 1000, successes: 970, rate: 0.97 },
    { letters: 400, texts: 1000, successes: 1000, rate: 1 },
  ],
};

describe("lookupReliability", () => {
  it("reads a measured length and names the band for its rate", () => {
    const result = lookupReliability(TABLE, 200);
    expect(result.status).toBe("measured");
    expect(result.measuredLength).toBe(200);
    expect(result.rate).toBe(0.97);
    expect(result.band).toBe("usually-works");
    expect(result.belowRange).toBe(false);
  });

  it("uses the next shorter measured length when the exact length is not measured", () => {
    const result = lookupReliability(TABLE, 150);
    expect(result.measuredLength).toBe(120);
    expect(result.rate).toBe(0.9);
    expect(result.texts).toBe(1000);
    expect(result.successes).toBe(900);
  });

  it("places a rate of exactly 0.9 in Usually works, 0.5 in Marginal and 0.49 in Often fails", () => {
    expect(bandFor(0.9)).toBe("usually-works");
    expect(bandFor(0.5)).toBe("marginal");
    expect(bandFor(0.49)).toBe("often-fails");
    expect(bandFor(0.899)).toBe("marginal");
    expect(bandFor(0.499)).toBe("often-fails");
    const edge: ReliabilityTable = {
      rows: [
        { letters: 50, texts: 1000, successes: 500, rate: 0.5 },
        { letters: 60, texts: 1000, successes: 490, rate: 0.49 },
        { letters: 70, texts: 1000, successes: 900, rate: 0.9 },
      ],
    };
    expect(lookupReliability(edge, 50).band).toBe("marginal");
    expect(lookupReliability(edge, 60).band).toBe("often-fails");
    expect(lookupReliability(edge, 70).band).toBe("usually-works");
  });

  it("returns status not-measured when there is no table", () => {
    const missing = lookupReliability(null, 200);
    expect(missing.status).toBe("not-measured");
    expect(missing.band).toBe("not-measured");
    expect(missing.rate).toBeNull();
    expect(missing.measuredLength).toBeNull();

    const undefinedTable = lookupReliability(undefined, 200);
    expect(undefinedTable.status).toBe("not-measured");

    const empty = lookupReliability({ rows: [] }, 200);
    expect(empty.status).toBe("not-measured");
  });

  it("uses the smallest measured row and sets belowRange for a text shorter than every row", () => {
    const result = lookupReliability(TABLE, 5);
    expect(result.status).toBe("measured");
    expect(result.measuredLength).toBe(10);
    expect(result.rate).toBe(0.764);
    expect(result.band).toBe("marginal");
    expect(result.belowRange).toBe(true);
    expect(result.requestedLength).toBe(5);
  });

  it("does not set belowRange for a text at exactly the smallest measured length", () => {
    const result = lookupReliability(TABLE, 10);
    expect(result.measuredLength).toBe(10);
    expect(result.belowRange).toBe(false);
  });
});
