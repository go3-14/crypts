import fc from "fast-check";
import { deflateSync, inflateSync, strToU8 } from "fflate";
import { describe, expect, it } from "vitest";
import { base64urlDecode, base64urlEncode } from "../../../app/share/base64url";
import {
  MAX_INFLATED_BYTES,
  MAX_LINK_FRAGMENT_CHARS,
  SHARE_PREFIX,
  decodeShare,
  encodeShare,
  type SharePayloadV1,
} from "../../../app/share/codec";

// Builds a version 1 fragment from raw bytes that will be deflated. Used to make
// well-formed links that carry a bad payload.
function linkOf(raw: Uint8Array): string {
  return SHARE_PREFIX + base64urlEncode(deflateSync(raw));
}

function linkOfText(text: string): string {
  return linkOf(strToU8(text));
}

const FULL: SharePayloadV1 = {
  v: 1,
  a: "aes",
  m: "d",
  s: "aes/r3/mix/c1",
  i: "3925841d02dc09fbdc118597196a0b32",
  k: "000102030405060708090a0b0c0d0e0f",
  f: "hex",
  n: 128,
  sec: "how-it-works",
};

const MINIMAL: SharePayloadV1 = {
  v: 1,
  a: "vig",
  m: "e",
  s: "vig/start",
  i: "ATTACKATDAWN",
  k: "LEMON",
  f: "text",
};

describe("base64url helpers", () => {
  it("uses the URL-safe alphabet and drops padding", () => {
    expect(base64urlEncode(new Uint8Array([0xfb, 0xff, 0xbf]))).toBe("-_-_");
    expect(base64urlEncode(new Uint8Array([0x66]))).toBe("Zg");
    expect(base64urlEncode(new Uint8Array([0x66, 0x6f]))).toBe("Zm8");
    expect(base64urlEncode(new Uint8Array([0x66, 0x6f, 0x6f]))).toBe("Zm9v");
    expect(base64urlEncode(new Uint8Array([]))).toBe("");
  });

  it("round trips any byte array", () => {
    fc.assert(
      fc.property(fc.uint8Array(), (bytes) => {
        const decoded = base64urlDecode(base64urlEncode(bytes));
        return (
          decoded !== null &&
          decoded.length === bytes.length &&
          decoded.every((b, i) => b === bytes[i])
        );
      }),
    );
  });

  it("returns null for standard base64 symbols, padding, spaces and a length of 1 modulo 4", () => {
    expect(base64urlDecode("+")).toBeNull();
    expect(base64urlDecode("ab/c")).toBeNull();
    expect(base64urlDecode("Zg==")).toBeNull();
    expect(base64urlDecode("ab cd")).toBeNull();
    expect(base64urlDecode("A")).toBeNull();
  });
});

describe("share link round trip", () => {
  it("round trips a payload with every optional field present", () => {
    const encoded = encodeShare(FULL);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(encoded.fragment.startsWith(SHARE_PREFIX)).toBe(true);
    expect(decodeShare(encoded.fragment)).toEqual({ ok: true, payload: FULL });
  });

  it("round trips a payload with only the required fields", () => {
    const encoded = encodeShare(MINIMAL);
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(decodeShare(encoded.fragment)).toEqual({
      ok: true,
      payload: MINIMAL,
    });
  });

  it("refuses a payload that fails the schema", () => {
    expect(encodeShare({ ...MINIMAL, extra: "x" } as never)).toEqual({
      ok: false,
      reason: "invalid-payload",
    });
  });
});

