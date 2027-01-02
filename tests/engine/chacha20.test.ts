import { createCipheriv } from "node:crypto";
import fc from "fast-check";
import { describe, expect, test } from "vitest";
import {
  chacha20Xor,
  chachaBlock,
  initialState,
  QUARTERS,
  quarterRound,
} from "../../app/engine/chacha20";

const bytes = (hex: string) => Uint8Array.from(Buffer.from(hex, "hex"));
const words = (state: Iterable<number>) =>
  Array.from(state, (word) => word.toString(16).padStart(8, "0")).join(" ");
const hex = (data: Uint8Array) => Buffer.from(data).toString("hex");

const KEY = Uint8Array.from({ length: 32 }, (_, i) => i);
const NONCE = bytes("000000090000004a00000000");

describe("RFC 8439 vectors", () => {
  test("the quarter round (section 2.1.1)", () => {
    const state = Uint32Array.of(
      0x11111111,
      0x01020304,
      0x9b8d6f43,
      0x01234567,
    );
    quarterRound(state, [0, 1, 2, 3]);
    expect(words(state)).toBe("ea2a92f4 cb1cf8ce 4581472e 5881c4bb");
  });

  test("every stage of the block function (section 2.3.2)", () => {
    const block = chachaBlock(KEY, 1, NONCE);
    expect(words(block.initial)).toBe(
      "61707865 3320646e 79622d32 6b206574 03020100 07060504 0b0a0908 0f0e0d0c 13121110 17161514 1b1a1918 1f1e1d1c 00000001 09000000 4a000000 00000000",
    );
    expect(words(block.mixed)).toBe(
      "837778ab e238d763 a67ae21e 5950bb2f c4f2d0c7 fc62bb2f 8fa018fc 3f5ec7b7 335271c2 f29489f3 eabda8fc 82e46ebd d19c12b4 b04e16de 9e83d0cb 4e3c50a2",
    );
    expect(words(block.final)).toBe(
      "e4e7f110 15593bd1 1fdd0f50 c47120a3 c7f4d1c7 0368c033 9aaa2204 4e6cd4c3 466482d2 09aa9f07 05d7c214 a2028bd9 d19c12b5 b94e16de e883d0cb 4e3c50a2",
    );
    expect(hex(block.keystream)).toBe(
      "10f1e7e4d13b5915500fdd1fa32071c4c7d1f4c733c068030422aa9ac3d46c4ed2826446079faa0914c2d705d98b02a2b5129cd1de164eb9cbd083e8a2503c4e",
    );
  });

  const zeros = "00".repeat(32);
  test.each([
    [
      "1",
      zeros,
      "00".repeat(12),
      0,
      "76b8e0ada0f13d90405d6ae55386bd28bdd219b8a08ded1aa836efcc8b770dc7da41597c5157488d7724e03fb8d84a376a43b8f41518a11cc387b669b2ee6586",
    ],
    [
      "2",
      zeros,
      "00".repeat(12),
      1,
      "9f07e7be5551387a98ba977c732d080dcb0f29a048e3656912c6533e32ee7aed29b721769ce64e43d57133b074d839d531ed1f28510afb45ace10a1f4b794d6f",
    ],
    [
      "3",
      `${"00".repeat(31)}01`,
      "00".repeat(12),
      1,
      "3aeb5224ecf849929b9d828db1ced4dd832025e8018b8160b82284f3c949aa5a8eca00bbb4a73bdad192b5c42f73f2fd4e273644c8b36125a64addeb006c13a0",
    ],
    [
      "4",
      `00ff${"00".repeat(30)}`,
      "00".repeat(12),
      2,
      "72d54dfbf12ec44b362692df94137f328fea8da73990265ec1bbbea1ae9af0ca13b25aa26cb4a648cb9b9d1be65b2c0924a66c54d545ec1b7374f4872e99f096",
    ],
    [
      "5",
      zeros,
      `${"00".repeat(11)}02`,
      0,
      "c2c64d378cd536374ae204b9ef933fcd1a8b2288b3dfa49672ab765b54ee27c78a970e0e955c14f3a88e741b97c286f75f8fc299e8148362fa198a39531bed6d",
    ],
  ])("keystream %s of appendix A.1", (_, key, nonce, counter, keystream) => {
    expect(hex(chachaBlock(bytes(key), counter, bytes(nonce)).keystream)).toBe(
      keystream,
    );
  });
});

describe("whole messages", () => {
  const input = fc.record({
    key: fc.uint8Array({ minLength: 32, maxLength: 32 }),
    nonce: fc.uint8Array({ minLength: 12, maxLength: 12 }),
    counter: fc.nat(1_000_000),
    data: fc.uint8Array({ maxLength: 256 }),
  });

  test("agrees with the system's own ChaCha20", () => {
    fc.assert(
      fc.property(input, ({ key, nonce, counter, data }) => {
        const start = Buffer.alloc(4);
        start.writeUInt32LE(counter);
        const system = createCipheriv(
          "chacha20",
          key,
          Buffer.concat([start, nonce]),
        );
        expect(hex(chacha20Xor(key, counter, nonce, data))).toBe(
          Buffer.concat([system.update(data), system.final()]).toString("hex"),
        );
      }),
    );
  });

  test("the same call decrypts", () => {
    fc.assert(
      fc.property(input, ({ key, nonce, counter, data }) => {
        const sent = chacha20Xor(key, counter, nonce, data);
        expect(chacha20Xor(key, counter, nonce, sent)).toEqual(data);
      }),
    );
  });
});

test("each round touches all 16 words once", () => {
  for (const round of [QUARTERS.slice(0, 4), QUARTERS.slice(4)]) {
    expect(round.flat().sort((a, b) => a - b)).toEqual(
      Array.from({ length: 16 }, (_, i) => i),
    );
  }
});

test("wrong sizes and a counter that would wrap are refused", () => {
  expect(() => initialState(KEY.slice(1), 0, NONCE)).toThrow(RangeError);
  expect(() => initialState(KEY, 0, NONCE.slice(1))).toThrow(RangeError);
  expect(() => initialState(KEY, -1, NONCE)).toThrow(RangeError);
  expect(() => initialState(KEY, 2 ** 32, NONCE)).toThrow(RangeError);
  // The second block would need counter 2^32, and wrapping to 0 would repeat a keystream.
  expect(() =>
    chacha20Xor(KEY, 2 ** 32 - 1, NONCE, new Uint8Array(65)),
  ).toThrow(RangeError);
  expect(chacha20Xor(KEY, 2 ** 32 - 1, NONCE, new Uint8Array(64))).toHaveLength(
    64,
  );
});
