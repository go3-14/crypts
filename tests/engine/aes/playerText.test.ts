import { describe, expect, it } from "vitest";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
} from "../../../app/algorithms/aes/trace";
import {
  counterFor,
  explainStep,
  headerFor,
  namesFor,
  outputOf,
} from "../../../app/algorithms/aes/playerText";
import { AES_KEY_ROWS } from "../../../app/algorithms/aes/keyRows";
import {
  AES_DECRYPT_LISTING,
  AES_ENCRYPT_LISTING,
} from "../../../app/algorithms/aes/listing";
import { traceViolations } from "../../../app/trace/index";

// FIPS 197 Appendix B: the block, the key and the ciphertext.
const KEY = Uint8Array.from(
  "2b7e151628aed2a6abf7158809cf4f3c".match(/../g) ?? [],
  (pair) => Number.parseInt(pair, 16),
);
const BLOCK = Uint8Array.from(
  "3243f6a8885a308d313198a2e0370734".match(/../g) ?? [],
  (pair) => Number.parseInt(pair, 16),
);
const CIPHERTEXT_HEX = "3925841d02dc09fbdc118597196a0b32";

function hexOf(bytes: readonly number[]): string {
  return bytes.map((value) => value.toString(16).padStart(2, "0")).join("");
}

describe("headerFor", () => {
  it("names the encrypt start", () => {
    expect(headerFor("encrypt", { id: "enc/start" }, 10)).toBe(
      "Encrypt, start",
    );
  });

  it("names the decrypt start", () => {
    expect(headerFor("decrypt", { id: "dec/start" }, 10)).toBe(
      "Decrypt, start",
    );
  });

  it("names the round, its count and the operation", () => {
    expect(headerFor("encrypt", { id: "enc/r1/sub" }, 10)).toBe(
      "Encrypt, round 1 of 10, SubBytes",
    );
  });

  it("reads the operation through a byte suffix", () => {
    expect(headerFor("encrypt", { id: "enc/r1/shift/b13" }, 10)).toBe(
      "Encrypt, round 1 of 10, ShiftRows",
    );
  });

  it("names AddRoundKey in the first decrypt round, which holds the start", () => {
    expect(headerFor("decrypt", { id: "dec/r10/ark0" }, 10)).toBe(
      "Decrypt, round 10 of 10, AddRoundKey",
    );
  });

  it("follows the key size round count, not a fixed 10", () => {
    expect(headerFor("encrypt", { id: "enc/r13/mix" }, 14)).toBe(
      "Encrypt, round 13 of 14, MixColumns",
    );
  });
});

describe("counterFor", () => {
  it("shows the step index and the last index", () => {
    expect(counterFor(2, 40, "enc/r1/sub")).toBe("Step 2 of 40");
  });

  it("adds the byte and its position in byte mode (D-35)", () => {
    expect(counterFor(17, 532, "enc/r1/sub/b0")).toBe(
      "Step 17 of 532, byte 0, 1 of 16",
    );
  });

  it("adds the column and its position for a mix step (D-35)", () => {
    expect(counterFor(52, 532, "enc/r1/mix/c0")).toBe(
      "Step 52 of 532, column 0, 1 of 4",
    );
  });
});

describe("explainStep", () => {
  it("gives the start sentences for encrypt", () => {
    const trace = buildAesEncryptTrace({ key: KEY, block: BLOCK });
    expect(explainStep("encrypt", trace.at(0), 10)).toEqual({
      happens:
        "The 16 input bytes are loaded into the state, one column at a time.",
      purpose:
        "The state at step 0 is the input, so each later value can be checked against it.",
      round: null,
    });
  });

  it("gives the round-level pair on the last round's AddRoundKey, and none elsewhere", () => {
    const trace = buildAesEncryptTrace({ key: KEY, block: BLOCK });
    const last = explainStep(
      "encrypt",
      trace.at(trace.find("enc/r10/ark")),
      10,
    );
    expect(last.round?.happens).toBe(
      "Round 10 has SubBytes, ShiftRows and AddRoundKey. It has no MixColumns.",
    );
    const sub = explainStep("encrypt", trace.at(trace.find("enc/r1/sub")), 10);
    expect(sub.round).toBeNull();
  });

  it("gives the SubBytes sentence for an encrypt operation step", () => {
    const trace = buildAesEncryptTrace({ key: KEY, block: BLOCK });
    const sub = trace.at(trace.find("enc/r1/sub"));
    const sentence = explainStep("encrypt", sub, 10);
    expect(sentence.happens).toBe(
      "Each byte is replaced by its S-box value. The S-box looks up the byte's row and column in a fixed 16 by 16 table.",
    );
    expect(sentence.purpose).not.toBeNull();
  });
});

describe("outputOf", () => {
  it("returns the Appendix B ciphertext for the encrypt trace", () => {
    const trace = buildAesEncryptTrace({ key: KEY, block: BLOCK });
    const output = outputOf(trace);
    expect(output).not.toBeNull();
    expect(hexOf(output ?? [])).toBe(CIPHERTEXT_HEX);
  });

  it("returns the input block for the decrypt trace of that ciphertext", () => {
    const ciphertext = Uint8Array.from(
      CIPHERTEXT_HEX.match(/../g) ?? [],
      (pair) => Number.parseInt(pair, 16),
    );
    const trace = buildAesDecryptTrace({ key: KEY, block: ciphertext });
    expect(hexOf(outputOf(trace) ?? [])).toBe(
      "3243f6a8885a308d313198a2e0370734",
    );
  });
});

describe("namesFor", () => {
  it("maps each operation line and omits the loop and output lines", () => {
    const names = namesFor("encrypt", AES_ENCRYPT_LISTING);
    expect(names["sub-last"]).toBe("SubBytes");
    expect(names["ark0"]).toBe("AddRoundKey");
    expect(names).not.toHaveProperty("loop");
    expect(names).not.toHaveProperty("out");
  });

  it("names the decrypt operations in the inverse order", () => {
    const names = namesFor("decrypt", AES_DECRYPT_LISTING);
    expect(names["inv-mix"]).toBe("InvMixColumns");
    expect(names["ark-last"]).toBe("AddRoundKey");
  });
});

describe("keyboard rows and the decrypt listing", () => {
  it("has the 17 rows of the UI spec Keyboard Map", () => {
    expect(AES_KEY_ROWS).toHaveLength(17);
    expect(AES_KEY_ROWS.some(([key]) => key === "Shift + Right arrow")).toBe(
      true,
    );
  });

  it("covers every line id the decrypt trace uses", () => {
    const ciphertext = Uint8Array.from(
      CIPHERTEXT_HEX.match(/../g) ?? [],
      (pair) => Number.parseInt(pair, 16),
    );
    const lineIds = new Set(AES_DECRYPT_LISTING.map((line) => line.id));
    for (const granularity of ["operation", "byte"] as const) {
      const trace = buildAesDecryptTrace({
        key: KEY,
        block: ciphertext,
        granularity,
      });
      expect(traceViolations(trace, lineIds)).toEqual([]);
    }
  });
});
