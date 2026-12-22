import { describe, expect, it } from "vitest";
import {
  checkKey,
  decrypt,
  encrypt,
  lettersOf,
} from "../../app/engine/vigenere";

describe("encrypt and decrypt, published and hand-checked vectors", () => {
  it("encrypts the worked example to the published ciphertext", () => {
    expect(encrypt("ATTACKATDAWN", "LEMON")).toBe("LXFOPVEFRNHR");
  });

  it("decrypts the published ciphertext back to the plaintext", () => {
    expect(decrypt("LXFOPVEFRNHR", "LEMON")).toBe("ATTACKATDAWN");
  });

  it("passes spaces and punctuation through without advancing the key", () => {
    expect(encrypt("ATTACK, AT DAWN", "LEMON")).toBe("LXFOPV, EF RNHR");
  });

  it("folds lower case ASCII letters to capitals", () => {
    expect(encrypt("attack", "lemon")).toBe("LXFOPV");
  });

  it("copies accented letters unchanged and does not advance the key for them", () => {
    expect(encrypt("cafés ok", "AB")).toBe("CBFéT OL");
  });

  it("accepts a key longer than the text", () => {
    expect(encrypt("AB", "LONGKEY")).toBe("LP");
  });

  it("returns text with no letters unchanged", () => {
    expect(encrypt("123 !?", "KEY")).toBe("123 !?");
  });

  it("returns empty text as an empty string", () => {
    expect(encrypt("", "KEY")).toBe("");
  });

  it("throws RangeError for an empty key", () => {
    expect(() => encrypt("A", "")).toThrow(RangeError);
  });

  it("throws RangeError for a key with a non-letter", () => {
    expect(() => decrypt("A", "KEY1")).toThrow(RangeError);
  });
});

describe("checkKey", () => {
  it("accepts a lower case key and folds it to capitals", () => {
    expect(checkKey("lemon")).toEqual({ ok: true, key: "LEMON" });
  });

  it("accepts a one-letter key", () => {
    expect(checkKey("A")).toEqual({ ok: true, key: "A" });
  });

  it("returns code empty for an empty key", () => {
    expect(checkKey("")).toEqual({ ok: false, error: { code: "empty" } });
  });

  it("returns invalid-char with the space for a key containing a space", () => {
    expect(checkKey("LE MON")).toEqual({
      ok: false,
      error: { code: "invalid-char", char: " " },
    });
  });

  it("does not trim: a leading space is an invalid character", () => {
    expect(checkKey(" LEMON")).toEqual({
      ok: false,
      error: { code: "invalid-char", char: " " },
    });
  });

  it("returns invalid-char with the digit for a key containing a digit", () => {
    expect(checkKey("KEY1")).toEqual({
      ok: false,
      error: { code: "invalid-char", char: "1" },
    });
  });

  it("returns invalid-char with the accented letter for a non-ASCII letter", () => {
    expect(checkKey("CAFÉ")).toEqual({
      ok: false,
      error: { code: "invalid-char", char: "É" },
    });
  });

  it("accepts a 64-letter key", () => {
    const key = "A".repeat(64);
    expect(checkKey(key)).toEqual({ ok: true, key });
  });

  it("returns too-long with the length for a 65-letter key", () => {
    expect(checkKey("A".repeat(65))).toEqual({
      ok: false,
      error: { code: "too-long", length: 65 },
    });
  });
});

describe("lettersOf", () => {
  it("returns only the ASCII letters, folded to capitals", () => {
    expect(lettersOf("ab, é1 Z")).toBe("ABZ");
  });
});
