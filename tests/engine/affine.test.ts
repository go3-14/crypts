import { describe, expect, it } from "vitest";
import {
  AffineKeyError,
  decryptAffine,
  encryptAffine,
  isValidMultiplier,
  mappingLines,
  validMultipliers,
} from "../../app/engine/affine";
import { AFFINE_EXAMPLE } from "../../app/algorithms/affine/examples";
import {
  AFFINE_LISTING_ID,
  affineLines,
} from "../../app/algorithms/affine/listing";
import { AFFINE_MANIFEST } from "../../app/algorithms/affine/manifest";
import { buildAffineTrace } from "../../app/algorithms/affine/trace";
import { PLAYER_CHAR_LIMIT } from "../../app/engine/limits";
import { traceViolations } from "../../app/trace/invariants";

describe("affine multipliers", () => {
  it("lists exactly the twelve multipliers with no common factor with 26", () => {
    expect(validMultipliers()).toEqual([
      1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25,
    ]);
  });

  it("has 312 keys in total, 12 multipliers times 26 shifts", () => {
    expect(validMultipliers().length * 26).toBe(312);
  });

  it("marks only those values as valid, and refuses the rest", () => {
    for (const a of validMultipliers()) {
      expect(isValidMultiplier(a)).toBe(true);
    }
    for (const bad of [0, 2, 4, 13, 26, -1, 1.5, Number.NaN]) {
      expect(isValidMultiplier(bad)).toBe(false);
    }
  });
});

describe("affine encrypt and decrypt", () => {
  it("maps A to I with a = 5 and b = 8", () => {
    expect(encryptAffine("A", 5, 8)).toBe("I");
  });

  it("refuses a = 2 with an AffineKeyError, and never adjusts it", () => {
    expect(() => encryptAffine("HELLO", 2, 8)).toThrow(AffineKeyError);
    try {
      encryptAffine("HELLO", 2, 8);
      expect.unreachable("a = 2 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AffineKeyError);
      expect((error as AffineKeyError).reason).toBe("shares-factor");
    }
  });

  it("refuses a = 13 in decrypt, since 13 shares the factor 13 with 26", () => {
    expect(() => decryptAffine("A", 13, 0)).toThrow(AffineKeyError);
    try {
      decryptAffine("A", 13, 0);
      expect.unreachable("a = 13 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AffineKeyError);
    }
  });

  it("round-trips a mixed-case passage with punctuation", () => {
    const text = "Hello, World! It's a Test: 123 (ok?)";
    expect(decryptAffine(encryptAffine(text, 5, 8), 5, 8)).toBe(text);
  });

  it("refuses a non-integer b such as 1.5 and never rounds it", () => {
    expect(() => encryptAffine("A", 5, 1.5)).toThrow(AffineKeyError);
    expect(() => decryptAffine("A", 5, 1.5)).toThrow(AffineKeyError);
    try {
      encryptAffine("A", 5, 1.5);
      expect.unreachable("b = 1.5 must throw");
    } catch (error) {
      expect(error).toBeInstanceOf(AffineKeyError);
      expect((error as AffineKeyError).reason).toBe("not-whole");
    }
  });

  it("encrypts the empty string to the empty string", () => {
    expect(encryptAffine("", 5, 8)).toBe("");
    expect(decryptAffine("", 5, 8)).toBe("");
  });

  it("keeps the case of each letter and passes other characters through", () => {
    expect(encryptAffine("Hi, 9!", 1, 3)).toBe("Kl, 9!");
    expect(decryptAffine("Kl, 9!", 1, 3)).toBe("Hi, 9!");
  });

  it("round-trips the whole alphabet for every valid key", () => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const a of validMultipliers()) {
      for (let b = 0; b <= 25; b++) {
        expect(decryptAffine(encryptAffine(alphabet, a, b), a, b)).toBe(
          alphabet,
        );
      }
    }
  });
});

