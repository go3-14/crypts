import { describe, expect, it } from "vitest";
import {
  decryptStates,
  encryptStates,
  expandKey,
  keySizeForLength,
  type AesOpId,
  type AesRun,
} from "../../../app/engine/aes";

// Every expected value below is copied from the published standard, FIPS 197 (NIST, November
// 2001), in the PDF at https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197.pdf. Each comment
// names the appendix and the listing line it comes from. None of them is taken from the engine.

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

// Each word as 8 hex digits, in order, so a key schedule can be compared with the standard's table.
function wordsHex(words: Uint32Array, from: number, to: number): string[] {
  const out: string[] = [];
  for (let i = from; i <= to; i++) {
    const word = words[i];
    if (word === undefined) {
      throw new RangeError(`no word ${i}`);
    }
    out.push(word.toString(16).padStart(8, "0"));
  }
  return out;
}

// The state after the first operation with this id and round. Looked up by id, never by index,
// so a change in the number of steps cannot make a check pass for the wrong operation.
function stateAfter(run: AesRun, id: AesOpId, round: number): string {
  const step = run.steps.find(
    (candidate) => candidate.id === id && candidate.round === round,
  );
  if (step === undefined) {
    throw new Error(`no step ${id} in round ${round}`);
  }
  return toHex(step.after);
}

const PLAINTEXT_00 = "00112233445566778899aabbccddeeff";
const KEY_128_C1 = "000102030405060708090a0b0c0d0e0f";
const KEY_192_C2 = "000102030405060708090a0b0c0d0e0f1011121314151617";
const KEY_256_C3 =
  "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f";

describe("FIPS 197 Appendix B (AES-128, the worked round example)", () => {
  const key = fromHex("2b7e151628aed2a6abf7158809cf4f3c");
  const plaintext = fromHex("3243f6a8885a308d313198a2e0370734");

  it("encrypts to the Appendix B output 3925841d02dc09fbdc118597196a0b32", () => {
    // Appendix B, "Output" (column-major: 39 25 84 1d, 02 dc 09 fb, dc 11 85 97, 19 6a 0b 32).
    const run = encryptStates(key, plaintext);
    expect(toHex(run.output)).toBe("3925841d02dc09fbdc118597196a0b32");
  });

  it("gives the Appendix B state after the initial AddRoundKey, byte by byte", () => {
    // Appendix B, round 1 "Start of Round" (rows 19 a0 9a e9 / 3d f4 c6 f8 / e3 e2 8d 48 /
    // be 2b 2a 08), read down each column.
    const run = encryptStates(key, plaintext);
    expect(stateAfter(run, "ark0", 0)).toBe("193de3bea0f4e22b9ac68d2ae9f84808");
  });

  it("gives the Appendix B round 1 state after SubBytes, byte by byte", () => {
    // Appendix B, round 1 "After SubBytes" (rows d4 e0 b8 1e / 27 bf b4 41 / 11 98 5d 52 /
    // ae f1 e5 30), read down each column.
    const run = encryptStates(key, plaintext);
    expect(stateAfter(run, "sub", 1)).toBe("d42711aee0bf98f1b8b45de51e415230");
  });

  it("gives the Appendix B round 1 state after ShiftRows, byte by byte", () => {
    // Appendix B, round 1 "After ShiftRows" (rows d4 e0 b8 1e / bf b4 41 27 / 5d 52 11 98 /
    // 30 ae f1 e5), read down each column.
    const run = encryptStates(key, plaintext);
    expect(stateAfter(run, "shift", 1)).toBe(
      "d4bf5d30e0b452aeb84111f11e2798e5",
    );
  });

  it("gives the Appendix B round 1 state after MixColumns, byte by byte", () => {
    // Appendix B, round 1 "After MixColumns" (rows 04 e0 48 28 / 66 cb f8 06 / 81 19 d3 26 /
    // e5 9a 7a 4c), read down each column.
    const run = encryptStates(key, plaintext);
    expect(stateAfter(run, "mix", 1)).toBe("046681e5e0cb199a48f8d37a2806264c");
  });

  it("gives the Appendix B state at the start of round 2, after AddRoundKey with round key 1", () => {
    // Appendix B, round 2 "Start of Round" (rows a4 68 6b 02 / 9c 9f 5b 6a / 7f 35 ea 50 /
    // f2 2b 43 49), read down each column.
    const run = encryptStates(key, plaintext);
    expect(stateAfter(run, "ark", 1)).toBe("a49c7ff2689f352b6b5bea43026a5049");
  });

  it("gives round key 1 and round key 10 of the Appendix A.1 expansion, word by word", () => {
    // Appendix A.1, rows 4 to 7 (w[4] to w[7], round key 1) and rows 40 to 43 (round key 10).
    const words = expandKey(key);
    expect(wordsHex(words, 4, 7)).toEqual([
      "a0fafe17",
      "88542cb1",
      "23a33939",
      "2a6c7605",
    ]);
    expect(wordsHex(words, 40, 43)).toEqual([
      "d014f9a8",
      "c9ee2589",
      "e13f0cc8",
      "b6630ca6",
    ]);
  });
});

