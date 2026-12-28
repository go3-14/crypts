import { describe, expect, it } from "vitest";
import {
  AUTOKEY_PRIMER_MAX,
  AUTOKEY_PRIMER_MIN,
  AutokeyPrimerError,
  autokeyDecrypt,
  autokeyEncrypt,
  autokeyKeyStream,
  checkPrimer,
} from "../../app/engine/autokey";

describe("autokey primer rules", () => {
  it("accepts primers of 1 and 12 letters, and folds them to capitals", () => {
    expect(AUTOKEY_PRIMER_MIN).toBe(1);
    expect(AUTOKEY_PRIMER_MAX).toBe(12);
    expect(checkPrimer("a")).toEqual({ ok: true, primer: "A" });
    expect(checkPrimer("abcdefghijkl")).toEqual({
      ok: true,
      primer: "ABCDEFGHIJKL",
    });
  });

  it("refuses an empty primer, with the empty message and no primer", () => {
    const check = checkPrimer("");
    expect(check.ok).toBe(false);
    if (check.ok) throw new Error("empty primer must be refused");
    expect(check.reason).toBe("empty");
    expect(check.message).toBe(
      "Enter a primer to encrypt. The primer is the start of the key.",
    );
  });

  it("refuses a primer of 13 letters with the length message", () => {
    const check = checkPrimer("ABCDEFGHIJKLM");
    expect(check.ok).toBe(false);
    if (check.ok) throw new Error("13 letters must be refused");
    expect(check.reason).toBe("length");
    expect(check.message).toBe(
      "Enter 1 to 12 letters. Digits and symbols are not part of a primer.",
    );
  });

  it("refuses digits, symbols and spaces in a primer rather than dropping them", () => {
    for (const bad of ["LEM0N", "LEMON!", "LE MON", " LEMON"]) {
      const check = checkPrimer(bad);
      expect(check.ok).toBe(false);
      if (check.ok) throw new Error(`${bad} must be refused`);
      expect(check.reason).toBe("not-letters");
    }
  });

  it("refuses a primer of 0 or 13 letters in encrypt and decrypt, with no output", () => {
    expect(() => autokeyEncrypt("ATTACK", "")).toThrow(AutokeyPrimerError);
    expect(() => autokeyEncrypt("ATTACK", "ABCDEFGHIJKLM")).toThrow(
      AutokeyPrimerError,
    );
    expect(() => autokeyDecrypt("ATTACK", "")).toThrow(AutokeyPrimerError);
    expect(() => autokeyKeyStream("ABCDEFGHIJKLM", "ATTACK")).toThrow(
      AutokeyPrimerError,
    );
  });
});

describe("autokey encrypt and decrypt", () => {
  it("encrypts ATTACKATDAWN with primer QUEENLY to QNXEPVYTWTWP", () => {
    expect(autokeyEncrypt("ATTACKATDAWN", "QUEENLY")).toBe("QNXEPVYTWTWP");
  });

  it("decrypts QNXEPVYTWTWP with primer QUEENLY back to ATTACKATDAWN", () => {
    expect(autokeyDecrypt("QNXEPVYTWTWP", "QUEENLY")).toBe("ATTACKATDAWN");
  });

  it("builds the key stream as the primer, then the plaintext", () => {
    expect(autokeyKeyStream("QUEENLY", "ATTACKATDAWN")).toBe("QUEENLYATTAC");
  });

  it("encrypts a text shorter than the primer with the first letters of the primer only", () => {
    // H is 7 and Q is 16, giving 23, which is X. I is 8 and U is 20, giving 28 mod 26 = 2, which is C.
    expect(autokeyKeyStream("QUEENLY", "HI")).toBe("QU");
    expect(autokeyEncrypt("HI", "QUEENLY")).toBe("XC");
    expect(autokeyDecrypt("XC", "QUEENLY")).toBe("HI");
  });

  it("folds lower case, drops non-letters and never changes the primer", () => {
    expect(autokeyEncrypt("attack at dawn!", "queenly")).toBe("QNXEPVYTWTWP");
  });

  it("round-trips a range of texts and primers of every legal length", () => {
    const text = "THEQUICKBROWNFOXJUMPSOVERTHELAZYDOGTHEQUICKBROWNFOX";
    for (
      let length = AUTOKEY_PRIMER_MIN;
      length <= AUTOKEY_PRIMER_MAX;
      length++
    ) {
      const primer = "ZEBRAQUILTFY".slice(0, length);
      const cipher = autokeyEncrypt(text, primer);
      expect(cipher).not.toBe(text);
      expect(autokeyDecrypt(cipher, primer)).toBe(text);
    }
  });

  it("returns an empty text for an empty text, with a valid primer", () => {
    expect(autokeyEncrypt("", "QUEENLY")).toBe("");
    expect(autokeyDecrypt("", "QUEENLY")).toBe("");
  });
});
