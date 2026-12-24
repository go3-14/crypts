import { describe, expect, it } from "vitest";
import {
  decryptSubstitution,
  encryptSubstitution,
  inverseKey,
  SubstitutionKeyError,
  validateKey,
} from "../../app/engine/substitution";

const VALID_KEY = "PHQGIUMEAYLNOFDXJKRCVSTZWB";
// The QWERTY rearrangement. HELLO maps to ITSSG under it, checked by hand letter by letter.
const QWERTY_KEY = "QWERTYUIOPASDFGHJKLZXCVBNM";

describe("validateKey", () => {
  it("accepts the working key, a rearrangement of A to Z", () => {
    expect(validateKey(VALID_KEY)).toEqual({ valid: true, key: VALID_KEY });
  });

  it("folds lower case key letters to the same capitals", () => {
    expect(validateKey(VALID_KEY.toLowerCase())).toEqual({
      valid: true,
      key: VALID_KEY,
    });
  });

  it("reports a key of 25 letters as the length reason, with the length", () => {
    expect(validateKey(VALID_KEY.slice(0, 25))).toEqual({
      valid: false,
      reason: "length",
      length: 25,
    });
  });

  it("reports a key of 27 letters as the length reason too", () => {
    expect(validateKey(`${VALID_KEY}A`)).toMatchObject({
      valid: false,
      reason: "length",
      length: 27,
    });
  });

  it("reports a repeated letter as the duplicate reason and names the letter", () => {
    // The last letter B is replaced by A, so A appears twice and B is missing.
    const check = validateKey(`${VALID_KEY.slice(0, 25)}A`);
    expect(check).toMatchObject({ valid: false, reason: "duplicate" });
    if (check.valid || check.reason !== "duplicate") {
      throw new Error("expected a duplicate reason");
    }
    expect(check.repeated).toEqual([{ letter: "A", count: 2 }]);
    expect(check.missing).toEqual(["B"]);
  });

  it("reports a digit as the not-letter reason and names the character and its place", () => {
    expect(validateKey(`${VALID_KEY.slice(0, 25)}1`)).toEqual({
      valid: false,
      reason: "not-letter",
      char: "1",
      index: 25,
    });
  });

  it("names the missing letter Q inside the duplicate reason", () => {
    // H appears twice in place of Q, so Q is missing. A 26 letter key without a repeat is always
    // complete, so a missing letter only ever appears with a repeat.
    const check = validateKey(VALID_KEY.replace("Q", "H"));
    expect(check).toMatchObject({ valid: false, reason: "duplicate" });
    if (check.valid || check.reason !== "duplicate") {
      throw new Error("expected a duplicate reason");
    }
    expect(check.missing).toEqual(["Q"]);
    expect(check.repeated).toEqual([{ letter: "H", count: 2 }]);
  });

  it("does not trim a space, so a space is a character that is not a letter", () => {
    expect(validateKey(` ${VALID_KEY.slice(0, 25)}`)).toMatchObject({
      valid: false,
      reason: "not-letter",
      char: " ",
      index: 0,
    });
  });
});

describe("encryptSubstitution and decryptSubstitution", () => {
  it("maps HELLO under the QWERTY key to ITSSG, by hand", () => {
    expect(encryptSubstitution("HELLO", QWERTY_KEY)).toBe("ITSSG");
    expect(decryptSubstitution("ITSSG", QWERTY_KEY)).toBe("HELLO");
  });

  it("keeps the case of each letter and copies other characters", () => {
    expect(encryptSubstitution("Hello, World!", QWERTY_KEY)).toBe(
      "Itssg, Vgksr!",
    );
  });

  it("round trips a mixed case passage with punctuation under a valid key", () => {
    const passage =
      "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. 'Tis so; isn't it?";
    const cipher = encryptSubstitution(passage, VALID_KEY);
    expect(cipher).not.toBe(passage);
    expect(decryptSubstitution(cipher, VALID_KEY)).toBe(passage);
  });

  it("leaves a key that is the identity alphabet unchanged", () => {
    const identity = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    expect(encryptSubstitution("Attack at dawn", identity)).toBe(
      "Attack at dawn",
    );
  });

  it("accepts a lower case key and treats it as the same letters", () => {
    expect(encryptSubstitution("HELLO", QWERTY_KEY.toLowerCase())).toBe(
      encryptSubstitution("HELLO", QWERTY_KEY),
    );
  });

  it("throws a SubstitutionKeyError for an invalid key, and returns no output", () => {
    const bad = `${VALID_KEY.slice(0, 25)}A`;
    let output: string | undefined;
    let caught: unknown;
    try {
      output = encryptSubstitution("HELLO", bad);
    } catch (error) {
      caught = error;
    }
    expect(output).toBeUndefined();
    expect(caught).toBeInstanceOf(SubstitutionKeyError);
    expect((caught as SubstitutionKeyError).code).toBe("invalid-key");
    expect((caught as SubstitutionKeyError).check).toMatchObject({
      reason: "duplicate",
    });
  });

  it("throws for an invalid key on the decrypt side too", () => {
    expect(() => decryptSubstitution("HELLO", "ABC")).toThrow(
      SubstitutionKeyError,
    );
  });

  it("builds the inverse of a valid key, so the inverse maps back", () => {
    const inverse = inverseKey(VALID_KEY);
    expect(inverse).toHaveLength(26);
    expect(validateKey(inverse)).toMatchObject({ valid: true });
    for (let plain = 0; plain < 26; plain++) {
      const letter = String.fromCharCode(65 + plain);
      const cipher = encryptSubstitution(letter, VALID_KEY);
      expect(decryptSubstitution(cipher, VALID_KEY)).toBe(letter);
      expect(inverse.charAt(cipher.charCodeAt(0) - 65)).toBe(letter);
    }
  });
});
