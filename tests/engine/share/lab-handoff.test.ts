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
  it("maps exactly the thirteen share algorithm values", () => {
    expect(Object.keys(CIPHER_PAGES).sort()).toEqual(
      [...SHARE_ALGORITHMS].sort(),
    );
    expect(Object.keys(CIPHER_PAGES)).toHaveLength(13);
  });

  it("has an entry for every share algorithm value, and no other key", () => {
    for (const algorithm of SHARE_ALGORITHMS) {
      expect(CIPHER_PAGES[algorithm]).toBeDefined();
    }
    for (const key of Object.keys(CIPHER_PAGES)) {
      expect((SHARE_ALGORITHMS as readonly string[]).includes(key)).toBe(true);
    }
  });

  it("gives each Phase 4 page its catalogue name and a route under /ciphers/", () => {
    expect(CIPHER_PAGES.autokey).toEqual({
      name: "Autokey cipher",
      slug: "autokey",
      route: "/ciphers/autokey",
    });
    expect(CIPHER_PAGES.enigma.name).toBe("Enigma machine");
    expect(CIPHER_PAGES.playfair.name).toBe("Playfair cipher");
    expect(CIPHER_PAGES.hill.name).toBe("Hill cipher");
    expect(CIPHER_PAGES.rail).toEqual({
      name: "Rail fence cipher",
      slug: "rail-fence",
      route: "/ciphers/rail-fence",
    });
    expect(CIPHER_PAGES.columnar).toEqual({
      name: "Columnar transposition",
      slug: "columnar-transposition",
      route: "/ciphers/columnar-transposition",
    });
    for (const algorithm of SHARE_ALGORITHMS) {
      expect(CIPHER_PAGES[algorithm].route.startsWith("/ciphers/")).toBe(true);
    }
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
