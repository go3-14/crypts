import { describe, expect, it } from "vitest";
import {
  CRIB_MAX,
  CRIB_MIN,
  cribPositions,
} from "../../app/algorithms/enigma/attacks/cribDrag";
import { ENIGMA_PRACTICE } from "../../app/algorithms/enigma/practice";
import {
  enigmaEncrypt,
  enigmaLetters,
  type EnigmaSettings,
} from "../../app/engine/enigma";

const SETTINGS: EnigmaSettings = {
  order: ["I", "II", "III"],
  window: "QWE",
  rings: "BCD",
  plugPairs: ["AZ", "MN"],
};

const PLAIN =
  "THE SHIP SAILED WITH THE TIDE AND THE CREW WAITED FOR THE SIGNAL FROM THE HARBOUR MASTER BEFORE THE DAWN";

// Every position where the letters of the crib occur in the plaintext letters.
function occurrences(plain: string, crib: string): number[] {
  const out: number[] = [];
  for (let i = 0; i + crib.length <= plain.length; i++) {
    if (plain.slice(i, i + crib.length) === crib) out.push(i);
  }
  return out;
}

describe("Enigma crib dragging", () => {
  it("crib length limits are 2 to 26 letters", () => {
    expect(CRIB_MIN).toBe(2);
    expect(CRIB_MAX).toBe(26);
  });

  it("the true position of a crib is listed as possible on a ciphertext made by enigmaEncrypt", () => {
    const plain = enigmaLetters(PLAIN);
    const cipher = enigmaEncrypt(PLAIN, SETTINGS);
    const result = cribPositions(cipher, "THE");
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    for (const position of occurrences(plain, "THE")) {
      expect(result.allowed).toContain(position);
    }
  });

  it("a crib letter equal to the ciphertext letter above it rules the position out and names the first clash", () => {
    // Ciphertext ABCDEF. Crib CX clashes at position 2, where the ciphertext letter is C, and the first crib letter is C.
    const result = cribPositions("ABCDEF", "CX");
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.eliminated).toContainEqual({
      position: 2,
      conflictIndex: 0,
      clashes: 1,
    });
    expect(result.allowed).not.toContain(2);
  });

  it("the crib check returns every position once, as allowed or eliminated", () => {
    const cipher = "ABCDEFGHIJKLMNOP";
    const result = cribPositions(cipher, "ZQ");
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    const all = [
      ...result.allowed,
      ...result.eliminated.map((entry) => entry.position),
    ].sort((a, b) => a - b);
    expect(all).toEqual(Array.from({ length: cipher.length - 1 }, (_, i) => i));
  });

  it("a crib of 1 letter or 27 letters is refused with the length message", () => {
    for (const crib of ["T", "A".repeat(27)]) {
      expect(cribPositions("ABCDEFGHIJ", crib)).toEqual({
        status: "refused",
        reason: "crib-length",
        message: "Enter a crib of 2 to 26 letters.",
      });
    }
  });

  it("a crib has one position per start, and a crib longer than the ciphertext has none", () => {
    // Crib AB fits at starts 0 and 1 of ABC, so two positions in all.
    const one = cribPositions("ABC", "AB");
    expect(one.status).toBe("ok");
    if (one.status !== "ok") return;
    expect(one.allowed.length + one.eliminated.length).toBe(2);
    const longer = cribPositions("AB", "ABC");
    expect(longer).toMatchObject({ status: "ok", allowed: [], eliminated: [] });
  });

  it("the practice text keeps every true position of THE possible", () => {
    const plain = enigmaLetters(ENIGMA_PRACTICE.hiddenPlaintext);
    const result = cribPositions(ENIGMA_PRACTICE.ciphertext, "THE");
    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    const truth = occurrences(plain, "THE");
    expect(truth.length).toBeGreaterThan(0);
    for (const position of truth) {
      expect(result.allowed).toContain(position);
    }
  });
});
