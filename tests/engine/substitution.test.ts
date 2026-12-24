import { describe, expect, it } from "vitest";
import {
  decryptSubstitution,
  encryptSubstitution,
  inverseKey,
  SubstitutionKeyError,
  validateKey,
} from "../../app/engine/substitution";
import { PLAYER_CHAR_LIMIT } from "../../app/engine/limits";
import { traceViolations } from "../../app/trace/invariants";
import { SUBSTITUTION_EXAMPLE } from "../../app/algorithms/substitution/examples";
import { buildSubstitutionTrace } from "../../app/algorithms/substitution/trace";
import { substitutionLines } from "../../app/algorithms/substitution/listing";
import { SUBSTITUTION_MANIFEST } from "../../app/algorithms/substitution/manifest";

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

describe("working example", () => {
  it("uses a valid key that is not the identity alphabet", () => {
    const check = validateKey(SUBSTITUTION_EXAMPLE.key);
    expect(check).toEqual({ valid: true, key: SUBSTITUTION_EXAMPLE.key });
    expect(SUBSTITUTION_EXAMPLE.key).not.toBe("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  });

  it("decrypts its own ciphertext back to the Pride and Prejudice opening", () => {
    const { plaintext, key } = SUBSTITUTION_EXAMPLE;
    const cipher = encryptSubstitution(plaintext, key);
    expect(cipher).not.toBe(plaintext);
    expect(decryptSubstitution(cipher, key)).toBe(plaintext);
    expect(plaintext.startsWith("It is a truth universally acknowledged")).toBe(
      true,
    );
  });

  it("names the source with Project Gutenberg eBook 1342 and the public domain note", () => {
    expect(SUBSTITUTION_EXAMPLE.source.publisher).toBe(
      "Project Gutenberg, eBook 1342",
    );
    expect(SUBSTITUTION_EXAMPLE.source.licence).toBe(
      "Public domain in the United States",
    );
  });

  it("keeps the manifest broken and free of attack rows in this slice", () => {
    expect(SUBSTITUTION_MANIFEST.slug).toBe("substitution");
    expect(SUBSTITUTION_MANIFEST.facts.securityStatus).toBe("broken");
    expect(SUBSTITUTION_MANIFEST.attacks).toEqual([]);
  });
});

describe("substitution trace", () => {
  const lineIds = (mode: "encrypt" | "decrypt") =>
    new Set(substitutionLines(mode).map((line) => line.id));
  // The UI-SPEC pseudocode ids. Encrypt has six lines and decrypt has seven (inv-key and unshift).
  const ids = {
    encrypt: ["loop", "test", "pass-output", "pass-continue", "lookup", "emit"],
    decrypt: [
      "inv-key",
      "loop",
      "test",
      "pass-output",
      "pass-continue",
      "unshift",
      "emit",
    ],
  };

  it("uses the UI-SPEC pseudocode ids in each mode", () => {
    for (const mode of ["encrypt", "decrypt"] as const) {
      expect(substitutionLines(mode).map((line) => line.id)).toEqual(ids[mode]);
    }
  });

  it("names only listing ids in every step, and passes the trace checker in both modes", () => {
    for (const mode of ["encrypt", "decrypt"] as const) {
      const trace = buildSubstitutionTrace({
        mode,
        text: SUBSTITUTION_EXAMPLE.plaintext,
        key: SUBSTITUTION_EXAMPLE.key,
      });
      const known = lineIds(mode);
      for (let i = 0; i < trace.length; i++) {
        const step = trace.at(i);
        expect(known.has(step.line.id)).toBe(true);
        for (const id of step.ran) {
          expect(known.has(id)).toBe(true);
        }
      }
      expect(traceViolations(trace, known)).toEqual([]);
    }
  });

  it("encrypts the working example to the engine output, letter for letter", () => {
    const trace = buildSubstitutionTrace({
      mode: "encrypt",
      text: SUBSTITUTION_EXAMPLE.plaintext,
      key: SUBSTITUTION_EXAMPLE.key,
    });
    const last = trace.at(trace.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    expect(out?.kind).toBe("tape");
    if (out?.kind === "tape") {
      expect(out.cells.join("")).toBe(
        encryptSubstitution(
          SUBSTITUTION_EXAMPLE.plaintext,
          SUBSTITUTION_EXAMPLE.key,
        ),
      );
    }
  });

  it("maps the first plaintext letter I through the key to its cipher letter", () => {
    const trace = buildSubstitutionTrace({
      mode: "encrypt",
      text: "It",
      key: SUBSTITUTION_EXAMPLE.key,
    });
    // I is the ninth letter, so the key gives its ninth letter, A.
    const step = trace.at(trace.find("enc/c1"));
    expect(step.line.id).toBe("lookup");
    expect(step.ran).toEqual(["loop", "test", "lookup", "emit"]);
    expect(step.formula?.worked).toBe("key[I] = A");
  });

  it("passes a non-letter through unchanged on the check line only", () => {
    const trace = buildSubstitutionTrace({
      mode: "encrypt",
      text: "A, B",
      key: SUBSTITUTION_EXAMPLE.key,
    });
    const comma = trace.at(trace.find("enc/c2"));
    expect(comma.line.id).toBe("pass-output");
    expect(comma.ran).toEqual(["loop", "test", "pass-output", "pass-continue"]);
    expect(comma.formula).toBeUndefined();
  });

  it("builds the decrypt trace from the inverse key and recovers the plaintext", () => {
    const cipher = encryptSubstitution(
      SUBSTITUTION_EXAMPLE.plaintext,
      SUBSTITUTION_EXAMPLE.key,
    );
    const trace = buildSubstitutionTrace({
      mode: "decrypt",
      text: cipher,
      key: SUBSTITUTION_EXAMPLE.key,
    });
    const last = trace.at(trace.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    if (out?.kind === "tape") {
      expect(out.cells.join("")).toBe(SUBSTITUTION_EXAMPLE.plaintext);
    }
    // The alphabet pane is the inverse key, and the key row holds, for each cipher letter, the plaintext
    // letter the inverse gives it. A character that is not a letter has an empty cell.
    const alpha = trace.at(0).panes.find((pane) => pane.id === "alpha");
    expect(alpha?.kind === "tape" ? alpha.label : "").toBe("Inverse key");
    expect(inverseKey(SUBSTITUTION_EXAMPLE.key)).toBe(
      alpha?.kind === "tape" ? alpha.cells.join("") : "",
    );
    const keyPane = trace
      .at(trace.length - 1)
      .panes.find((pane) => pane.id === "key");
    const keyCells = keyPane?.kind === "tape" ? keyPane.cells : [];
    const plainCells = out?.kind === "tape" ? out.cells : [];
    Array.from(cipher).forEach((ch, i) => {
      if (/[A-Za-z]/.test(ch)) {
        expect(keyCells[i]).toBe(String(plainCells[i]).toUpperCase());
      } else {
        expect(keyCells[i]).toBe("");
      }
    });
  });

  it("refuses an invalid key with a SubstitutionKeyError, and builds no trace", () => {
    expect(() =>
      buildSubstitutionTrace({
        mode: "encrypt",
        text: "HELLO",
        key: "ABC",
      }),
    ).toThrow(SubstitutionKeyError);
  });

  it("builds an empty trace for empty text, with no error", () => {
    const empty = buildSubstitutionTrace({
      mode: "encrypt",
      text: "",
      key: SUBSTITUTION_EXAMPLE.key,
    });
    expect(empty.length).toBe(1);
    expect(traceViolations(empty, lineIds("encrypt"))).toEqual([]);
  });

  it("caps the trace at the player character limit", () => {
    const long = buildSubstitutionTrace({
      mode: "encrypt",
      text: "A".repeat(PLAYER_CHAR_LIMIT + 50),
      key: SUBSTITUTION_EXAMPLE.key,
    });
    expect(long.length).toBe(PLAYER_CHAR_LIMIT + 1);
  });
});
