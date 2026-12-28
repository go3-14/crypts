import { describe, expect, it } from "vitest";
import {
  HillKeyError,
  hillChangedOutputs,
  hillCheckKey,
  hillDecryptBlocks,
  hillDeterminant,
  hillEncryptBlocks,
} from "../../app/engine/hill";

// The published 3 by 3 key, rows GYB, NQK and URP as letter indexes.
const KEY3 = [
  [6, 24, 1],
  [13, 16, 10],
  [20, 17, 15],
];

// A 2 by 2 key with determinant 9, which has an inverse mod 26.
const KEY2 = [
  [3, 3],
  [2, 5],
];

function copy(key: number[][]): number[][] {
  return JSON.parse(JSON.stringify(key)) as number[][];
}

describe("key checks and block encryption", () => {
  it("accepts the published 3 by 3 key with determinant 25, which has an inverse", () => {
    expect(hillCheckKey(KEY3)).toMatchObject({
      ok: true,
      size: 3,
      determinant: 25,
    });
    expect(hillDeterminant(KEY3)).toBe(25);
  });

  it("refuses a 2 by 2 key with determinant 2, naming the determinant and factor 2", () => {
    expect(
      hillCheckKey([
        [2, 0],
        [0, 1],
      ]),
    ).toMatchObject({
      ok: false,
      reason: "no-inverse",
      determinant: 2,
      factor: 2,
    });
  });

  it("refuses a 2 by 2 key with determinant 0, with factor 26", () => {
    expect(
      hillCheckKey([
        [2, 4],
        [1, 2],
      ]),
    ).toMatchObject({
      ok: false,
      reason: "no-inverse",
      determinant: 0,
      factor: 26,
    });
  });

  it("encrypts the block ACT to POH with the published 3 by 3 key", () => {
    expect(hillEncryptBlocks("ACT", KEY3)).toBe("POH");
  });

  it("pads an odd final block with X, so ACTX becomes two full blocks", () => {
    const out = hillEncryptBlocks("ACTX", KEY3);
    expect(out).toHaveLength(6);
    expect(out).toBe(hillEncryptBlocks("ACTXXX", KEY3));
    expect(out.startsWith("POH")).toBe(true);
  });

  it("drops characters that are not letters and upper-cases the rest before blocking", () => {
    expect(hillEncryptBlocks("a-c t!", KEY3)).toBe("POH");
  });

  it("decrypts the output back to the padded plaintext", () => {
    expect(hillDecryptBlocks("POH", KEY3)).toBe("ACT");
    expect(hillDecryptBlocks(hillEncryptBlocks("ACTX", KEY3), KEY3)).toBe(
      "ACTXXX",
    );
    expect(hillDecryptBlocks(hillEncryptBlocks("HELP", KEY2), KEY2)).toBe(
      "HELP",
    );
  });

  it("refuses an entry of 26 or -1 with a message, and leaves the key object unchanged", () => {
    for (const bad of [26, -1]) {
      const key = [
        [bad, 0],
        [0, 1],
      ];
      const before = copy(key);
      const result = hillCheckKey(key);
      expect(result).toMatchObject({ ok: false, reason: "bad-entry" });
      if (result.ok) throw new Error("a bad entry must be refused");
      expect(result.message.length).toBeGreaterThan(0);
      expect(key).toEqual(before);
    }
  });

  it("refuses a non-whole entry as a bad entry", () => {
    expect(
      hillCheckKey([
        [1.5, 0],
        [0, 1],
      ]),
    ).toMatchObject({ ok: false, reason: "bad-entry" });
  });

  it("throws a typed HillKeyError when encrypting with a non-invertible key, and never changes the key", () => {
    const key = [
      [2, 0],
      [0, 1],
    ];
    const before = copy(key);
    expect(() => hillEncryptBlocks("HELP", key)).toThrow(HillKeyError);
    expect(() => hillDecryptBlocks("HELP", key)).toThrow(HillKeyError);
    expect(key).toEqual(before);
  });

  it("lists the output positions that depend on the chosen input letter", () => {
    const identity = [
      [1, 0],
      [0, 1],
    ];
    // ABCD: position 0 is block 0, column 0, and only output 0 depends on it.
    expect(hillChangedOutputs("ABCD", identity, 0)).toEqual([0]);
    // Position 3 is block 1, column 1, and only output 3 depends on it.
    expect(hillChangedOutputs("ABCD", identity, 3)).toEqual([3]);
    // Every output of the GYB key depends on its first column, since all three entries are non-zero.
    expect(hillChangedOutputs("ACT", KEY3, 0)).toEqual([0, 1, 2]);
  });

  it("refuses a position outside the padded text", () => {
    expect(() => hillChangedOutputs("AB", KEY2, 2)).toThrow(RangeError);
  });
});