describe("share link decode rejections", () => {
  it("rejects a fragment over 2000 characters with too-long", () => {
    const fragment =
      SHARE_PREFIX +
      "A".repeat(MAX_LINK_FRAGMENT_CHARS + 1 - SHARE_PREFIX.length);
    expect(fragment.length).toBe(2001);
    expect(decodeShare(fragment)).toEqual({ ok: false, reason: "too-long" });
  });

  it("returns unknown-version for a prefix v2.", () => {
    const body = linkOfText(JSON.stringify(MINIMAL)).slice(SHARE_PREFIX.length);
    expect(decodeShare("v2." + body)).toEqual({
      ok: false,
      reason: "unknown-version",
    });
  });

  it("returns bad-prefix for a prefix that is not v followed by digits and a dot", () => {
    const body = linkOfText(JSON.stringify(MINIMAL)).slice(SHARE_PREFIX.length);
    expect(decodeShare("x1." + body)).toEqual({
      ok: false,
      reason: "bad-prefix",
    });
    expect(decodeShare("v1x" + body)).toEqual({
      ok: false,
      reason: "bad-prefix",
    });
  });

  it("rejects a plus sign in the body with bad-charset", () => {
    const body = linkOfText(JSON.stringify(MINIMAL)).slice(SHARE_PREFIX.length);
    expect(decodeShare(SHARE_PREFIX + "+" + body)).toEqual({
      ok: false,
      reason: "bad-charset",
    });
  });

  it("rejects a bomb that inflates past the cap with too-large", () => {
    const bomb = linkOf(new Uint8Array(20000));
    expect(bomb.length).toBeLessThanOrEqual(MAX_LINK_FRAGMENT_CHARS);
    expect(decodeShare(bomb)).toEqual({ ok: false, reason: "too-large" });
  });

  it("inflates a large bomb only to one byte over the cap, with no error, and reports too-large", () => {
    // The decoder relies on this: fflate stops at the fixed buffer and does not throw. The result is
    // one byte over the cap, so the length check can see it.
    const deflated = deflateSync(new Uint8Array(1_000_000));
    const bounded = inflateSync(deflated, {
      out: new Uint8Array(MAX_INFLATED_BYTES + 1),
    });
    expect(bounded.length).toBe(MAX_INFLATED_BYTES + 1);
    const link = SHARE_PREFIX + base64urlEncode(deflated);
    expect(link.length).toBeLessThanOrEqual(MAX_LINK_FRAGMENT_CHARS);
    expect(decodeShare(link)).toEqual({ ok: false, reason: "too-large" });
  });

  it("rejects a truncated deflate body with bad-deflate", () => {
    const deflated = deflateSync(strToU8(JSON.stringify(FULL)));
    const truncated =
      SHARE_PREFIX + base64urlEncode(deflated.slice(0, deflated.length - 4));
    expect(decodeShare(truncated)).toEqual({
      ok: false,
      reason: "bad-deflate",
    });
  });

  it("rejects deflated bytes that are not UTF-8 with bad-utf8", () => {
    expect(
      decodeShare(linkOf(new Uint8Array([0x7b, 0xff, 0xfe, 0x7d]))),
    ).toEqual({
      ok: false,
      reason: "bad-utf8",
    });
  });

  it("rejects deflated text that is not JSON with bad-json", () => {
    expect(decodeShare(linkOfText("{"))).toEqual({
      ok: false,
      reason: "bad-json",
    });
  });

  it("rejects a JSON object with an extra key with bad-schema", () => {
    expect(
      decodeShare(linkOfText(JSON.stringify({ ...MINIMAL, extra: "x" }))),
    ).toEqual({
      ok: false,
      reason: "bad-schema",
    });
  });

  it("rejects a __proto__ key with bad-schema and leaves Object.prototype unchanged", () => {
    const before = Object.getOwnPropertyNames(Object.prototype).sort();
    const text =
      '{"v":1,"a":"aes","m":"e","s":"aes/start","i":"x","k":"x","f":"text","__proto__":{"polluted":"yes"}}';
    expect(decodeShare(linkOfText(text))).toEqual({
      ok: false,
      reason: "bad-schema",
    });
    expect(Object.getOwnPropertyNames(Object.prototype).sort()).toEqual(before);
    expect(Object.getPrototypeOf({})).toBe(Object.prototype);
    expect(
      Object.prototype.hasOwnProperty.call(Object.prototype, "polluted"),
    ).toBe(false);
  });

  it("never echoes the payload in a failure", () => {
    const secret = "SECRET-PLAINTEXT-0123456789";
    const bad = linkOfText(
      JSON.stringify({ ...MINIMAL, i: secret, extra: "x" }),
    );
    const result = decodeShare(bad);
    expect(result).toEqual({ ok: false, reason: "bad-schema" });
    expect(JSON.stringify(result)).not.toContain(secret);
  });
});

describe("share link encode length", () => {
  it("reports too-long with the length when the input cannot fit", () => {
    // Pseudo-random CJK characters do not compress, so the link exceeds the cap.
    let state = 12345;
    let input = "";
    for (let n = 0; n < 2000; n++) {
      state = (Math.imul(state, 1103515245) + 12345) >>> 0;
      input += String.fromCharCode(0x4e00 + (state % 20902));
    }
    const payload: SharePayloadV1 = {
      v: 1,
      a: "vig",
      m: "e",
      s: "vig/start",
      i: input,
      k: "KEY",
      f: "text",
    };
    const expectedFragment =
      SHARE_PREFIX +
      base64urlEncode(deflateSync(strToU8(JSON.stringify(payload))));
    expect(expectedFragment.length).toBeGreaterThan(MAX_LINK_FRAGMENT_CHARS);

    expect(encodeShare(payload)).toEqual({
      ok: false,
      reason: "too-long",
      length: expectedFragment.length,
    });
  });
});
