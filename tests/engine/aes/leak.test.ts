import { createCipheriv } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  advanceLeakSample,
  finishLeakSample,
  leakSample,
  startLeakSample,
} from "../../../app/algorithms/aes/analysis/leak";
import {
  CHI_SQUARED_DF,
  UNIFORM_PERCENT,
  chiSquared,
} from "../../../app/analysis/byteCounts";

// The FIPS 197 Appendix B key. It is only the key of the sample under test. The expected counts
// below come from node:crypto, never from the engine.
const APPENDIX_B_KEY = hexBytes("2b7e151628aed2a6abf7158809cf4f3c");
const SAMPLE_BLOCKS = 4096;

function hexBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

// The 4096 counter blocks, 16 bytes each, big-endian, as one buffer for node:crypto ECB.
function counterBlocks(blocks: number): Uint8Array {
  const out = new Uint8Array(blocks * 16);
  for (let block = 0; block < blocks; block++) {
    let remaining = block;
    for (let position = 15; position >= 0; position--) {
      out[block * 16 + position] = remaining % 256;
      remaining = Math.floor(remaining / 256);
    }
  }
  return out;
}

function histogramOf(bytes: ArrayLike<number>): number[] {
  const counts: number[] = new Array<number>(256).fill(0);
  for (let i = 0; i < bytes.length; i++) {
    const byte = bytes[i] ?? 0;
    counts[byte] = (counts[byte] ?? 0) + 1;
  }
  return counts;
}

describe("leakSample", () => {
  const sample = leakSample(APPENDIX_B_KEY, SAMPLE_BLOCKS);

  it("both histograms hold 65536 bytes, which is 4096 blocks of 16 bytes", () => {
    expect(sample.blocks).toBe(4096);
    expect(sample.bytes).toBe(65536);
    expect(sample.outputCounts.length).toBe(256);
    expect(sample.inputCounts.length).toBe(256);
    expect(sample.outputCounts.reduce((a, b) => a + b, 0)).toBe(65536);
    expect(sample.inputCounts.reduce((a, b) => a + b, 0)).toBe(65536);
  });

  it("the counter input is peaked at 0, because most counter bytes are zero", () => {
    const largest = Math.max(...sample.inputCounts);
    expect(sample.inputCounts[0]).toBe(largest);
    // Bytes 0 to 13 of every counter block are zero for these 4096 blocks, so zero is far above
    // the uniform share of 256 per value.
    expect(sample.inputCounts[0]).toBeGreaterThan(65536 / 2);
  });

  it("the output histogram equals node:crypto ECB output over the same counters", () => {
    const cipher = createCipheriv("aes-128-ecb", APPENDIX_B_KEY, null);
    cipher.setAutoPadding(false);
    const expected = Uint8Array.from(
      Buffer.concat([
        cipher.update(counterBlocks(SAMPLE_BLOCKS)),
        cipher.final(),
      ]),
    );
    expect(sample.outputCounts).toEqual(histogramOf(expected));
  });

  it("counts the counter bytes big-endian: byte 1 appears in blocks 1 and 256 only", () => {
    const small = leakSample(APPENDIX_B_KEY, 257);
    expect(small.inputCounts[1]).toBe(2);
  });

  it("the count of blocks is checked, so a negative or fractional count is refused", () => {
    expect(() => leakSample(APPENDIX_B_KEY, -1)).toThrow(RangeError);
    expect(() => leakSample(APPENDIX_B_KEY, 1.5)).toThrow(RangeError);
  });
});

describe("chiSquared", () => {
  it("a flat histogram of 256 equal values gives 0", () => {
    expect(chiSquared(new Array<number>(256).fill(256))).toBe(0);
  });

  it("a histogram with every byte in one value is far above the 255 degrees of freedom", () => {
    const peaked = new Array<number>(256).fill(0);
    peaked[0] = 65536;
    expect(chiSquared(peaked)).toBeGreaterThan(CHI_SQUARED_DF * 100);
  });

  it("refuses a histogram that does not have 256 values", () => {
    expect(() => chiSquared([1, 2, 3])).toThrow(RangeError);
  });

  it("refuses an empty histogram rather than calling it flat", () => {
    expect(() => chiSquared(new Array<number>(256).fill(0))).toThrow(
      RangeError,
    );
  });

  it("the output statistic for the Appendix B key over 4096 blocks is finite and positive", () => {
    const { outputCounts } = leakSample(APPENDIX_B_KEY, SAMPLE_BLOCKS);
    const statistic = chiSquared(outputCounts);
    expect(Number.isFinite(statistic)).toBe(true);
    expect(statistic).toBeGreaterThan(0);
  });
});

describe("UNIFORM_PERCENT", () => {
  it("is 100 divided by 256, rounded to two decimals", () => {
    expect(UNIFORM_PERCENT).toBe(0.39);
  });
});

describe("sliced leakSample", () => {
  // The slices run the same per-block code as leakSample, so the finished sample must be identical
  // for every slice size. 1000 and 4095 do not divide 4096, so the last slice is short.
  it.each([1, 3, 256, 1000, 4095, 4096])(
    "a sample built in slices of %i blocks equals the whole sample",
    (slice) => {
      const whole = leakSample(APPENDIX_B_KEY, SAMPLE_BLOCKS);
      const accumulator = startLeakSample(APPENDIX_B_KEY, SAMPLE_BLOCKS);
      let done = false;
      while (!done) {
        done = advanceLeakSample(accumulator, slice);
      }
      expect(finishLeakSample(accumulator)).toEqual(whole);
    },
  );

  it("a 256-block slice does 16 separate steps for the 4096-block sample", () => {
    const accumulator = startLeakSample(APPENDIX_B_KEY, SAMPLE_BLOCKS);
    let steps = 0;
    while (!advanceLeakSample(accumulator, 256)) {
      steps++;
    }
    steps++;
    expect(steps).toBe(16);
  });

  it("the sample cannot be finished before every block is encrypted", () => {
    const accumulator = startLeakSample(APPENDIX_B_KEY, SAMPLE_BLOCKS);
    advanceLeakSample(accumulator, 256);
    expect(() => finishLeakSample(accumulator)).toThrow(RangeError);
  });

  it("a block count of zero is an empty sample that finishes at once", () => {
    const accumulator = startLeakSample(APPENDIX_B_KEY, 0);
    expect(advanceLeakSample(accumulator, 256)).toBe(true);
    expect(finishLeakSample(accumulator)).toEqual(
      leakSample(APPENDIX_B_KEY, 0),
    );
  });
});
