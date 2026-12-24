import { describe, expect, it } from "vitest";
import {
  caesarDecrypt,
  caesarEncrypt,
  isValidShift,
  ShiftError,
} from "../../app/engine/monoalphabetic";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { buildCaesarTrace } from "../../app/algorithms/caesar/trace";
import { caesarLines } from "../../app/algorithms/caesar/listing";
import { traceViolations } from "../../app/trace/invariants";
import { PLAYER_CHAR_LIMIT } from "../../app/engine/limits";

describe("caesar maths", () => {
  it("encrypts H with shift 3 to K, and decrypts K back to H", () => {
    expect(caesarEncrypt("H", 3)).toBe("K");
    expect(caesarDecrypt("K", 3)).toBe("H");
  });

  it("wraps from Z to A and from A back to Z", () => {
    expect(caesarEncrypt("XYZ", 3)).toBe("ABC");
    expect(caesarDecrypt("ABC", 3)).toBe("XYZ");
  });

  it("accepts shifts 0 through 25 and refuses anything else with a typed error", () => {
    for (let shift = 0; shift <= 25; shift++) {
      expect(isValidShift(shift)).toBe(true);
    }
    for (const bad of [26, -1, 1.5, Number.NaN]) {
      expect(isValidShift(bad)).toBe(false);
      expect(() => caesarEncrypt("A", bad)).toThrow(ShiftError);
      expect(() => caesarDecrypt("A", bad)).toThrow(ShiftError);
    }
    try {
      caesarEncrypt("A", 26);
      expect.unreachable("shift 26 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(ShiftError);
      expect((error as ShiftError).code).toBe("invalid-shift");
    }
  });

  it("keeps the case of each letter and passes other characters through", () => {
    expect(caesarEncrypt("Hello, World", 3)).toBe("Khoor, Zruog");
    expect(caesarDecrypt("Khoor, Zruog", 3)).toBe("Hello, World");
  });

  it("encrypts the empty string to the empty string, and a single letter to one letter", () => {
    expect(caesarEncrypt("", 7)).toBe("");
    expect(caesarDecrypt("", 7)).toBe("");
    expect(caesarEncrypt("q", 7)).toBe("x");
    expect(caesarDecrypt(caesarEncrypt("q", 7), 7)).toBe("q");
  });

  it("leaves every letter unchanged at shift 0", () => {
    const text = "The quick brown fox, 123!";
    expect(caesarEncrypt(text, 0)).toBe(text);
    expect(caesarDecrypt(text, 0)).toBe(text);
  });

  it("decrypts the working example back to its plaintext", () => {
    const ciphertext = caesarEncrypt(CAESAR_EXAMPLE.plaintext, 3);
    expect(caesarDecrypt(ciphertext, 3)).toBe(CAESAR_EXAMPLE.plaintext);
    expect(ciphertext.startsWith("Lw ")).toBe(true);
  });
});

describe("caesar working example", () => {
  it("is the Pride and Prejudice opening with shift 3", () => {
    expect(CAESAR_EXAMPLE.shift).toBe(3);
    expect(CAESAR_EXAMPLE.plaintext.startsWith("It is a truth")).toBe(true);
    expect(CAESAR_EXAMPLE.source.publisher).toContain("eBook 1342");
    expect(CAESAR_EXAMPLE.source.licence).toContain("Public domain");
  });
});

describe("caesar trace", () => {
  const trace = buildCaesarTrace({
    mode: "encrypt",
    text: CAESAR_EXAMPLE.plaintext,
    shift: CAESAR_EXAMPLE.shift,
  });
  const lineIds = caesarLines("encrypt").map((line) => line.id);

  it("has one step per character after the start step", () => {
    expect(trace.length).toBe(Array.from(CAESAR_EXAMPLE.plaintext).length + 1);
  });

  it("uses the listing ids init-k, loop, test, shift and emit, plus the two pass-through ids", () => {
    for (const id of [
      "init-k",
      "loop",
      "test",
      "shift",
      "emit",
      "pass-output",
      "pass-continue",
    ]) {
      expect(lineIds).toContain(id);
    }
  });

  it("names only listing ids in every step, and passes the trace checker", () => {
    for (let i = 0; i < trace.length; i++) {
      const step = trace.at(i);
      expect(lineIds).toContain(step.line.id);
      for (const id of step.ran) {
        expect(lineIds).toContain(id);
      }
    }
    expect(traceViolations(trace, new Set(lineIds))).toEqual([]);
  });

  it("writes the ciphertext letter by letter, with H becoming K", () => {
    const h = trace.find("enc/c1");
    expect(h).toBeGreaterThan(0);
    const step = trace.at(trace.find("enc/c1"));
    expect(step.note).toContain("I is plaintext letter 8");
    // The first H of the passage is step enc/c{p} for its position p.
    const firstH = Array.from(CAESAR_EXAMPLE.plaintext).indexOf("H") + 1;
    const stepH = trace.at(trace.find(`enc/c${firstH}`));
    const out = stepH.panes.find((pane) => pane.id === "out");
    expect(out?.kind).toBe("tape");
    if (out?.kind === "tape") {
      expect(out.cells[firstH - 1]).toBe("K");
    }
  });

  it("encodes the same output as the engine", () => {
    const step = trace.at(trace.length - 1);
    const out = step.panes.find((pane) => pane.id === "out");
    expect(out?.kind).toBe("tape");
    if (out?.kind === "tape") {
      const cells = out.cells.join("");
      expect(cells).toBe(caesarEncrypt(CAESAR_EXAMPLE.plaintext, 3));
    }
  });

  it("builds an empty trace for empty text with no error", () => {
    const empty = buildCaesarTrace({ mode: "encrypt", text: "", shift: 5 });
    expect(empty.length).toBe(1);
    expect(traceViolations(empty, new Set(lineIds))).toEqual([]);
  });

  it("caps the trace at the player character limit", () => {
    const long = buildCaesarTrace({
      mode: "encrypt",
      text: "A".repeat(PLAYER_CHAR_LIMIT + 50),
      shift: 1,
    });
    expect(long.length).toBe(PLAYER_CHAR_LIMIT + 1);
  });
});
