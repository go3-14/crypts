import { describe, expect, it } from "vitest";
import {
  ANALYSIS_EXAMPLE,
  EXAMPLES,
  SHORT_EXAMPLE,
  WORKED_EXAMPLE,
} from "../../app/algorithms/vigenere/examples";
import {
  checkKey,
  decrypt,
  encrypt,
  lettersOf,
} from "../../app/engine/vigenere";
import { PLAYER_CHAR_LIMIT } from "../../app/engine/limits";

describe("analysis example", () => {
  it("has exactly 300 ASCII letters", () => {
    expect(lettersOf(ANALYSIS_EXAMPLE.plaintext)).toHaveLength(300);
  });

  it("begins with the opening sentence of Pride and Prejudice", () => {
    expect(
      ANALYSIS_EXAMPLE.plaintext.startsWith(
        "It is a truth universally acknowledged",
      ),
    ).toBe(true);
  });

  it("uses the key CIPHER", () => {
    const check = checkKey(ANALYSIS_EXAMPLE.key);
    expect(check.ok).toBe(true);
    expect(ANALYSIS_EXAMPLE.key).toBe("CIPHER");
  });

  it("fits within the player character limit", () => {
    expect(Array.from(ANALYSIS_EXAMPLE.plaintext).length).toBeLessThanOrEqual(
      PLAYER_CHAR_LIMIT,
    );
  });

  it("records the Project Gutenberg source and the public domain licence", () => {
    expect(
      ANALYSIS_EXAMPLE.source.url?.startsWith("https://www.gutenberg.org/"),
    ).toBe(true);
    expect(ANALYSIS_EXAMPLE.source.licence).toContain("Public domain");
    expect(ANALYSIS_EXAMPLE.source.retrieved).toBe("2026-12-23");
  });
});

describe("worked example", () => {
  it("encrypts ATTACKATDAWN with LEMON to LXFOPVEFRNHR", () => {
    expect(encrypt(WORKED_EXAMPLE.plaintext, WORKED_EXAMPLE.key)).toBe(
      WORKED_EXAMPLE.ciphertext,
    );
  });
});

describe("too-short example", () => {
  it("has exactly 31 letters and is a prefix of the analysis passage", () => {
    expect(lettersOf(SHORT_EXAMPLE.plaintext)).toHaveLength(31);
    expect(ANALYSIS_EXAMPLE.plaintext.startsWith(SHORT_EXAMPLE.plaintext)).toBe(
      true,
    );
  });

  it("uses the key CIPHER", () => {
    expect(SHORT_EXAMPLE.key).toBe("CIPHER");
  });
});

describe("example set", () => {
  it("has every key pass checkKey", () => {
    for (const example of EXAMPLES) {
      expect(checkKey(example.key).ok).toBe(true);
    }
  });

  it("lists three examples in the stated order and labels", () => {
    expect(EXAMPLES.map((e) => e.label)).toEqual([
      "Analysis example (default)",
      "Worked example, ATTACKATDAWN with key LEMON",
      "Too-short example, 31 letters",
    ]);
  });

  it("contains no em dash", () => {
    for (const example of EXAMPLES) {
      expect(example.plaintext.includes("\u2014")).toBe(false);
    }
  });
});

describe("every example can be decrypted (WR-08)", () => {
  for (const example of EXAMPLES) {
    it(`${example.id}: decrypting its ciphertext with its key gives its plaintext`, () => {
      // The engine writes letters in capitals and leaves every other character as it was.
      const folded = example.plaintext.replace(/[a-z]/g, (ch) =>
        ch.toUpperCase(),
      );
      expect(decrypt(example.ciphertext, example.key)).toBe(folded);
    });
  }
});