describe("affine working example", () => {
  it("is the Pride and Prejudice opening with a = 5 and b = 8", () => {
    expect(AFFINE_EXAMPLE.a).toBe(5);
    expect(AFFINE_EXAMPLE.b).toBe(8);
    expect(AFFINE_EXAMPLE.plaintext.startsWith("It is a truth")).toBe(true);
    expect(AFFINE_EXAMPLE.source.publisher).toContain("eBook 1342");
    expect(AFFINE_EXAMPLE.source.licence).toContain("Public domain");
  });

  it("decrypts back to its plaintext, and I becomes W in the first pair", () => {
    const ciphertext = encryptAffine(AFFINE_EXAMPLE.plaintext, 5, 8);
    expect(ciphertext.startsWith("Wz ")).toBe(true);
    expect(decryptAffine(ciphertext, 5, 8)).toBe(AFFINE_EXAMPLE.plaintext);
  });
});

describe("affine manifest", () => {
  it("is the affine page with a broken status, 312 keys and no attack rows yet", () => {
    expect(AFFINE_MANIFEST.slug).toBe("affine");
    expect(AFFINE_MANIFEST.facts.securityStatus).toBe("broken");
    expect(AFFINE_MANIFEST.facts.keyRule).toContain("312");
    expect(AFFINE_MANIFEST.facts.formulaGeneral).toContain("a P_i + b");
    expect(AFFINE_MANIFEST.notes[0]?.title).toBe(
      "Why a must have no common factor with 26",
    );
    expect(AFFINE_MANIFEST.attacks).toEqual([]);
  });
});

describe("affine listing", () => {
  const encryptIds = affineLines("encrypt").map((line) => line.id);
  const decryptIds = affineLines("decrypt").map((line) => line.id);

  it("uses the UI-SPEC ids in encrypt, with shift and no inverse line", () => {
    expect(encryptIds).toEqual([
      "check-a",
      "loop",
      "test",
      "pass-output",
      "pass-continue",
      "shift",
      "emit",
    ]);
  });

  it("adds inv-a and unshift in decrypt, and keeps the other ids the same", () => {
    expect(decryptIds).toEqual([
      "check-a",
      "inv-a",
      "loop",
      "test",
      "pass-output",
      "pass-continue",
      "unshift",
      "emit",
    ]);
  });
});

