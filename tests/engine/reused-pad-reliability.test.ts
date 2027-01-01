import { describe, expect, it } from "vitest";
import { cribReliability } from "../../app/attacks/reusedPadReliability";

const rowFor = (messageBytes: number, cribBytes: number) => {
  const row = cribReliability(messageBytes, cribBytes);
  return row && [row.messageBytes, row.cribBytes];
};

describe("cribReliability", () => {
  it("returns the measured row when both lengths were measured", () => {
    expect(cribReliability(60, 6)).toMatchObject({
      messageBytes: 60,
      cribBytes: 6,
      trials: 1000,
    });
  });

  it("takes the next longer message and the next shorter crib, so the figure never flatters", () => {
    expect(rowFor(61, 7)).toEqual([120, 6]);
    expect(rowFor(10, 9)).toEqual([60, 8]);
    expect(rowFor(240, 40)).toEqual([240, 12]);
  });

  it("has no figure for a crib or a message outside the measured range", () => {
    expect(cribReliability(60, 2)).toBeNull();
    expect(cribReliability(241, 6)).toBeNull();
  });
});
