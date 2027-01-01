import { deflateSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { base64urlEncode } from "../../../app/share/base64url";
import {
  MAX_LINK_FRAGMENT_CHARS,
  SHARE_ALGORITHMS,
  SHARE_PREFIX,
  decodeShare,
  encodeShare,
} from "../../../app/share/codec";

// The Phase 4 picklist values, in the order the codec lists them after the Phase 3 values.
const PHASE_4_VALUES = [
  "autokey",
  "enigma",
  "playfair",
  "hill",
  "rail",
  "columnar",
] as const;

// A Phase 3 link, fixed as text. Its bytes were produced by the encoder before Phase 4, so a
// change to the codec that breaks old links fails here. The payload is the caesar page's
// passage in the input field, with the shift step, the key 3 and the how-it-works section.
const PHASE_3_PAYLOAD = {
  v: 1 as const,
  a: "caesar" as const,
  m: "e" as const,
  s: "shift",
  i: "ATTACK AT DAWN ".repeat(20),
  k: "3",
  f: "text" as const,
  sec: "how-it-works",
};
const PHASE_3_FRAGMENT =
  "v1.q1YqU7Iy1FFKVLJSSk5MLU4sUtJRygVyUoF0MZAuzshMKwGyM4Fsx5AQR2dvBccQBRfHcD8gPcrFyQUGWTYwyIyBdBqQLkmtAIVicWoykJORX66bWaJbnl-UXaxUCwA";

// Builds a version 1 fragment from raw JSON, so a test can send a payload the encoder would refuse.
function linkOfJson(json: string): string {
  return SHARE_PREFIX + base64urlEncode(deflateSync(strToU8(json)));
}

// A letter string that does not compress, so the encoded link is long. A fixed seed keeps the
// test the same on every run.
function noisy(length: number, seed: number): string {
  let state = seed;
  let out = "";
  for (let i = 0; i < length; i++) {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    out += String.fromCharCode(65 + ((state >>> 16) % 26));
  }
  return out;
}

function roundTrip(payload: Parameters<typeof encodeShare>[0]) {
  const built = encodeShare(payload);
  expect(built.ok).toBe(true);
  if (!built.ok) throw new Error(`encode refused: ${built.reason}`);
  return { fragment: built.fragment, decoded: decodeShare(built.fragment) };
}

describe("Phase 4 share values", () => {
  it("adds the six Phase 4 values after the Phase 3 values, in order", () => {
    expect([...SHARE_ALGORITHMS.slice(6, 12)]).toEqual([...PHASE_4_VALUES]);
    expect(SHARE_ALGORITHMS.slice(0, 6)).toEqual([
      "aes",
      "vig",
      "caesar",
      "atbash",
      "affine",
      "subst",
    ]);
  });

  it("round-trips each of the six values with a short sample payload", () => {
    for (const algorithm of PHASE_4_VALUES) {
      const payload = {
        v: 1 as const,
        a: algorithm,
        m: "e" as const,
        s: "step",
        i: "ATTACKATDAWN",
        k: "QUEENLY",
        f: "text" as const,
      };
      const { decoded } = roundTrip(payload);
      expect(decoded).toEqual({ ok: true, payload });
    }
  });

  it("round-trips an Enigma payload whose k field carries rotors, window, rings and plugboard", () => {
    const payload = {
      v: 1 as const,
      a: "enigma" as const,
      m: "d" as const,
      s: "stage",
      i: "HELLOWORLD",
      k: "I II III / ADU / AAA / AB CD",
      f: "text" as const,
    };
    const { decoded } = roundTrip(payload);
    expect(decoded).toEqual({ ok: true, payload });
    if (!decoded.ok) throw new Error("enigma payload must decode");
    expect(decoded.payload.k).toBe("I II III / ADU / AAA / AB CD");
  });

  it("refuses a link with an unknown algorithm value", () => {
    const json = JSON.stringify({
      v: 1,
      a: "not-a-cipher",
      m: "e",
      s: "step",
      i: "ATTACK",
      k: "QUEENLY",
      f: "text",
    });
    expect(decodeShare(linkOfJson(json))).toEqual({
      ok: false,
      reason: "bad-schema",
    });
  });

  it("refuses an encoded link longer than MAX_LINK_FRAGMENT_CHARS", () => {
    // Two long, incompressible fields make the encoded link far longer than 2000 characters.
    const payload = {
      v: 1 as const,
      a: "autokey" as const,
      m: "e" as const,
      s: "step",
      i: noisy(2000, 7),
      k: noisy(2000, 99),
      f: "text" as const,
    };
    const built = encodeShare(payload);
    expect(built).toMatchObject({ ok: false, reason: "too-long" });
  });

  it("refuses a fragment longer than MAX_LINK_FRAGMENT_CHARS when decoding", () => {
    const long = SHARE_PREFIX + "A".repeat(MAX_LINK_FRAGMENT_CHARS);
    expect(decodeShare(long)).toEqual({ ok: false, reason: "too-long" });
  });

  it("encodes every link with the v1 prefix, pure base64url text and no query string", () => {
    for (const algorithm of PHASE_4_VALUES) {
      const built = encodeShare({
        v: 1,
        a: algorithm,
        m: "e",
        s: "step",
        i: "ATTACKATDAWN",
        k: "QUEENLY",
        f: "text",
      });
      expect(built.ok).toBe(true);
      if (!built.ok) throw new Error("encode refused");
      expect(built.fragment.startsWith("v1.")).toBe(true);
      expect(built.fragment).toMatch(/^v1\.[A-Za-z0-9_-]*$/);
      expect(built.fragment).not.toContain("?");
    }
  });

  it("keeps the key and the text inside the k and i fields, never in the step or section", () => {
    const payload = {
      v: 1 as const,
      a: "hill" as const,
      m: "e" as const,
      s: "step",
      i: "ATTACKATDAWN",
      k: "QUEENLY",
      f: "text" as const,
    };
    const { decoded } = roundTrip(payload);
    if (!decoded.ok) throw new Error("hill payload must decode");
    expect(decoded.payload.s).toBe("step");
    expect(decoded.payload.s).not.toContain("QUEENLY");
    expect(decoded.payload.s).not.toContain("ATTACK");
  });

  it("still decodes a Phase 3 link, and the encoder still produces the same bytes for it", () => {
    expect(encodeShare(PHASE_3_PAYLOAD)).toEqual({
      ok: true,
      fragment: PHASE_3_FRAGMENT,
    });
    expect(decodeShare(PHASE_3_FRAGMENT)).toEqual({
      ok: true,
      payload: PHASE_3_PAYLOAD,
    });
  });
});
