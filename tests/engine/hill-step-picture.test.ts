import { describe, expect, it } from "vitest";
import { buildHillTrace } from "../../app/algorithms/hill/trace";
import { hillPictureOf } from "../../app/algorithms/hill/ui/stepPicture";
import {
  HILL_3_EXAMPLE_BLOCK,
  HILL_3_EXAMPLE_KEY,
  HILL_WORKING_KEY,
  HILL_WORKING_TEXT,
} from "../../app/algorithms/hill/examples";
import { hillEncryptBlocks } from "../../app/engine/hill";

// The picture reads only the trace step. These checks pin the start, a middle row and the last row of the first
// block, and the first row of a later block, against the working text and the engine.
describe("hill step picture", () => {
  const trace = buildHillTrace({
    text: HILL_WORKING_TEXT,
    key: HILL_WORKING_KEY,
  });

  it("the start step shows the key and the first block with nothing written", () => {
    const picture = hillPictureOf(trace.at(0));
    expect(picture).not.toBeNull();
    expect(picture?.matrix).toEqual(HILL_WORKING_KEY);
    expect(picture?.block).toBe("IT");
    expect(picture?.filled).toBe(0);
    expect(picture?.activeRow).toBeNull();
  });

  it("a middle row step marks row 1 and writes its letter only", () => {
    const picture = hillPictureOf(trace.at(1));
    expect(picture?.activeRow).toBe(0);
    expect(picture?.filled).toBe(1);
    expect(picture?.block).toBe("IT");
  });

  it("the last row step of the first block has the whole result, DH", () => {
    const picture = hillPictureOf(trace.at(2));
    expect(picture?.activeRow).toBe(1);
    expect(picture?.filled).toBe(2);
    expect(picture?.block).toBe("IT");
  });

  it("the first row of the second block reads the second block", () => {
    const picture = hillPictureOf(trace.at(3));
    expect(picture?.block).toBe("IS");
    expect(picture?.activeRow).toBe(0);
    expect(picture?.filled).toBe(1);
  });

  it("the 3 by 3 example ACT becomes POH, row by row", () => {
    const three = buildHillTrace({
      text: HILL_3_EXAMPLE_BLOCK,
      key: HILL_3_EXAMPLE_KEY,
    });
    expect(three.length).toBe(4);
    const last = hillPictureOf(three.at(three.length - 1));
    expect(last?.block).toBe("ACT");
    expect(last?.filled).toBe(3);
    expect(hillEncryptBlocks(HILL_3_EXAMPLE_BLOCK, HILL_3_EXAMPLE_KEY)).toBe(
      "POH",
    );
  });

  it("the last step of the working text writes the whole final block", () => {
    const last = hillPictureOf(trace.at(trace.length - 1));
    expect(last?.filled).toBe(2);
    expect(last?.activeRow).toBe(1);
  });
});
