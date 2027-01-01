import { describe, expect, it } from "vitest";
import { xorOverlap } from "../../app/attacks/reusedPad";
import {
  PICTURE_SIDE,
  PICTURES,
  encryptPicture,
} from "../../app/attacks/reusedPadPictures";
import { seededRandom } from "../../app/engine/rng";

const share = (bits: Uint8Array) =>
  bits.reduce((sum, bit) => sum + bit, 0) / bits.length;

function randomPad(seed: number): Uint8Array {
  const random = seededRandom(seed);
  return Uint8Array.from({ length: PICTURE_SIDE ** 2 }, () =>
    Math.floor(random() * 256),
  );
}

describe("the two pictures", () => {
  it.each(PICTURES.map((p) => [p.name, p.bits] as const))(
    "%s is 64 by 64 bits, with a clear share of both values",
    (_name, bits) => {
      expect(bits).toHaveLength(64 * 64);
      expect(bits.every((bit) => bit === 0 || bit === 1)).toBe(true);
      expect(share(bits)).toBeGreaterThan(0.1);
      expect(share(bits)).toBeLessThan(0.6);
    },
  );

  it("differ in many places, so both outlines show when they are combined", () => {
    const [a, b] = PICTURES;
    expect(share(xorOverlap(a.bits, b.bits))).toBeGreaterThan(0.1);
  });
});

describe("encryptPicture", () => {
  it("combining two encrypted pictures gives the XOR of the originals, for any pad", () => {
    const [a, b] = PICTURES;
    for (let seed = 1; seed <= 20; seed++) {
      const pad = randomPad(seed);
      expect(
        xorOverlap(encryptPicture(a.bits, pad), encryptPicture(b.bits, pad)),
      ).toEqual(xorOverlap(a.bits, b.bits));
    }
  });

  it("gives about as many set pixels as unset ones", () => {
    for (const { bits } of PICTURES) {
      const encrypted = encryptPicture(bits, randomPad(3));
      expect(encrypted.every((bit) => bit === 0 || bit === 1)).toBe(true);
      expect(share(encrypted)).toBeGreaterThan(0.45);
      expect(share(encrypted)).toBeLessThan(0.55);
    }
  });

  it("refuses a pad that is too short", () => {
    expect(() => encryptPicture(PICTURES[0].bits, new Uint8Array(10))).toThrow(
      RangeError,
    );
  });
});
