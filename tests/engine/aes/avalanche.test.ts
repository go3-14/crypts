import { createCipheriv } from "node:crypto";
import { describe, expect, it } from "vitest";
import { NR_BY_KEY_SIZE } from "../../../app/engine/aes";
import {
  avalancheRounds,
  flipBit,
  type AvalancheResult,
} from "../../../app/engine/avalanche";

// The published FIPS 197 vectors that these tests use. They are copied from the standard, not from
// the engine: Appendix B for AES-128, and Appendix C.2 and C.3 for AES-192 and AES-256.
function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

const APPENDIX_B_KEY = fromHex("2b7e151628aed2a6abf7158809cf4f3c");
const APPENDIX_B_BLOCK = fromHex("3243f6a8885a308d313198a2e0370734");
const C2_KEY = fromHex("000102030405060708090a0b0c0d0e0f1011121314151617");
const C3_KEY = fromHex(
  "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f",
);
const C_BLOCK = fromHex("00112233445566778899aabbccddeeff");

// The result when the call succeeded. A test that gets an error fails here with its message.
function ok(result: AvalancheResult) {
  if (!result.ok) {
    throw new Error(`expected a result, got: ${result.error}`);
  }
  return result;
}

function popcount(bytes: Uint8Array): number {
  let total = 0;
  for (const byte of bytes) {
    let value = byte;
    while (value !== 0) {
      total += value & 1;
      value >>>= 1;
    }
  }
  return total;
}

function xorBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  return Uint8Array.from(a, (byte, i) => byte ^ (b[i] ?? 0));
}

// The ciphertext from node:crypto for one block. Its output is the state after round Nr, so the
// number of bits that differ between two ciphertexts is the final round's changed-bit count.
function nodeCiphertext(key: Uint8Array, block: Uint8Array): Uint8Array {
  const cipher = createCipheriv(
    `aes-${key.length * 8}-ecb` as "aes-128-ecb",
    key,
    null,
  );
  cipher.setAutoPadding(false);
  return new Uint8Array(Buffer.concat([cipher.update(block), cipher.final()]));
}

describe("flipBit", () => {
  it("flips the most significant bit of byte 0 for bit 0", () => {
    const zero = new Uint8Array(16);
    const flipped = flipBit(zero, 0);
    expect(flipped[0]).toBe(0x80);
    expect(Array.from(flipped.slice(1))).toEqual(Array(15).fill(0));
  });

  it("numbers bits from the most significant bit of each byte", () => {
    const zero = new Uint8Array(16);
    expect(flipBit(zero, 7)[0]).toBe(0x01);
    expect(flipBit(zero, 8)[1]).toBe(0x80);
    expect(flipBit(zero, 127)[15]).toBe(0x01);
  });

  it("returns a copy and leaves the input unchanged", () => {
    const original = Uint8Array.from(APPENDIX_B_BLOCK);
    flipBit(original, 3);
    expect(Array.from(original)).toEqual(Array.from(APPENDIX_B_BLOCK));
  });

  it("flips exactly one bit", () => {
    const original = Uint8Array.from(APPENDIX_B_BLOCK);
    const flipped = flipBit(original, 42);
    expect(popcount(xorBytes(original, flipped))).toBe(1);
  });

  it("throws a RangeError that names the bit when it is out of range", () => {
    expect(() => flipBit(new Uint8Array(16), 128)).toThrow(RangeError);
    expect(() => flipBit(new Uint8Array(16), 128)).toThrow(/bit 128/);
    expect(() => flipBit(new Uint8Array(16), -1)).toThrow(/bit -1/);
  });
});

describe("avalancheRounds, round 0 counts", () => {
  it("changes exactly one bit at round 0 for an input flip (Appendix B, bit 0)", () => {
    const result = ok(
      avalancheRounds(APPENDIX_B_KEY, APPENDIX_B_BLOCK, {
        target: "input",
        bit: 0,
      }),
    );
    expect(result.round0Changes).toBe(1);
    expect(result.rounds[0]?.count).toBe(1);
  });

  it("changes exactly one bit at round 0 for every input bit from 0 to 127", () => {
    for (let bit = 0; bit < 128; bit++) {
      const result = ok(
        avalancheRounds(APPENDIX_B_KEY, APPENDIX_B_BLOCK, {
          target: "input",
          bit,
        }),
      );
      expect(result.round0Changes, `input bit ${bit}`).toBe(1);
    }
  });

  it("changes exactly one bit at round 0 for a key flip at bit 127 (AES-128)", () => {
    const result = ok(
      avalancheRounds(APPENDIX_B_KEY, APPENDIX_B_BLOCK, {
        target: "key",
        bit: 127,
      }),
    );
    expect(result.round0Changes).toBe(1);
  });

  it("changes exactly one bit at round 0 for a key flip at bit 127 (AES-256)", () => {
    const result = ok(
      avalancheRounds(C3_KEY, C_BLOCK, { target: "key", bit: 127 }),
    );
    expect(result.round0Changes).toBe(1);
  });

  it("changes no bits at round 0 for a key flip at bit 128 (AES-192)", () => {
    const result = ok(
      avalancheRounds(C2_KEY, C_BLOCK, { target: "key", bit: 128 }),
    );
    expect(result.round0Changes).toBe(0);
  });

  it("changes no bits at round 0 for a key flip at bit 191 (AES-192)", () => {
    const result = ok(
      avalancheRounds(C2_KEY, C_BLOCK, { target: "key", bit: 191 }),
    );
    expect(result.round0Changes).toBe(0);
  });

  it("changes no bits at round 0 for a key flip at bit 255 (AES-256)", () => {
    const result = ok(
      avalancheRounds(C3_KEY, C_BLOCK, { target: "key", bit: 255 }),
    );
    expect(result.round0Changes).toBe(0);
  });

  it("changes one bit at round 0 for a key flip at bit 127 with a 24-byte key", () => {
    const result = ok(
      avalancheRounds(C2_KEY, C_BLOCK, { target: "key", bit: 127 }),
    );
    expect(result.round0Changes).toBe(1);
  });
});

