import { deflateSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { base64urlEncode } from "../../../app/share/base64url";
import {
  SHARE_PREFIX,
  decodeShare,
  encodeShare,
} from "../../../app/share/codec";

// A 300 letter passage. The caesar link carries it in the input field.
const PASSAGE = "ATTACK AT DAWN ".repeat(20);

// Builds a version 1 fragment from raw bytes, so a test can send a payload the
// encoder would refuse. The bytes are ASCII only, so strToU8 is exact here.
function linkOfJson(json: string): string {
  return SHARE_PREFIX + base64urlEncode(deflateSync(strToU8(json)));
}

// The step id "shift" is the caesar page step used in the working example (plan 03-05).
const CAESAR_PAYLOAD = {
  v: 1 as const,
  a: "caesar" as const,
  m: "e" as const,
  s: "shift",
  i: PASSAGE,
  k: "3",
  f: "text" as const,
  sec: "how-it-works",
};

describe("monoalphabetic share payloads", () => {
  it("round trips a caesar payload with the shift step and the text format", () => {
    const built = encodeShare(CAESAR_PAYLOAD);
    expect(built.ok).toBe(true);
    if (!built.ok) return;

    const decoded = decodeShare(built.fragment);
    expect(decoded).toEqual({ ok: true, payload: CAESAR_PAYLOAD });
  });
});
