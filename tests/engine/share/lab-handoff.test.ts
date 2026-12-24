import { describe, expect, it } from "vitest";
import { CIPHER_PAGES } from "../../../app/share/cipherPages";
import { SHARE_ALGORITHMS } from "../../../app/share/codec";
import { parseLabHandoff } from "../../../app/share/routerState";

describe("parseLabHandoff", () => {
  it("accepts an object with a string text", () => {
    expect(parseLabHandoff({ text: "ATTACK AT DAWN" })).toEqual({
      ok: true,
      text: "ATTACK AT DAWN",
    });
  });

  it("accepts the longest text the hand-off allows, 4000 characters", () => {
    const text = "A".repeat(4000);
    expect(parseLabHandoff({ text })).toEqual({ ok: true, text });
  });

  it("accepts an empty text, because empty is valid input and not missing", () => {
    expect(parseLabHandoff({ text: "" })).toEqual({ ok: true, text: "" });
  });

  it("refuses a text that is a number", () => {
    expect(parseLabHandoff({ text: 42 })).toEqual({ ok: false });
  });

  it("keeps a text of 4001 characters whole", () => {
    // A longer text is kept whole. The lab analyses its first 4,000 characters and says so.
    const long = "A".repeat(4001);
    expect(parseLabHandoff({ text: long })).toEqual({ ok: true, text: long });
  });

  it("refuses null", () => {
    expect(parseLabHandoff(null)).toEqual({ ok: false });
  });

  it("refuses an object with no text property", () => {
    expect(parseLabHandoff({ other: "ATTACK" })).toEqual({ ok: false });
  });

  it("refuses a string, an array and undefined, which are not the hand-off object", () => {
    expect(parseLabHandoff("ATTACK")).toEqual({ ok: false });
    expect(parseLabHandoff(["ATTACK"])).toEqual({ ok: false });
    expect(parseLabHandoff(undefined)).toEqual({ ok: false });
  });
});

describe("CIPHER_PAGES", () => {
  it("maps exactly the six share algorithm values", () => {
    expect(Object.keys(CIPHER_PAGES).sort()).toEqual(
      [...SHARE_ALGORITHMS].sort(),
    );
    expect(Object.keys(CIPHER_PAGES)).toHaveLength(6);
  });

  it("gives each page its catalogue name and its route", () => {
    expect(CIPHER_PAGES.aes).toEqual({
      name: "AES",
      slug: "aes",
      route: "/ciphers/aes",
    });
    expect(CIPHER_PAGES.vig).toEqual({
      name: "Vigenère cipher",
      slug: "vigenere",
      route: "/ciphers/vigenere",
    });
    expect(CIPHER_PAGES.subst).toEqual({
      name: "Simple substitution cipher",
      slug: "substitution",
      route: "/ciphers/substitution",
    });
  });
});
