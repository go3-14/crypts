import { describe, expect, it } from "vitest";
import { buildPlayfairTrace } from "../../app/algorithms/playfair/trace";
import {
  PLAYFAIR_FILLER,
  playfairDecrypt,
  playfairEncrypt,
  playfairLetterCount,
  playfairPairRule,
  playfairPrepare,
  playfairSquare,
} from "../../app/engine/playfair";

// The published worked example (keyword "playfair example", plaintext
// "hide the gold in the tree stump").
const PUBLISHED_KEY = "playfair example";
const PUBLISHED_PLAIN = "hide the gold in the tree stump";
const PUBLISHED_CIPHER = "BMODZBXDNABEKUDMUIXMMOUVIF";
const PUBLISHED_PREPARED = "HIDETHEGOLDINTHETREXESTUMP";

describe("playfair filler", () => {
  it("uses X as the filler letter", () => {
    expect(PLAYFAIR_FILLER).toBe("X");
  });
});

describe("playfair square", () => {
  it("builds the square from the keyword, then the unused letters in order", () => {
    expect(playfairSquare("PLAYFAIR").join("")).toBe(
      "PLAYFIRBCDEGHKMNOQSTUVWXZ",
    );
  });

  it("has 25 distinct letters and no J", () => {
    const square = playfairSquare(PUBLISHED_KEY);
    expect(square.length).toBe(25);
    expect(new Set(square).size).toBe(25);
    expect(square).not.toContain("J");
  });

  it("writes a J in the keyword as I", () => {
    expect(playfairSquare("JUMP").join("")).toBe("IUMPABCDEFGHKLNOQRSTVWXYZ");
  });

  it("refuses a keyword with a digit or punctuation", () => {
    expect(() => playfairSquare("PLAY1")).toThrow("Use letters only.");
    expect(() => playfairSquare("PLAY-FAIR")).toThrow("Use letters only.");
    expect(() => playfairEncrypt("HELLO", "PLAY1")).toThrow(
      "Use letters only.",
    );
  });

  it("drops spaces in a keyword, as in the published keyword playfair example", () => {
    expect(playfairSquare("PLAY FAIR")).toEqual(playfairSquare("PLAYFAIR"));
  });
});

describe("playfair preparation", () => {
  it("splits a doubled E with X and pads the single final E with X", () => {
    expect(playfairPrepare("TREE")).toEqual(["TR", "EX", "EX"]);
  });

  it("splits each doubled letter in a word", () => {
    expect(playfairPrepare("BALLOON")).toEqual(["BA", "LX", "LO", "ON"]);
  });

  it("splits a doubled X with Q", () => {
    expect(playfairPrepare("XXB")).toEqual(["XQ", "XB"]);
  });

  it("writes J as I, so a text with J matches the text with I", () => {
    expect(playfairPrepare("JAM")).toEqual(["IA", "MX"]);
    expect(playfairPrepare("JAM")).toEqual(playfairPrepare("IAM"));
  });

  it("pads an odd-length text by appending X to the last digram", () => {
    expect(playfairPrepare("ABC")).toEqual(["AB", "CX"]);
  });

  it("pads a final X with Q, so the padding never repeats the letter", () => {
    expect(playfairPrepare("ABX")).toEqual(["AB", "XQ"]);
  });

  it("drops characters other than letters before preparing", () => {
    expect(playfairPrepare("hide the gold")).toEqual(
      playfairPrepare("HIDETHEGOLD"),
    );
  });

  it("never writes a digram with two equal letters", () => {
    const samples = [
      "AAAA",
      "XXXXX",
      "QQ",
      "XXQ",
      "ZZZZ",
      "JJJJ",
      "XXX",
      PUBLISHED_PLAIN,
    ];
    for (const sample of samples) {
      for (const digram of playfairPrepare(sample)) {
        expect(digram[0]).not.toBe(digram[1]);
      }
    }
  });
});

describe("playfair digram rule", () => {
  const square = playfairSquare("PLAYFAIR");

  it("moves each letter one place right when both share a row", () => {
    expect(playfairPairRule(square, "PL", true)).toBe("LA");
    expect(playfairPairRule(square, "LA", false)).toBe("PL");
  });

  it("moves each letter one place down when both share a column", () => {
    expect(playfairPairRule(square, "PE", true)).toBe("IN");
    expect(playfairPairRule(square, "IN", false)).toBe("PE");
  });

  it("swaps columns for a rectangle", () => {
    expect(playfairPairRule(square, "AR", true)).toBe("LB");
    expect(playfairPairRule(square, "LB", false)).toBe("AR");
  });

  it("reverses every ordered pair of different letters", () => {
    for (const a of square) {
      for (const b of square) {
        if (a === b) continue;
        const pair = a + b;
        const out = playfairPairRule(square, pair, true);
        expect(out[0]).not.toBe(out[1]);
        expect(playfairPairRule(square, out, false)).toBe(pair);
      }
    }
  });
});

describe("playfair encrypt and decrypt", () => {
  it("encrypts the published plaintext to the published ciphertext", () => {
    expect(playfairEncrypt(PUBLISHED_PLAIN, PUBLISHED_KEY)).toBe(
      PUBLISHED_CIPHER,
    );
  });

  it("decrypts the published ciphertext to the prepared plaintext", () => {
    expect(playfairDecrypt(PUBLISHED_CIPHER, PUBLISHED_KEY)).toBe(
      PUBLISHED_PREPARED,
    );
  });

  it("returns empty text for empty input and raises no error", () => {
    expect(playfairEncrypt("", PUBLISHED_KEY)).toBe("");
  });

  it("returns empty text for a text with only digits and raises no error", () => {
    expect(playfairEncrypt("1234 56!", PUBLISHED_KEY)).toBe("");
  });

  it("refuses ciphertext with an odd number of letters", () => {
    expect(() => playfairDecrypt("ABC", PUBLISHED_KEY)).toThrow(
      "Ciphertext needs an even number of letters.",
    );
  });
});

describe("playfair letter count", () => {
  it("counts A to Z letters and does not count digits, spaces or accented letters", () => {
    // J, j, a and z count; the accented e, the digit 9 and the spaces do not.
    expect(playfairLetterCount("Jé 9 jaz")).toBe(4);
  });

  it("counts a lower-case j as one letter, written as I", () => {
    expect(playfairLetterCount("j")).toBe(1);
    expect(playfairPrepare("j")).toEqual(playfairPrepare("i"));
  });

  it("counts the 25 letters of the published plaintext", () => {
    expect(playfairLetterCount(PUBLISHED_PLAIN)).toBe(25);
  });
});

describe("playfair worked step words (fix 04-41)", () => {
  it("shows the worked pair as words with spaces, not as run-together maths", () => {
    const trace = buildPlayfairTrace({
      text: "IT IS RECTANGLE",
      keyword: "PLAYFAIR",
    });
    const pair = trace.find("enc/p1");
    expect(pair).toBeGreaterThan(0);
    const worked = trace.at(pair).formula?.worked ?? "";
    expect(worked.startsWith("\\text{")).toBe(true);
    const words = worked.slice("\\text{".length, -1);
    expect(words).toContain(" is ");
    expect(words).not.toMatch(/^\S+$/);
    expect(words).toMatch(/^[A-Z]{2} is [A-Za-z ]+: [A-Z]{2}$/);
  });
});