describe("affine trace", () => {
  const plaintext = AFFINE_EXAMPLE.plaintext;
  const trace = buildAffineTrace({
    mode: "encrypt",
    text: plaintext,
    a: 5,
    b: 8,
  });
  const encryptIds = affineLines("encrypt").map((line) => line.id);

  it("has one step per character after the start step", () => {
    expect(trace.length).toBe(Array.from(plaintext).length + 1);
  });

  it("names only listing ids in every step, and passes the trace checker", () => {
    for (let i = 0; i < trace.length; i++) {
      const step = trace.at(i);
      expect(step.line.listing).toBe(AFFINE_LISTING_ID);
      expect(encryptIds).toContain(step.line.id);
      for (const id of step.ran) {
        expect(encryptIds).toContain(id);
      }
    }
    expect(traceViolations(trace, new Set(encryptIds))).toEqual([]);
  });

  it("passes the checker in decrypt, and for empty text", () => {
    const decryptIds = affineLines("decrypt").map((line) => line.id);
    const decrypt = buildAffineTrace({
      mode: "decrypt",
      text: encryptAffine(plaintext, 5, 8),
      a: 5,
      b: 8,
    });
    expect(traceViolations(decrypt, new Set(decryptIds))).toEqual([]);
    const empty = buildAffineTrace({ mode: "encrypt", text: "", a: 5, b: 8 });
    expect(empty.length).toBe(1);
    expect(traceViolations(empty, new Set(encryptIds))).toEqual([]);
  });

  it("maps H to R and I to W with a = 5 and b = 8, and shows a and b on each letter in two key rows", () => {
    const two = buildAffineTrace({ mode: "encrypt", text: "HI", a: 5, b: 8 });
    const first = two.at(two.find("enc/c1"));
    expect(first.note).toContain("(5 x 7 + 8) mod 26 = 17, which is R");
    const out = first.panes.find((pane) => pane.id === "out");
    expect(out?.kind).toBe("tape");
    const last = two.at(two.length - 1);
    const lastOut = last.panes.find((pane) => pane.id === "out");
    if (lastOut?.kind === "tape") {
      expect(lastOut.cells.join("")).toBe("RW");
    }
    const keyA = first.panes.find((pane) => pane.id === "key-a");
    const keyB = first.panes.find((pane) => pane.id === "key-b");
    expect(keyA?.kind === "tape" && keyA.role).toBe("key");
    expect(keyB?.kind === "tape" && keyB.role).toBe("key");
    if (keyA?.kind === "tape" && keyB?.kind === "tape") {
      expect(keyA.cells[0]).toBe("5");
      expect(keyB.cells[0]).toBe("8");
      expect(keyA.cells.join("")).toBe("55");
      expect(keyB.cells.join("")).toBe("88");
    }
  });

  it("encodes the same output as the engine for the working example", () => {
    const last = trace.at(trace.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    if (out?.kind === "tape") {
      expect(out.cells.join("")).toBe(encryptAffine(plaintext, 5, 8));
    } else {
      expect.unreachable("the output pane must be a tape");
    }
  });

  it("decrypts the decrypt trace back to the plaintext", () => {
    const ciphertext = encryptAffine(plaintext, 5, 8);
    const decrypt = buildAffineTrace({
      mode: "decrypt",
      text: ciphertext,
      a: 5,
      b: 8,
    });
    const last = decrypt.at(decrypt.length - 1);
    const out = last.panes.find((pane) => pane.id === "out");
    if (out?.kind === "tape") {
      expect(out.cells.join("")).toBe(plaintext);
    } else {
      expect.unreachable("the output pane must be a tape");
    }
  });

  it("refuses an invalid multiplier with an AffineKeyError and builds no trace", () => {
    expect(() =>
      buildAffineTrace({ mode: "encrypt", text: "A", a: 2, b: 0 }),
    ).toThrow(AffineKeyError);
  });

  it("caps the trace at the player character limit", () => {
    const long = buildAffineTrace({
      mode: "encrypt",
      text: "A".repeat(PLAYER_CHAR_LIMIT + 50),
      a: 5,
      b: 8,
    });
    expect(long.length).toBe(PLAYER_CHAR_LIMIT + 1);
  });
});

describe("affine mapping lines", () => {
  it("returns 26 pairs and no collisions for a = 5 and b = 8", () => {
    const mapping = mappingLines(5, 8);
    expect(mapping.pairs.length).toBe(26);
    expect(mapping.collisions).toEqual([]);
    expect(mapping.invertible).toBe(true);
    expect(mapping.pairs[0]).toEqual({
      plain: "A",
      cipher: "I",
      plainIndex: 0,
      cipherIndex: 8,
    });
  });

  it("reports the collision of plaintext A and N at cipher A for a = 2 and b = 0", () => {
    const mapping = mappingLines(2, 0);
    const shared = mapping.collisions.find((item) => item.cipher === "A");
    expect(shared?.plain).toEqual(["A", "N"]);
    expect(mapping.collisions.length).toBe(13);
  });

  it("marks a = 2 as not invertible and a = 5 as invertible", () => {
    expect(mappingLines(2, 0).invertible).toBe(false);
    expect(mappingLines(5, 8).invertible).toBe(true);
  });

  it("reverses the alphabet with a = 25 and b = 25, so A goes to Z and B to Y", () => {
    expect(encryptAffine("ABCDEFGHIJKLMNOPQRSTUVWXYZ", 25, 25)).toBe(
      "ZYXWVUTSRQPONMLKJIHGFEDCBA",
    );
    expect(mappingLines(25, 25).pairs[0]?.cipher).toBe("Z");
    expect(mappingLines(25, 25).pairs[1]?.cipher).toBe("Y");
  });

  it("refuses a value that is not a whole number from 0 to 25, and never rounds it", () => {
    expect(() => mappingLines(1.5, 0)).toThrow(AffineKeyError);
    expect(() => mappingLines(5, 26)).toThrow(AffineKeyError);
  });
});