describe("avalancheRounds, shape", () => {
  it.each([
    [APPENDIX_B_KEY, 128],
    [C2_KEY, 192],
    [C3_KEY, 256],
  ])(
    "returns Nr plus 1 rounds, each with 128 flags (key of %i bytes)",
    (key, size) => {
      const nr = NR_BY_KEY_SIZE[size as 128 | 192 | 256];
      const result = ok(
        avalancheRounds(key, C_BLOCK, { target: "input", bit: 5 }),
      );
      expect(result.rounds).toHaveLength(nr + 1);
      result.rounds.forEach((round, index) => {
        expect(round.round).toBe(index);
        expect(round.changed).toHaveLength(128);
        expect(round.count).toBe(popcount(round.changed));
      });
    },
  );

  it("has a count greater than 0 at round Nr for an input flip", () => {
    const result = ok(
      avalancheRounds(APPENDIX_B_KEY, APPENDIX_B_BLOCK, {
        target: "input",
        bit: 0,
      }),
    );
    expect(result.rounds[10]?.count).toBeGreaterThan(0);
  });

  it("reports the round Nr count for an input flip as 128 bits or fewer and over 0", () => {
    const result = ok(
      avalancheRounds(C3_KEY, C_BLOCK, { target: "input", bit: 77 }),
    );
    const last = result.rounds[14];
    expect(last?.count).toBeGreaterThan(0);
    expect(last?.count).toBeLessThanOrEqual(128);
  });
});

describe("avalancheRounds, final round against node:crypto", () => {
  // The state after round Nr is the ciphertext. Node's ECB cipher gives that ciphertext for both
  // the original and the flipped input, so the number of differing bits is an independent count.
  const cases: Array<{
    name: string;
    key: Uint8Array;
    flip: { target: "input" | "key"; bit: number };
  }> = [
    {
      name: "AES-128 input bit 0",
      key: APPENDIX_B_KEY,
      flip: { target: "input", bit: 0 },
    },
    {
      name: "AES-128 input bit 63",
      key: APPENDIX_B_KEY,
      flip: { target: "input", bit: 63 },
    },
    {
      name: "AES-128 input bit 127",
      key: APPENDIX_B_KEY,
      flip: { target: "input", bit: 127 },
    },
    {
      name: "AES-128 key bit 127",
      key: APPENDIX_B_KEY,
      flip: { target: "key", bit: 127 },
    },
    {
      name: "AES-192 input bit 0",
      key: C2_KEY,
      flip: { target: "input", bit: 0 },
    },
    {
      name: "AES-192 input bit 100",
      key: C2_KEY,
      flip: { target: "input", bit: 100 },
    },
    { name: "AES-192 key bit 0", key: C2_KEY, flip: { target: "key", bit: 0 } },
    {
      name: "AES-192 key bit 128",
      key: C2_KEY,
      flip: { target: "key", bit: 128 },
    },
    {
      name: "AES-192 key bit 191",
      key: C2_KEY,
      flip: { target: "key", bit: 191 },
    },
    {
      name: "AES-256 input bit 5",
      key: C3_KEY,
      flip: { target: "input", bit: 5 },
    },
    {
      name: "AES-256 key bit 128",
      key: C3_KEY,
      flip: { target: "key", bit: 128 },
    },
    {
      name: "AES-256 key bit 255",
      key: C3_KEY,
      flip: { target: "key", bit: 255 },
    },
  ];

  it.each(cases)(
    "$name: final round count equals the node:crypto difference",
    ({ key, flip }) => {
      const result = ok(avalancheRounds(key, C_BLOCK, flip));
      const flippedKey = flip.target === "key" ? flipBit(key, flip.bit) : key;
      const flippedBlock =
        flip.target === "input" ? flipBit(C_BLOCK, flip.bit) : C_BLOCK;
      const expected = popcount(
        xorBytes(
          nodeCiphertext(key, C_BLOCK),
          nodeCiphertext(flippedKey, flippedBlock),
        ),
      );
      const last = result.rounds[result.rounds.length - 1];
      expect(last?.count).toBe(expected);
    },
  );
});

describe("avalancheRounds, invalid input", () => {
  it("returns an error value for an input bit past the block", () => {
    const result = avalancheRounds(APPENDIX_B_KEY, APPENDIX_B_BLOCK, {
      target: "input",
      bit: 128,
    });
    expect(result.ok).toBe(false);
  });

  it("returns an error value for a key bit past the key of 16 bytes", () => {
    const result = avalancheRounds(APPENDIX_B_KEY, APPENDIX_B_BLOCK, {
      target: "key",
      bit: 128,
    });
    expect(result.ok).toBe(false);
  });

  it("returns an error value for a key of 20 bytes", () => {
    const result = avalancheRounds(new Uint8Array(20), APPENDIX_B_BLOCK, {
      target: "input",
      bit: 0,
    });
    expect(result.ok).toBe(false);
  });

  it("changes nothing when the bit is out of range", () => {
    const key = Uint8Array.from(APPENDIX_B_KEY);
    const block = Uint8Array.from(APPENDIX_B_BLOCK);
    avalancheRounds(key, block, { target: "input", bit: 999 });
    expect(Array.from(key)).toEqual(Array.from(APPENDIX_B_KEY));
    expect(Array.from(block)).toEqual(Array.from(APPENDIX_B_BLOCK));
  });
});
