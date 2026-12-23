// The balanced sums behind the square attack. Each sum is the XOR over 256 real encryptions, so the
// expected values come from the engine's round states. The property is checked for several keys.
import { describe, expect, it } from "vitest";
import { sumsForRound } from "../../../app/algorithms/aes/attacks/sums";
import { encryptStates } from "../../../app/engine/aes";

const APPENDIX_B_KEY = "2b7e151628aed2a6abf7158809cf4f3c";
const APPENDIX_B_BLOCK = "3243f6a8885a308d313198a2e0370734";

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return out;
}

function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function randomBytes(next: () => number, count: number): Uint8Array {
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = next() & 0xff;
  }
  return out;
}

describe("sumsForRound", () => {
  it("gives 16 of 16 zero sums after rounds 1, 2 and 3 for the Appendix B key and block", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    for (const round of [1, 2, 3]) {
      const result = sumsForRound(key, block, round);
      expect(result.sums).toHaveLength(16);
      expect(result.zeroCount).toBe(16);
      expect(result.sums.every((sum) => sum === 0)).toBe(true);
    }
  });

  it("holds the zero sums for any key and block, since the argument does not use their values", () => {
    const next = seeded(20);
    for (let trial = 0; trial < 4; trial++) {
      const key = randomBytes(next, 16);
      const block = randomBytes(next, 16);
      for (const round of [1, 2, 3]) {
        expect(sumsForRound(key, block, round).zeroCount).toBe(16);
      }
    }
  });

  it("does not depend on the block's byte 0, because byte 0 is varied over every value", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    const other = block.slice();
    other[0] = (block[0] ?? 0) ^ 0xff;
    for (const round of [1, 2, 3]) {
      expect(sumsForRound(key, other, round)).toEqual(
        sumsForRound(key, block, round),
      );
    }
  });

  it("does not hold after round 4's SubBytes, so the caption cannot claim it there", () => {
    // The state after SubBytes of round 4, with byte 0 varied over all 256 values.
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    const sums = new Array<number>(16).fill(0);
    for (let value = 0; value < 256; value++) {
      const probe = block.slice();
      probe[0] = value;
      const step = encryptStates(key, probe).steps.find(
        (candidate) => candidate.id === "sub" && candidate.round === 4,
      );
      if (step === undefined) throw new Error("no SubBytes step for round 4");
      for (let byte = 0; byte < 16; byte++) {
        sums[byte] = (sums[byte] ?? 0) ^ (step.after[byte] ?? 0);
      }
    }
    expect(sums.some((sum) => sum !== 0)).toBe(true);
  });

  it("refuses round 4 and round 0, because the claim is not made for them", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    expect(() => sumsForRound(key, block, 4)).toThrow(RangeError);
    expect(() => sumsForRound(key, block, 0)).toThrow(RangeError);
    expect(() => sumsForRound(key, block, 1.5)).toThrow(RangeError);
  });

  it("refuses a block that is not 16 bytes", () => {
    expect(() =>
      sumsForRound(fromHex(APPENDIX_B_KEY), new Uint8Array(8), 1),
    ).toThrow(RangeError);
  });
});
