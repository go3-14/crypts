import { describe, expect, it } from "vitest";
import {
  encryptStates,
  expandKey,
  type AesStateStep,
} from "../../../app/engine/aes";
import { buildAesEncryptTrace } from "../../../app/algorithms/aes/trace";
import { AES_DEFAULT_EXAMPLE } from "../../../app/algorithms/aes/examples";
import type { GridPane, Trace } from "../../../app/trace/index";

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function stepAt(steps: readonly AesStateStep[], index: number): AesStateStep {
  const step = steps[index];
  if (step === undefined) {
    throw new Error(`no state step at index ${index}`);
  }
  return step;
}

function gridCells(trace: Trace, index: number, paneId: string): number[] {
  const pane = trace
    .at(index)
    .panes.find((candidate) => candidate.id === paneId);
  if (pane === undefined || pane.kind !== "grid") {
    throw new Error(`step ${index} has no grid pane ${paneId}`);
  }
  const grid: GridPane = pane;
  return grid.cells.map((cell) => {
    if (typeof cell !== "number") {
      throw new Error(`grid ${paneId} has a non-number cell`);
    }
    return cell;
  });
}

const APPENDIX_B = {
  plaintext: "3243f6a8885a308d313198a2e0370734",
  key: "2b7e151628aed2a6abf7158809cf4f3c",
  ciphertext: "3925841d02dc09fbdc118597196a0b32",
};

describe("AES-128 encryption of the FIPS 197 Appendix B block", () => {
  it("encrypts the Appendix B block with the Appendix B key to the published ciphertext", () => {
    const run = encryptStates(
      fromHex(APPENDIX_B.key),
      fromHex(APPENDIX_B.plaintext),
    );
    expect(toHex(run.output)).toBe(APPENDIX_B.ciphertext);
  });

  it("matches the Appendix B round states of FIPS 197, not only the final output", () => {
    const run = encryptStates(
      fromHex(APPENDIX_B.key),
      fromHex(APPENDIX_B.plaintext),
    );
    // Round 1 start: the input after AddRoundKey with round key 0.
    expect(toHex(stepAt(run.steps, 1).after)).toBe(
      "193de3bea0f4e22b9ac68d2ae9f84808",
    );
    // Round 1 after SubBytes, ShiftRows and MixColumns.
    expect(toHex(stepAt(run.steps, 2).after)).toBe(
      "d42711aee0bf98f1b8b45de51e415230",
    );
    expect(toHex(stepAt(run.steps, 3).after)).toBe(
      "d4bf5d30e0b452aeb84111f11e2798e5",
    );
    expect(toHex(stepAt(run.steps, 4).after)).toBe(
      "046681e5e0cb199a48f8d37a2806264c",
    );
    // Round 2 start: after AddRoundKey with round key 1.
    expect(toHex(stepAt(run.steps, 5).after)).toBe(
      "a49c7ff2689f352b6b5bea43026a5049",
    );
  });

  it("expands the Appendix B key to the round key of FIPS 197 Appendix A.1", () => {
    const words = expandKey(fromHex(APPENDIX_B.key));
    // Round key 1 is words 4 to 7: a0fafe17, 88542cb1, 23a33939, 2a6c7605.
    const roundKey1 = Array.from(words.slice(4, 8), (word) =>
      word.toString(16).padStart(8, "0"),
    ).join("");
    expect(roundKey1).toBe("a0fafe1788542cb123a339392a6c7605");
    expect(words.length).toBe(44);
  });

  it("returns 10 round keys for AES-128, so 44 words", () => {
    const run = encryptStates(
      fromHex(APPENDIX_B.key),
      fromHex(APPENDIX_B.plaintext),
    );
    expect(run.nr).toBe(10);
    expect(run.words.length).toBe((run.nr + 1) * 4);
  });

  it("has 41 positions for AES-128: the start, then 40 operation steps, so the last index is 40", () => {
    const trace = buildAesEncryptTrace({
      key: fromHex(APPENDIX_B.key),
      block: fromHex(APPENDIX_B.plaintext),
    });
    expect(trace.length).toBe(41);
    expect(trace.at(trace.length - 1).id).toBe("enc/r10/ark");
  });

  it("starts at enc/start and ends at enc/r10/ark", () => {
    const trace = buildAesEncryptTrace({
      key: fromHex(APPENDIX_B.key),
      block: fromHex(APPENDIX_B.plaintext),
    });
    expect(trace.at(0).id).toBe("enc/start");
    expect(trace.find("enc/r10/ark")).toBe(40);
  });

  it("has no MixColumns step in round 10", () => {
    const trace = buildAesEncryptTrace({
      key: fromHex(APPENDIX_B.key),
      block: fromHex(APPENDIX_B.plaintext),
    });
    expect(trace.find("enc/r10/mix")).toBe(-1);
    expect(trace.find("enc/r9/mix")).toBeGreaterThanOrEqual(0);
  });

  it("makes the last step's after grid equal to the engine output", () => {
    const trace = buildAesEncryptTrace({
      key: fromHex(APPENDIX_B.key),
      block: fromHex(APPENDIX_B.plaintext),
    });
    const last = trace.length - 1;
    expect(toHex(Uint8Array.from(gridCells(trace, last, "after")))).toBe(
      APPENDIX_B.ciphertext,
    );
  });

  it("builds the default example from the example record", () => {
    const trace = buildAesEncryptTrace({
      key: fromHex(AES_DEFAULT_EXAMPLE.keyHex),
      block: fromHex(AES_DEFAULT_EXAMPLE.plaintextHex),
    });
    expect(
      toHex(Uint8Array.from(gridCells(trace, trace.length - 1, "after"))),
    ).toBe(AES_DEFAULT_EXAMPLE.ciphertextHex);
  });
});

describe("AES encryption of the FIPS 197 Appendix C vectors", () => {
  const plaintext = "00112233445566778899aabbccddeeff";

  it("encrypts Appendix C.1 (AES-128)", () => {
    const run = encryptStates(
      fromHex("000102030405060708090a0b0c0d0e0f"),
      fromHex(plaintext),
    );
    expect(toHex(run.output)).toBe("69c4e0d86a7b0430d8cdb78070b4c55a");
  });

  it("encrypts Appendix C.2 (AES-192) with 12 rounds", () => {
    const run = encryptStates(
      fromHex("000102030405060708090a0b0c0d0e0f1011121314151617"),
      fromHex(plaintext),
    );
    expect(run.nr).toBe(12);
    expect(run.steps.length).toBe(4 * 12 + 1);
    expect(toHex(run.output)).toBe("dda97ca4864cdfe06eaf70a0ec0d7191");
  });

  it("encrypts Appendix C.3 (AES-256) with 14 rounds", () => {
    const run = encryptStates(
      fromHex(
        "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f",
      ),
      fromHex(plaintext),
    );
    expect(run.nr).toBe(14);
    expect(run.steps.length).toBe(4 * 14 + 1);
    expect(toHex(run.output)).toBe("8ea2b7ca516745bfeafc49904b496089");
  });

  it("rejects a key that is not 16, 24 or 32 bytes", () => {
    expect(() => encryptStates(new Uint8Array(15), new Uint8Array(16))).toThrow(
      RangeError,
    );
  });

  it("rejects a block that is not 16 bytes", () => {
    expect(() => encryptStates(new Uint8Array(16), new Uint8Array(15))).toThrow(
      RangeError,
    );
  });
});
