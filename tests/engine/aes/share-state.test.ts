import { describe, expect, it } from "vitest";
import { deflateSync } from "fflate";
import {
  applyAesPayload,
  buildAesPayload,
  granularityOf,
  type AesShareState,
} from "../../../app/algorithms/aes/share";
import { AES_DEFAULT_EXAMPLE } from "../../../app/algorithms/aes/examples";
import { encodeShare, decodeShare } from "../../../app/share/codec";
import { base64urlEncode } from "../../../app/share/base64url";

// The Appendix B state: encrypt, the default block and key, AES-128, a step on round 1.
const APPENDIX_B: AesShareState = {
  mode: "encrypt",
  stepId: "enc/r1/sub",
  inputText: AES_DEFAULT_EXAMPLE.plaintextHex,
  inputFormat: "hex",
  keySize: 128,
  keyHex: AES_DEFAULT_EXAMPLE.keyHex,
  sectionId: null,
};

function roundTrip(state: AesShareState) {
  const built = encodeShare(buildAesPayload(state));
  if (!built.ok) throw new Error(`encode refused: ${built.reason}`);
  const decoded = decodeShare(built.fragment);
  if (!decoded.ok) throw new Error(`decode refused: ${decoded.reason}`);
  return applyAesPayload(decoded.payload);
}

// A payload with no valid JSON path, built by hand, for the refusal cases.
function fragmentOf(json: string): string {
  const bytes = new TextEncoder().encode(json);
  return `v1.${base64urlEncode(deflateSync(bytes))}`;
}

describe("AES share state", () => {
  it("round trips the Appendix B state through the link format unchanged", () => {
    const result = roundTrip(APPENDIX_B);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toEqual(APPENDIX_B);
    expect(Array.from(result.block)).toEqual(
      Array.from(
        Uint8Array.from(
          AES_DEFAULT_EXAMPLE.plaintextHex.match(/../g) ?? [],
          (pair) => Number.parseInt(pair, 16),
        ),
      ),
    );
    expect(result.keyBytes.length).toBe(16);
  });

  it("round trips every key size, both modes, byte steps and a section", () => {
    const cases: AesShareState[] = [
      { ...APPENDIX_B, keySize: 192, keyHex: "00".repeat(24) },
      { ...APPENDIX_B, keySize: 256, keyHex: "ff".repeat(32) },
      { ...APPENDIX_B, mode: "decrypt", stepId: "dec/r10/ark/b3" },
      { ...APPENDIX_B, stepId: "enc/r2/mix/c1", inputFormat: "text" },
      { ...APPENDIX_B, sectionId: "how-it-works" },
    ];
    for (const state of cases) {
      const result = roundTrip({
        ...state,
        // Text input must be exactly 16 bytes for these cases, so the text one uses ASCII.
        inputText:
          state.inputFormat === "text" ? "abcdefghijklmnop" : state.inputText,
      });
      expect(result.ok, JSON.stringify(state)).toBe(true);
      if (result.ok) {
        expect(result.state.keySize).toBe(state.keySize);
        expect(result.state.mode).toBe(state.mode);
        expect(result.state.stepId).toBe(state.stepId);
        expect(result.state.sectionId).toBe(state.sectionId);
      }
    }
  });

  it("refuses a payload for another algorithm as the wrong cipher", () => {
    const built = encodeShare({
      v: 1,
      a: "vig",
      m: "e",
      s: "enc/start",
      i: "ATTACK",
      k: "LEMON",
      f: "text",
    });
    if (!built.ok) throw new Error("the Vigenere payload should encode");
    const decoded = decodeShare(built.fragment);
    if (!decoded.ok) throw new Error("the Vigenere payload should decode");
    expect(applyAesPayload(decoded.payload)).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
  });

  it("refuses a 15 byte key and never pads it", () => {
    const shortKey = AES_DEFAULT_EXAMPLE.keyHex.slice(0, 30);
    const result = roundTrip({ ...APPENDIX_B, keyHex: shortKey });
    expect(result).toEqual({ ok: false, reason: "cannot-read" });
  });

  it("refuses a key whose length does not match the key size", () => {
    const result = roundTrip({
      ...APPENDIX_B,
      keySize: 192,
      keyHex: AES_DEFAULT_EXAMPLE.keyHex,
    });
    expect(result).toEqual({ ok: false, reason: "cannot-read" });
  });

  it("refuses a payload without a key size", () => {
    const fragment = fragmentOf(
      JSON.stringify({
        v: 1,
        a: "aes",
        m: "e",
        s: "enc/start",
        i: AES_DEFAULT_EXAMPLE.plaintextHex,
        k: AES_DEFAULT_EXAMPLE.keyHex,
        f: "hex",
      }),
    );
    const decoded = decodeShare(fragment);
    if (!decoded.ok) throw new Error("the payload should decode");
    expect(applyAesPayload(decoded.payload)).toEqual({
      ok: false,
      reason: "cannot-read",
    });
  });

  it("refuses a plaintext that is not one block in Decrypt", () => {
    const result = roundTrip({
      ...APPENDIX_B,
      mode: "decrypt",
      inputText: "00112233",
    });
    expect(result).toEqual({ ok: false, reason: "cannot-read" });
  });

  it("is too long to encode when the input makes the link exceed the cap", () => {
    let state = 7;
    let text = "";
    for (let i = 0; i < 1900; i++) {
      state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
      text += String.fromCharCode(33 + ((state >>> 16) % 90));
    }
    const built = encodeShare(
      buildAesPayload({ ...APPENDIX_B, inputFormat: "text", inputText: text }),
    );
    expect(built.ok).toBe(false);
    if (!built.ok) expect(built.reason).toBe("too-long");
  });

  it("names the granularity from the step id suffix", () => {
    expect(granularityOf("enc/r1/sub/b5")).toBe("byte");
    expect(granularityOf("dec/r2/mix/c3")).toBe("byte");
    expect(granularityOf("enc/r1/sub")).toBe("operation");
    expect(granularityOf("enc/start")).toBe("operation");
  });
});
