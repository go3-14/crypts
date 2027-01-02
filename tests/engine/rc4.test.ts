import { describe, expect, test } from "vitest";
import {
  countSecondBytes,
  fromDigits,
  rc4Keystream,
  rc4Xor,
  toDigits,
} from "../../app/engine/rc4";
import vectors from "./fixtures/rfc6229.json";

const fromHex = (hex: string) => Uint8Array.from(Buffer.from(hex, "hex"));
const toHex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");

describe("RC4 against RFC 6229", () => {
  test.each(vectors)("key $key matches at every listed offset", (vector) => {
    const stream = rc4Keystream(fromHex(vector.key), 4112);
    for (const [offset, hex] of Object.entries(vector.blocks)) {
      const from = Number(offset);
      expect(toHex(stream.slice(from, from + 16)), `offset ${offset}`).toBe(
        hex,
      );
    }
  });
});

describe("RC4 with a state size", () => {
  test("16 values match a separate textbook loop", () => {
    // No published vectors exist for 16 values, so the expected stream comes from a separate plain loop, not from the
    // engine.
    const key = [1, 2];
    const s = Array.from({ length: 16 }, (_, i) => i);
    let j = 0;
    for (let i = 0; i < 16; i += 1) {
      j = (j + s[i]! + key[i % 2]!) % 16;
      [s[i], s[j]] = [s[j]!, s[i]!];
    }
    const expected: number[] = [];
    j = 0;
    for (let n = 1; n <= 40; n += 1) {
      const i = n % 16;
      j = (j + s[i]!) % 16;
      [s[i], s[j]] = [s[j]!, s[i]!];
      expected.push(s[(s[i]! + s[j]!) % 16]!);
    }
    expect([...rc4Keystream(Uint8Array.from(key), 40, 16)]).toEqual(expected);
  });

  test.each([16, 256] as const)(
    "size %i: XOR twice gives the input",
    (size) => {
      const key = Uint8Array.from([3, 1, 4, 1, 5]);
      const data = Uint8Array.from({ length: 50 }, (_, i) => (i * 7) % size);
      const sent = rc4Xor(key, data, size);
      expect(sent).not.toEqual(data);
      expect(rc4Xor(key, sent, size)).toEqual(data);
    },
  );

  test("bytes split into hex digits, high digit first, and join again", () => {
    const bytes = Uint8Array.from([0xa5, 0x0f, 0x00]);
    expect([...toDigits(bytes)]).toEqual([10, 5, 0, 15, 0, 0]);
    expect(fromDigits(toDigits(bytes))).toEqual(bytes);
  });

  test("an empty key, a key longer than the state and a value outside it are refused", () => {
    expect(() => rc4Keystream(new Uint8Array(), 1)).toThrow(RangeError);
    expect(() => rc4Keystream(new Uint8Array(257), 1)).toThrow(RangeError);
    expect(() => rc4Keystream(new Uint8Array(17), 1, 16)).toThrow(RangeError);
    expect(() => rc4Keystream(Uint8Array.of(16), 1, 16)).toThrow(RangeError);
  });
});

describe("the second-byte count", () => {
  // A repeatable source, so the statistics below cannot fail by chance.
  function seeded(seed: number) {
    let state = seed;
    return (length: number) =>
      Uint8Array.from({ length }, () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state >>> 24;
      });
  }

  test("counts the same second bytes as the full cipher", () => {
    const keys = seeded(7)(16 * 500);
    const expected = new Array<number>(256).fill(0);
    for (let at = 0; at < keys.length; at += 16) {
      const second = rc4Keystream(keys.slice(at, at + 16), 2)[1]!;
      expected[second]! += 1;
    }
    const counts = new Array<number>(256).fill(0);
    countSecondBytes(keys, 16, counts);
    expect(counts).toEqual(expected);
  });

  test("adds to the counts it is given and refuses a broken block of keys", () => {
    const counts = new Array<number>(256).fill(1);
    countSecondBytes(seeded(1)(160), 16, counts);
    expect(counts.reduce((a, b) => a + b)).toBe(266);
    expect(() => countSecondBytes(new Uint8Array(17), 16, counts)).toThrow(
      RangeError,
    );
  });

  test("0 comes up about twice as often as a fair share over 65,536 keys", () => {
    const counts = new Array<number>(256).fill(0);
    countSecondBytes(seeded(2027)(16 * 65536), 16, counts);
    expect(counts.indexOf(Math.max(...counts))).toBe(0);
    expect(counts[0]! / 256).toBeGreaterThan(1.7);
    expect(counts[0]! / 256).toBeLessThan(2.3);
  });
});
