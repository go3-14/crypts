import { describe, expect, it } from "vitest";
import {
  cutEncrypt,
  invertKeySchedule128,
  roundKeys128,
} from "../../../app/algorithms/aes/attacks/cut";
import {
  encryptStates,
  expandKey,
  roundKeyBytes,
  subByte,
} from "../../../app/engine/aes";

const APPENDIX_B_KEY = "2b7e151628aed2a6abf7158809cf4f3c";
const APPENDIX_B_BLOCK = "3243f6a8885a308d313198a2e0370734";
const ROUND_KEY_1_APPENDIX_A1 = "a0fafe1788542cb123a339392a6c7605";
const RANDOM_CUT_CASES = 50;
const SQUARE_RUNS = 300;
const CHOSEN_PLAINTEXTS = 513;
const SET_SIZE = 256;
// The attack yields about every 2 ms. The bound is far above that, so a loaded machine does not
// fail the test. The measured figure is printed by the 300-key test.
const MAX_GAP_MS = 20;

// A seeded generator for the test's own keys and blocks. It is not the attack's generator.
function testStream(seed: number): () => number {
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

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return out;
}

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

// Round keys 0 to 4 from the engine's key expansion, which the FIPS 197 Appendix A tests cover.
function referenceRoundKeys(key: Uint8Array): number[][] {
  const bytes = roundKeyBytes(expandKey(key));
  const keys: number[][] = [];
  for (let round = 0; round <= 4; round++) {
    keys.push(bytes.slice(16 * round, 16 * round + 16));
  }
  return keys;
}

// Multiplication by x in GF(2^8), written here so the test does not use the engine's gmul.
function xtime(value: number): number {
  const shifted = value << 1;
  return (shifted & 0x100 ? shifted ^ 0x11b : shifted) & 0xff;
}

function mul(value: number, factor: 1 | 2 | 3): number {
  if (factor === 1) {
    return value;
  }
  if (factor === 2) {
    return xtime(value);
  }
  return xtime(value) ^ value;
}

function mixColumnReference(column: number[]): number[] {
  const [a0 = 0, a1 = 0, a2 = 0, a3 = 0] = column;
  return [
    mul(a0, 2) ^ mul(a1, 3) ^ a2 ^ a3,
    a0 ^ mul(a1, 2) ^ mul(a2, 3) ^ a3,
    a0 ^ a1 ^ mul(a2, 2) ^ mul(a3, 3),
    mul(a0, 3) ^ a1 ^ a2 ^ mul(a3, 2),
  ];
}

// The state is column-major: index r + 4c. ShiftRows moves row r left by r columns, so output
// (r, c) is input (r, c + r).
function shiftRowsReference(state: number[]): number[] {
  const out: number[] = new Array<number>(16).fill(0);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      out[row + 4 * column] = state[row + 4 * ((column + row) % 4)] ?? 0;
    }
  }
  return out;
}

// The cut as a plain loop: AddRoundKey 0, rounds 1 to 3 with MixColumns, then round 4 without it.
// lastRound lets a test stop after round 3, to compare with the full cipher's round states.
function referenceCut(
  key: Uint8Array,
  block: Uint8Array,
  lastRound = 4,
): number[] {
  const keys = referenceRoundKeys(key);
  let state = Array.from(block, (byte, i) => byte ^ (keys[0]?.[i] ?? 0));
  for (let round = 1; round <= lastRound; round++) {
    const shifted = shiftRowsReference(state.map((byte) => subByte(byte)));
    const mixed: number[] = [];
    if (round < 4) {
      for (let column = 0; column < 4; column++) {
        mixed.push(
          ...mixColumnReference(shifted.slice(4 * column, 4 * column + 4)),
        );
      }
    } else {
      mixed.push(...shifted);
    }
    const roundKey = keys[round] ?? [];
    state = mixed.map((byte, i) => byte ^ (roundKey[i] ?? 0));
  }
  return state;
}

describe("cut: the 4-round cut of AES-128", () => {
  it("gives the FIPS 197 Appendix A.1 round key 1 for the Appendix B key", () => {
    const keys = roundKeys128(fromHex(APPENDIX_B_KEY));
    expect(keys).toHaveLength(5);
    expect(toHex(keys[1] ?? [])).toBe(ROUND_KEY_1_APPENDIX_A1);
  });

  it("inverts the key schedule: round key 4 of the Appendix B key gives the Appendix B key back", () => {
    const roundKey4 =
      roundKeys128(fromHex(APPENDIX_B_KEY))[4] ?? new Uint8Array();
    expect(toHex(invertKeySchedule128(roundKey4))).toBe(APPENDIX_B_KEY);
  });

  it("inverts the key schedule for 50 seeded random keys", () => {
    const next = testStream(101);
    for (let i = 0; i < RANDOM_CUT_CASES; i++) {
      const key = randomBytes(next, 16);
      const roundKey4 = roundKeys128(key)[4] ?? new Uint8Array();
      expect(toHex(invertKeySchedule128(roundKey4))).toBe(toHex(key));
    }
  });

  it("encrypts the Appendix B block the same as the independent round loop", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    const cut = cutEncrypt(roundKeys128(key), block);
    expect(cut).toHaveLength(16);
    expect(toHex(cut)).toBe(toHex(referenceCut(key, block)));
  });

  it("matches the independent round loop for 50 seeded random keys and blocks", () => {
    const next = testStream(202);
    for (let i = 0; i < RANDOM_CUT_CASES; i++) {
      const key = randomBytes(next, 16);
      const block = randomBytes(next, 16);
      expect(toHex(cutEncrypt(roundKeys128(key), block))).toBe(
        toHex(referenceCut(key, block)),
      );
    }
  });

  it("matches the full cipher's state after round 3 for 50 seeded random keys", () => {
    // encryptStates is the full cipher, whose round states the vector tests check against FIPS 197.
    // Rounds 1 to 3 of the cut are the same rounds, so the state after round 3's AddRoundKey agrees.
    const next = testStream(303);
    for (let i = 0; i < RANDOM_CUT_CASES; i++) {
      const key = randomBytes(next, 16);
      const block = randomBytes(next, 16);
      const afterRound3 = encryptStates(key, block).steps.find(
        (step) => step.id === "ark" && step.round === 3,
      );
      expect(afterRound3).toBeDefined();
      expect(toHex(afterRound3?.after ?? [])).toBe(
        toHex(referenceCut(key, block, 3)),
      );
    }
  });

  it("differs from the full cipher, so the cut is not AES-128", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    const full = encryptStates(key, block).output;
    expect(toHex(cutEncrypt(roundKeys128(key), block))).not.toBe(toHex(full));
  });

  it("rejects a key that is not 16 bytes, and a block or round key list of the wrong size", () => {
    expect(() => roundKeys128(new Uint8Array(24))).toThrow(RangeError);
    const keys = roundKeys128(fromHex(APPENDIX_B_KEY));
    expect(() => cutEncrypt(keys, new Uint8Array(8))).toThrow(RangeError);
    expect(() => cutEncrypt(keys.slice(0, 4), new Uint8Array(16))).toThrow(
      RangeError,
    );
    expect(() => invertKeySchedule128(new Uint8Array(8))).toThrow(RangeError);
  });
});