describe("FIPS 197 Appendix C (example vectors for each key size)", () => {
  const plaintext = fromHex(PLAINTEXT_00);

  it("C.1 (AES-128): ciphertext 69c4e0d86a7b0430d8cdb78070b4c55a", () => {
    // Appendix C.1, CIPHER (ENCRYPT), round[10].output.
    const run = encryptStates(fromHex(KEY_128_C1), plaintext);
    expect(run.nr).toBe(10);
    expect(toHex(run.output)).toBe("69c4e0d86a7b0430d8cdb78070b4c55a");
  });

  it("C.2 (AES-192, 12 rounds): ciphertext dda97ca4864cdfe06eaf70a0ec0d7191", () => {
    // Appendix C.2, CIPHER (ENCRYPT), round[12].output. Checked against the NIST PDF, not the engine.
    const run = encryptStates(fromHex(KEY_192_C2), plaintext);
    expect(run.nr).toBe(12);
    expect(toHex(run.output)).toBe("dda97ca4864cdfe06eaf70a0ec0d7191");
  });

  it("C.2 (AES-192): the state at the start of round 2 matches the standard", () => {
    // Appendix C.2, CIPHER (ENCRYPT), round[ 2].start = 4f63760643e0aa85aff8c9d041fa0de4.
    const run = encryptStates(fromHex(KEY_192_C2), plaintext);
    expect(stateAfter(run, "ark", 1)).toBe("4f63760643e0aa85aff8c9d041fa0de4");
  });

  it("C.3 (AES-256, 14 rounds): ciphertext 8ea2b7ca516745bfeafc49904b496089", () => {
    // Appendix C.3, CIPHER (ENCRYPT), round[14].output. Checked against the NIST PDF, not the engine.
    const run = encryptStates(fromHex(KEY_256_C3), plaintext);
    expect(run.nr).toBe(14);
    expect(toHex(run.output)).toBe("8ea2b7ca516745bfeafc49904b496089");
  });

  it("C.3 (AES-256): the state at the start of round 2 matches the standard", () => {
    // Appendix C.3, CIPHER (ENCRYPT), round[ 2].start = 4f63760643e0aa85efa7213201a4e705.
    const run = encryptStates(fromHex(KEY_256_C3), plaintext);
    expect(stateAfter(run, "ark", 1)).toBe("4f63760643e0aa85efa7213201a4e705");
  });
});

describe("key schedule word counts and last round keys (FIPS 197 Appendix A)", () => {
  it("has 44, 52 and 60 words for the three key sizes", () => {
    expect(expandKey(new Uint8Array(16)).length).toBe(44);
    expect(expandKey(new Uint8Array(24)).length).toBe(52);
    expect(expandKey(new Uint8Array(32)).length).toBe(60);
  });

  it("gives AES-192 word w[51] = 01002202 for the Appendix A.2 key", () => {
    // Appendix A.2, cipher key 8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b. Rows 46 to 51.
    const words = expandKey(
      fromHex("8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b"),
    );
    expect(wordsHex(words, 0, 5)).toEqual([
      "8e73b0f7",
      "da0e6452",
      "c810f32b",
      "809079e5",
      "62f8ead2",
      "522c6b7b",
    ]);
    expect(wordsHex(words, 50, 51)).toEqual(["8ecc7204", "01002202"]);
  });

  it("gives AES-256 word w[59] = 706c631e for the Appendix A.3 key", () => {
    // Appendix A.3, cipher key 603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4.
    const words = expandKey(
      fromHex(
        "603deb1015ca71be2b73aef0857d77811f352c073b6108d72d9810a30914dff4",
      ),
    );
    expect(wordsHex(words, 0, 7)).toEqual([
      "603deb10",
      "15ca71be",
      "2b73aef0",
      "857d7781",
      "1f352c07",
      "3b6108d7",
      "2d9810a3",
      "0914dff4",
    ]);
    expect(wordsHex(words, 58, 59)).toEqual(["046df344", "706c631e"]);
  });
});

