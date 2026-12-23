import { describe, expect, it } from "vitest";
import { parseBytes } from "../../../app/engine/format";
import {
  AES_APPENDIX_C_KEYS,
  changeFormat,
  changeKeySize,
  checkKey,
  checkPlaintext,
  differsFromExample,
  keyForSizeChange,
  resetState,
  resolveFieldState,
  stateForExample,
  type AesFieldState,
} from "../../../app/algorithms/aes/ui/aesInputState";
import {
  AES_DEFAULT_EXAMPLE,
  AES_EXAMPLES,
  APPENDIX_C_PLAINTEXT_HEX,
} from "../../../app/algorithms/aes/examples";

// Expected values come from FIPS 197 (2001), Appendix B and Appendix C, through the example list.
// None of them is computed by the code under test.

function fromHex(hex: string): Uint8Array {
  const parsed = parseBytes(hex, "hex");
  if (!parsed.ok) throw new Error(`bad hex ${hex}`);
  return parsed.bytes;
}

function hexOf(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

const B_STATE: AesFieldState = stateForExample(AES_DEFAULT_EXAMPLE, {
  plaintextFormat: "hex",
  keyFormat: "hex",
});

describe("plaintext field", () => {
  it("treats an empty plaintext as valid and 16 zero filler bytes", () => {
    const check = checkPlaintext("", "hex");
    expect(check.ok).toBe(true);
    if (!check.ok) return;
    expect(check.filler).toBe(16);
    expect(check.block).toHaveLength(16);
    expect(hexOf(check.block)).toBe("00".repeat(16));
  });

  it("gives no filler for a full 16-byte block", () => {
    const check = checkPlaintext("00".repeat(16), "hex");
    expect(check.ok && check.filler).toBe(0);
  });

  it("rejects a 17-byte hex plaintext as too long with the count 17", () => {
    const check = checkPlaintext("00".repeat(17), "hex");
    expect(check).toMatchObject({
      ok: false,
      issue: { reason: "too-long", field: "plaintext", count: 17 },
    });
  });

  it("counts UTF-8 bytes, so one accented letter uses two bytes", () => {
    const check = checkPlaintext("é", "text");
    expect(check.ok && check.bytes.length).toBe(2);
    expect(check.ok && check.filler).toBe(14);
  });

  it("rejects 17 ASCII characters in text as too long, never truncated", () => {
    const check = checkPlaintext("abcdefghijklmnopq", "text");
    expect(check).toMatchObject({
      ok: false,
      issue: { reason: "too-long", count: 17 },
    });
  });

  it("reports an odd number of hex digits with the digit count", () => {
    expect(checkPlaintext("abc", "hex")).toMatchObject({
      ok: false,
      issue: { reason: "odd-hex-digits", count: 3, format: "hex" },
    });
  });

  it("names the character and its 0-based position for invalid hex", () => {
    expect(checkPlaintext("0x3f", "hex")).toMatchObject({
      ok: false,
      issue: { reason: "invalid-hex-char", position: 1, char: "x" },
    });
  });
});

describe("key field", () => {
  it("accepts exactly the key length the size needs", () => {
    expect(checkKey("00".repeat(16), "hex", 128).ok).toBe(true);
    expect(checkKey("00".repeat(24), "hex", 192).ok).toBe(true);
    expect(checkKey("00".repeat(32), "hex", 256).ok).toBe(true);
  });

  it("reports a 15-byte key for AES-128 as key-length, with the count and the required bytes", () => {
    expect(checkKey("00".repeat(15), "hex", 128)).toMatchObject({
      ok: false,
      issue: { reason: "key-length", count: 15, required: 16 },
    });
  });

  it("reports a 24-byte key for AES-128 as key-length, never padded or cut", () => {
    expect(checkKey("00".repeat(24), "hex", 128)).toMatchObject({
      ok: false,
      issue: { reason: "key-length", count: 24, required: 16 },
    });
  });

  it("reports an empty key as key-length with count 0", () => {
    expect(checkKey("", "hex", 128)).toMatchObject({
      ok: false,
      issue: { reason: "key-length", count: 0, required: 16 },
    });
  });
});

describe("resolveFieldState", () => {
  it("keeps the last valid key when the typed key is invalid", () => {
    const { state, result } = resolveFieldState(B_STATE, "key", "00", "hex");
    expect(result.ok).toBe(false);
    expect(state.lastValid).toEqual(B_STATE.lastValid);
  });

  it("makes a valid typed key the last valid key", () => {
    const typed = "11".repeat(16);
    const { state, result } = resolveFieldState(B_STATE, "key", typed, "hex");
    expect(result.ok).toBe(true);
    expect(state.lastValid && hexOf(state.lastValid.keyBytes)).toBe(typed);
  });
});

describe("example and key size", () => {
  it("loads the Appendix C key and block when the example key is switched from 128 to 256", () => {
    const { state, announcement } = changeKeySize(B_STATE, 256);
    expect(state.keySize).toBe(256);
    expect(hexOf(fromHex(state.keyText))).toBe(
      "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f",
    );
    expect(fromHex(state.keyText)).toEqual(AES_APPENDIX_C_KEYS[256]);
    expect(fromHex(state.plaintextText)).toEqual(
      fromHex(APPENDIX_C_PLAINTEXT_HEX),
    );
    expect(state.exampleId).toBe("appendix-c3");
    expect(state.lastValid?.keySize).toBe(256);
    expect(announcement).toBe(
      "Loaded the FIPS 197 Appendix C.3 key for AES-256. The block is the Appendix C.3 block.",
    );
  });

  it("keeps a typed key and a typed block when the key size changes", () => {
    const typedKey = "11".repeat(16);
    const typedBlock = "22".repeat(16);
    const state: AesFieldState = {
      ...B_STATE,
      keyText: typedKey,
      plaintextText: typedBlock,
      exampleId: null,
    };
    const { state: next, announcement } = changeKeySize(state, 256);
    expect(next.keyText).toBe(typedKey);
    expect(next.plaintextText).toBe(typedBlock);
    expect(next.keySize).toBe(256);
    expect(announcement).toBeNull();
    // The 16-byte key does not match AES-256, so the last valid pair stays AES-128.
    expect(next.lastValid).toEqual(state.lastValid);
  });

  it("replaces only the key when the example key is loaded but the block was typed", () => {
    const typedBlock = "22".repeat(16);
    const state: AesFieldState = { ...B_STATE, plaintextText: typedBlock };
    const { state: next, announcement } = changeKeySize(state, 192);
    expect(fromHex(next.keyText)).toEqual(AES_APPENDIX_C_KEYS[192]);
    expect(next.plaintextText).toBe(typedBlock);
    expect(announcement).toBe(
      "Loaded the FIPS 197 Appendix C.2 key for AES-192. Your block is unchanged.",
    );
  });

  it("makes a typed key of the new size the last valid pair", () => {
    const typedKey = "33".repeat(24);
    const state: AesFieldState = {
      ...B_STATE,
      exampleId: null,
      keyText: typedKey,
      keySize: 128,
    };
    const { state: next } = changeKeySize(state, 192);
    expect(next.keySize).toBe(192);
    expect(next.keyText).toBe(typedKey);
    expect(next.lastValid).toEqual({
      keySize: 192,
      keyBytes: fromHex(typedKey),
    });
  });

  it("does not replace a key that is the example key but was edited", () => {
    const edited = {
      ...B_STATE,
      keyText: "2b7e151628aed2a6abf7158809cf4f3d",
    };
    const change = keyForSizeChange(
      {
        keyText: edited.keyText,
        keyFormat: edited.keyFormat,
        exampleId: edited.exampleId,
        oldSize: 128,
      },
      192,
    );
    expect(change.replaced).toBe(false);
    expect(change.keyText).toBe(edited.keyText);
  });

  it("returns the state for the reset action: Appendix B with AES-128", () => {
    const typed: AesFieldState = {
      ...B_STATE,
      keySize: 256,
      exampleId: null,
      plaintextText: "00",
    };
    const reset = resetState(typed);
    expect(reset.keySize).toBe(128);
    expect(reset.exampleId).toBe("appendix-b");
    expect(fromHex(reset.plaintextText)).toEqual(
      fromHex(AES_DEFAULT_EXAMPLE.plaintextHex),
    );
  });
});

describe("format changes", () => {
  it("shows the same plaintext bytes in base64 with the published spelling", () => {
    const { state, refusal } = changeFormat(B_STATE, "plaintext", "base64");
    expect(refusal).toBeNull();
    expect(state.plaintextFormat).toBe("base64");
    expect(state.plaintextText).toBe("MkP2qIhaMI0xMZii4DcHNA==");
    expect(checkPlaintext(state.plaintextText, "base64")).toMatchObject({
      ok: true,
    });
  });

  it("shows all 128 binary digits of a 16-byte block, grouped by byte", () => {
    const { state } = changeFormat(B_STATE, "plaintext", "binary");
    const digits = state.plaintextText.replace(/ /g, "");
    expect(digits).toHaveLength(128);
    expect(state.plaintextText.split(" ")).toHaveLength(16);
    const check = checkPlaintext(state.plaintextText, "binary");
    expect(check.ok && hexOf(check.bytes)).toBe(
      B_STATE.plaintextText.replace(/ /g, ""),
    );
  });

  it("refuses a switch to text when the bytes are not UTF-8, and keeps the field as it was", () => {
    const { state, refusal } = changeFormat(B_STATE, "plaintext", "text");
    expect(refusal).toEqual({
      reason: "not-utf8",
      field: "plaintext",
      format: "hex",
    });
    expect(state).toBe(B_STATE);
  });

  it("switches plaintext text to hex with the same bytes", () => {
    const text: AesFieldState = {
      ...B_STATE,
      plaintextFormat: "text",
      plaintextText: "ABC",
    };
    const { state, refusal } = changeFormat(text, "plaintext", "hex");
    expect(refusal).toBeNull();
    expect(state.plaintextText).toBe("41 42 43");
    expect(checkPlaintext(state.plaintextText, "hex")).toMatchObject({
      ok: true,
    });
  });

  it("keeps the typed text when the current text has no valid bytes yet", () => {
    const broken: AesFieldState = { ...B_STATE, plaintextText: "abc" };
    const { state, refusal } = changeFormat(broken, "plaintext", "text");
    expect(refusal).toBeNull();
    expect(state.plaintextText).toBe("abc");
    expect(state.plaintextFormat).toBe("text");
  });
});

describe("example identity", () => {
  it("lists Appendix B, C.1, C.2 and C.3 with the Appendix C keys", () => {
    expect(AES_EXAMPLES.map((e) => e.id)).toEqual([
      "appendix-b",
      "appendix-c1",
      "appendix-c2",
      "appendix-c3",
    ]);
    for (const example of AES_EXAMPLES.filter((e) => e.id !== "appendix-b")) {
      expect(fromHex(example.keyHex)).toEqual(
        AES_APPENDIX_C_KEYS[example.keySize],
      );
    }
  });

  it("stays on the example while only the format changes", () => {
    const toBase64 = changeFormat(B_STATE, "plaintext", "base64").state;
    const switched = changeFormat(toBase64, "key", "binary").state;
    expect(switched.keyFormat).toBe("binary");
    expect(differsFromExample(switched, AES_DEFAULT_EXAMPLE)).toBe(false);
    const edited = { ...B_STATE, plaintextText: "00".repeat(16) };
    expect(differsFromExample(edited, AES_DEFAULT_EXAMPLE)).toBe(true);
  });
});
