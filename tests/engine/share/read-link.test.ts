import { describe, expect, it } from "vitest";
import { deflateSync } from "fflate";
import { base64urlEncode } from "../../../app/share/base64url";
import {
  MAX_LINK_FRAGMENT_CHARS,
  SHARE_PREFIX,
} from "../../../app/share/codec";
import { readLink, sectionInHash } from "../../../app/share/readLink";
import { resolveStep } from "../../../app/share/resolveStep";
import {
  readFragmentParams,
  readShareParam,
} from "../../../app/share/useFragmentState";
import { buildAesEncryptTrace } from "../../../app/algorithms/aes/trace";
import { AES_DEFAULT_EXAMPLE } from "../../../app/algorithms/aes/examples";

function fragmentOf(json: string): string {
  return `${SHARE_PREFIX}${base64urlEncode(deflateSync(new TextEncoder().encode(json)))}`;
}

const VALID_JSON = JSON.stringify({
  v: 1,
  a: "aes",
  m: "e",
  s: "enc/start",
  i: AES_DEFAULT_EXAMPLE.plaintextHex,
  k: AES_DEFAULT_EXAMPLE.keyHex,
  f: "hex",
  n: 128,
});

describe("readShareParam", () => {
  it("returns no value when there is no s1", () => {
    expect(readShareParam("#how-it-works")).toEqual({
      value: null,
      invalid: false,
    });
    expect(readShareParam("")).toEqual({ value: null, invalid: false });
  });

  it("returns the one s1 value beside a section id", () => {
    expect(readShareParam("#how-it-works&s1=v1.abc")).toEqual({
      value: "v1.abc",
      invalid: false,
    });
  });

  it("marks a repeated s1 as invalid instead of choosing one", () => {
    expect(readShareParam("#s1=v1.aaa&s1=v1.bbb")).toEqual({
      value: null,
      invalid: true,
    });
  });

  it("marks an s1 with a broken percent sequence as invalid", () => {
    expect(readShareParam("#s1=v1.%E0%A4%A")).toEqual({
      value: null,
      invalid: true,
    });
  });

  it("reads a bare s1 as the empty value, which cannot be read", () => {
    expect(readShareParam("#s1")).toEqual({ value: "", invalid: false });
    expect(readLink(readShareParam("#s1"))).toEqual({
      kind: "bad",
      reason: "cannot-read",
    });
  });
});

describe("readLink", () => {
  it("returns the payload for a valid link", () => {
    const fragment = fragmentOf(VALID_JSON);
    const read = readLink({ value: fragment, invalid: false });
    expect(read.kind).toBe("payload");
    if (read.kind === "payload") {
      expect(read.payload.a).toBe("aes");
      expect(read.fragment).toBe(fragment);
    }
  });

  it("maps a version 2 prefix to the unknown-version banner", () => {
    expect(readLink({ value: "v2.abcd", invalid: false })).toEqual({
      kind: "bad",
      reason: "unknown-version",
    });
  });

  it("maps every other decode failure to the cannot-be-read banner", () => {
    const cases = [
      "x1.abcd",
      "v1.%%%",
      "v1.!!!!",
      "v1.A",
      "v1.",
      "v1.AAAA",
      "v1.QUFBQQ",
      fragmentOf("{not json"),
      fragmentOf(JSON.stringify({ v: 1, a: "aes", extra: true })),
    ];
    for (const value of cases) {
      expect(readLink({ value, invalid: false }), value).toEqual({
        kind: "bad",
        reason: "cannot-read",
      });
    }
  });

  it("refuses a fragment over the link cap before it inflates anything", () => {
    const big = `${SHARE_PREFIX}${"A".repeat(MAX_LINK_FRAGMENT_CHARS)}`;
    expect(readLink({ value: big, invalid: false })).toEqual({
      kind: "bad",
      reason: "cannot-read",
    });
  });

  it("refuses a deflate bomb that inflates past the cap", () => {
    const bomb = `${SHARE_PREFIX}${base64urlEncode(
      deflateSync(new Uint8Array(1024 * 1024)),
    )}`;
    // Small enough to pass the length cap, so the inflate cap is what refuses it.
    expect(bomb.length).toBeLessThanOrEqual(MAX_LINK_FRAGMENT_CHARS);
    expect(readLink({ value: bomb, invalid: false })).toEqual({
      kind: "bad",
      reason: "cannot-read",
    });
  });

  it("refuses an object with a __proto__ field instead of setting it", () => {
    const fragment = fragmentOf(
      '{"v":1,"a":"aes","m":"e","s":"enc/start","i":"00","k":"00","f":"hex","__proto__":{"polluted":true}}',
    );
    const read = readLink({ value: fragment, invalid: false });
    expect(read).toEqual({ kind: "bad", reason: "cannot-read" });
    expect(Object.prototype).not.toHaveProperty("polluted");
  });
});

describe("sectionInHash", () => {
  const SECTIONS = ["overview", "how-it-works"];

  it("returns a plain section id, and ignores the share parameter", () => {
    expect(sectionInHash("#how-it-works", SECTIONS)).toBe("how-it-works");
    expect(sectionInHash("#how-it-works&s1=v1.x", SECTIONS)).toBe(
      "how-it-works",
    );
  });

  it("returns null for an id the page does not have, or a parameter with a value", () => {
    expect(sectionInHash("#nowhere", SECTIONS)).toBeNull();
    expect(sectionInHash("#overview=1", SECTIONS)).toBeNull();
    expect(sectionInHash("", SECTIONS)).toBeNull();
  });

  it("keeps the other parameters when the share parameter is read", () => {
    const params = readFragmentParams("#how-it-works&s1=v1.x");
    expect([...params.keys()]).toEqual(["how-it-works", "s1"]);
  });
});

describe("resolveStep", () => {
  const trace = buildAesEncryptTrace({
    key: Uint8Array.from(AES_DEFAULT_EXAMPLE.keyHex.match(/../g) ?? [], (p) =>
      Number.parseInt(p, 16),
    ),
    block: Uint8Array.from(
      AES_DEFAULT_EXAMPLE.plaintextHex.match(/../g) ?? [],
      (p) => Number.parseInt(p, 16),
    ),
    granularity: "byte",
  });

  it("finds an exact step at its index", () => {
    const id = trace.at(7).id;
    expect(resolveStep(trace, id)).toEqual({ index: 7, id, exact: true });
  });

  it("opens at the first byte of the operation for a step that does not exist", () => {
    const sub = trace.find("enc/r1/sub/b0");
    expect(sub).toBeGreaterThan(0);
    const lookup = resolveStep(trace, "enc/r1/sub/b99");
    expect(lookup).toEqual({
      index: sub,
      id: "enc/r1/sub/b0",
      exact: false,
    });
  });

  it("opens at step 0 when neither the step nor its operation exists", () => {
    expect(resolveStep(trace, "enc/r42/sub/b1")).toEqual({
      index: 0,
      id: "enc/start",
      exact: false,
    });
    expect(resolveStep(trace, "dec/r1/sub/b1")).toEqual({
      index: 0,
      id: "enc/start",
      exact: false,
    });
  });
});