describe("decryption (straightforward inverse cipher, FIPS 197 Appendix C inverse listings)", () => {
  it("decrypts the Appendix B ciphertext back to the Appendix B input", () => {
    const run = decryptStates(
      fromHex("2b7e151628aed2a6abf7158809cf4f3c"),
      fromHex("3925841d02dc09fbdc118597196a0b32"),
    );
    expect(toHex(run.output)).toBe("3243f6a8885a308d313198a2e0370734");
  });

  it("starts at round Nr and ends with round 0 operations, with no InvMixColumns in round 0", () => {
    const run = decryptStates(
      fromHex(KEY_128_C1),
      fromHex("69c4e0d86a7b0430d8cdb78070b4c55a"),
    );
    expect(run.steps[0]?.id).toBe("load");
    expect(run.steps[0]?.round).toBe(10);
    expect(run.steps.length).toBe(41);
    expect(
      run.steps.some((step) => step.id === "inv-mix" && step.round === 0),
    ).toBe(false);
  });

  it("matches the C.1 inverse listing round states (AES-128), byte by byte", () => {
    // Appendix C.1, INVERSE CIPHER (DECRYPT): round[1].istart, is_row, is_box, ik_add, then
    // round[2].istart, and round[10].is_row, is_box and ioutput.
    const run = decryptStates(
      fromHex(KEY_128_C1),
      fromHex("69c4e0d86a7b0430d8cdb78070b4c55a"),
    );
    expect(stateAfter(run, "ark0", 10)).toBe(
      "7ad5fda789ef4e272bca100b3d9ff59f",
    );
    expect(stateAfter(run, "inv-shift", 9)).toBe(
      "7a9f102789d5f50b2beffd9f3dca4ea7",
    );
    expect(stateAfter(run, "inv-sub", 9)).toBe(
      "bd6e7c3df2b5779e0b61216e8b10b689",
    );
    expect(stateAfter(run, "ark", 9)).toBe("e9f74eec023020f61bf2ccf2353c21c7");
    expect(stateAfter(run, "inv-mix", 9)).toBe(
      "54d990a16ba09ab596bbf40ea111702f",
    );
    expect(stateAfter(run, "inv-mix", 1)).toBe(
      "6353e08c0960e104cd70b751bacad0e7",
    );
    expect(stateAfter(run, "inv-shift-last", 0)).toBe(
      "63cab7040953d051cd60e0e7ba70e18c",
    );
    expect(stateAfter(run, "inv-sub-last", 0)).toBe(
      "00102030405060708090a0b0c0d0e0f0",
    );
    expect(toHex(run.output)).toBe(PLAINTEXT_00);
  });

  it("matches the C.2 inverse listing round 2 state (AES-192)", () => {
    // Appendix C.2, INVERSE CIPHER (DECRYPT), round[ 2].istart = c494bffae62322ab4bb5dc4e6fce69dd.
    const run = decryptStates(
      fromHex(KEY_192_C2),
      fromHex("dda97ca4864cdfe06eaf70a0ec0d7191"),
    );
    expect(run.nr).toBe(12);
    expect(stateAfter(run, "inv-mix", 11)).toBe(
      "c494bffae62322ab4bb5dc4e6fce69dd",
    );
    expect(toHex(run.output)).toBe(PLAINTEXT_00);
  });

  it("matches the C.3 inverse listing round 2 state (AES-256)", () => {
    // Appendix C.3, INVERSE CIPHER (DECRYPT), round[ 2].istart = d1ed44fd1a0f3f2afa4ff27b7c332a69.
    const run = decryptStates(
      fromHex(KEY_256_C3),
      fromHex("8ea2b7ca516745bfeafc49904b496089"),
    );
    expect(run.nr).toBe(14);
    expect(stateAfter(run, "inv-mix", 13)).toBe(
      "d1ed44fd1a0f3f2afa4ff27b7c332a69",
    );
    expect(toHex(run.output)).toBe(PLAINTEXT_00);
  });

  it("round-trips the Appendix C plaintext at every key size", () => {
    const cases: Array<[string, string]> = [
      [KEY_128_C1, "69c4e0d86a7b0430d8cdb78070b4c55a"],
      [KEY_192_C2, "dda97ca4864cdfe06eaf70a0ec0d7191"],
      [KEY_256_C3, "8ea2b7ca516745bfeafc49904b496089"],
    ];
    for (const [key, ciphertext] of cases) {
      expect(
        toHex(decryptStates(fromHex(key), fromHex(ciphertext)).output),
      ).toBe(PLAINTEXT_00);
    }
  });
});

describe("keySizeForLength", () => {
  it("maps 16, 24 and 32 bytes to 128, 192 and 256", () => {
    expect(keySizeForLength(16)).toBe(128);
    expect(keySizeForLength(24)).toBe(192);
    expect(keySizeForLength(32)).toBe(256);
  });

  it("returns null for any other length, and never pads a key", () => {
    expect(keySizeForLength(15)).toBeNull();
    expect(keySizeForLength(17)).toBeNull();
    expect(keySizeForLength(0)).toBeNull();
    expect(keySizeForLength(33)).toBeNull();
  });
});
