import { describe, expect, it } from "vitest";
import {
  readFragmentParams,
  writeFragmentParams,
} from "../../../app/share/useFragmentState";

describe("readFragmentParams", () => {
  it("reads the parameters of a fragment with a leading #", () => {
    const params = readFragmentParams("#sec=how-it-works&s1=v1.abc");
    expect([...params]).toEqual([
      ["sec", "how-it-works"],
      ["s1", "v1.abc"],
    ]);
  });

  it("gives an empty map for an empty fragment or a lone #", () => {
    expect(readFragmentParams("").size).toBe(0);
    expect(readFragmentParams("#").size).toBe(0);
  });

  it("gives the empty string for a key with no value, which is a plain section id", () => {
    const params = readFragmentParams("#how-it-works");
    expect(params.get("how-it-works")).toBe("");
  });

  it("drops a part with a malformed percent sequence and keeps the other parts", () => {
    const params = readFragmentParams("#bad=%E0%A4%A&s1=v1.ok&sec=how");
    expect(params.has("bad")).toBe(false);
    expect(params.get("s1")).toBe("v1.ok");
    expect(params.get("sec")).toBe("how");
  });

  it("decodes percent escapes in keys and values, and leaves + alone", () => {
    const params = readFragmentParams("#a%20b=c%2Bd+e");
    expect(params.get("a b")).toBe("c+d+e");
  });
});

describe("writeFragmentParams", () => {
  it("round trips a fragment with the sec and s1 keys unchanged", () => {
    const fragment = "sec=how-it-works&s1=v1.Ab-_9";
    expect(writeFragmentParams(readFragmentParams(`#${fragment}`))).toBe(
      fragment,
    );
  });

  it("writes a bare key for an empty value, so a section id stays a section link", () => {
    const params = new Map([
      ["how-it-works", ""],
      ["s1", "v1.abc"],
    ]);
    expect(writeFragmentParams(params)).toBe("how-it-works&s1=v1.abc");
  });

  it("encodes keys and values so they read back to the same text", () => {
    const params = new Map([["a b", "c&d=e+f"]]);
    const written = writeFragmentParams(params);
    expect(written).not.toContain(" ");
    expect(readFragmentParams(`#${written}`).get("a b")).toBe("c&d=e+f");
  });

  it("writes an empty map as the empty string", () => {
    expect(writeFragmentParams(new Map())).toBe("");
  });
});
