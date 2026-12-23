import { describe, expect, it } from "vitest";
import {
  applyVigenerePayload,
  buildVigenerePayload,
  VIGENERE_SHARE_TEXT_LIMIT,
  type VigenereShareState,
} from "../../../app/algorithms/vigenere/share";
import { decodeShare, encodeShare } from "../../../app/share/codec";

const STATE: VigenereShareState = {
  mode: "encrypt",
  stepId: "enc/c3",
  text: "ATTACK AT DAWN, RETYPED",
  key: "lemon",
};

function roundTrip(state: VigenereShareState) {
  const built = encodeShare(buildVigenerePayload(state));
  if (!built.ok) throw new Error(`encode refused: ${built.reason}`);
  const decoded = decodeShare(built.fragment);
  if (!decoded.ok) throw new Error(`decode refused: ${decoded.reason}`);
  return applyVigenerePayload(decoded.payload);
}

describe("Vigenere share state", () => {
  it("restores the text, key and step as typed, and the normalised key", () => {
    const result = roundTrip(STATE);
    expect(result).toEqual({ ok: true, state: STATE, key: "LEMON" });
  });

  it("restores a decrypt link and a step with a non-letter pass-through", () => {
    const state: VigenereShareState = {
      mode: "decrypt",
      stepId: "dec/c12",
      text: "LXFOPV, EF RNHR",
      key: "KEY",
    };
    expect(roundTrip(state)).toEqual({ ok: true, state, key: "KEY" });
  });

  it("refuses a payload for AES as the wrong cipher", () => {
    const built = encodeShare({
      v: 1,
      a: "aes",
      m: "e",
      s: "enc/start",
      i: "00",
      k: "00",
      f: "hex",
      n: 128,
    });
    if (!built.ok) throw new Error("the AES payload should encode");
    const decoded = decodeShare(built.fragment);
    if (!decoded.ok) throw new Error("the AES payload should decode");
    expect(applyVigenerePayload(decoded.payload)).toEqual({
      ok: false,
      reason: "wrong-cipher",
    });
  });

  it("refuses a key that does not check, and never replaces it", () => {
    const built = encodeShare({
      v: 1,
      a: "vig",
      m: "e",
      s: "enc/start",
      i: "ATTACK",
      k: "LEM0N",
      f: "text",
    });
    if (!built.ok) throw new Error("the payload should encode");
    const decoded = decodeShare(built.fragment);
    if (!decoded.ok) throw new Error("the payload should decode");
    expect(applyVigenerePayload(decoded.payload)).toEqual({
      ok: false,
      reason: "cannot-read",
    });
  });

  it("is never encoded when the text is longer than the schema allows", () => {
    const built = encodeShare(
      buildVigenerePayload({
        ...STATE,
        text: "A".repeat(VIGENERE_SHARE_TEXT_LIMIT + 1),
      }),
    );
    expect(built).toEqual({ ok: false, reason: "invalid-payload" });
  });
});
