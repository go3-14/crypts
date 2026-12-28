import { describe, expect, it } from "vitest";
import {
  RAIL_MAX,
  RAIL_MIN,
  RailCountError,
  railDecrypt,
  railEncrypt,
  railGrid,
} from "../../app/engine/railfence";

const PLAIN = "WEAREDISCOVEREDFLEEATONCE";
const RAIL_CIPHER = "WECRLTEERDSOEEFEAOCAIVDEN";

function sortedCounts(text: string): string {
  return Array.from(text).sort().join("");
}

describe("rail count limits", () => {
  it("publishes the rail count range as 2 to 10", () => {
    expect(RAIL_MIN).toBe(2);
    expect(RAIL_MAX).toBe(10);
  });
});

describe("railEncrypt and railDecrypt, published vector", () => {
  it("encrypts the plaintext with 3 rails to the published ciphertext", () => {
    expect(railEncrypt(PLAIN, 3)).toBe(RAIL_CIPHER);
  });

  it("decrypts the published ciphertext back to the plaintext", () => {
    expect(railDecrypt(RAIL_CIPHER, 3)).toBe(PLAIN);
  });

  it("returns empty text as an empty string", () => {
    expect(railEncrypt("", 3)).toBe("");
    expect(railDecrypt("", 3)).toBe("");
  });
});

describe("rail count refusals", () => {
  it("refuses a rail count of 1 with a RailCountError and no output", () => {
    expect(() => railEncrypt(PLAIN, 1)).toThrow(RailCountError);
    expect(() => railDecrypt(RAIL_CIPHER, 1)).toThrow(RailCountError);
  });

  it("refuses a rail count of 11 with the UI message", () => {
    expect(() => railEncrypt(PLAIN, 11)).toThrow(
      "Enter a whole number from 2 to 10.",
    );
  });

  it("refuses a fractional rail count", () => {
    expect(() => railGrid(PLAIN, 2.5)).toThrow(RailCountError);
  });

  it("refuses NaN as a rail count", () => {
    expect(() => railGrid(PLAIN, Number.NaN)).toThrow(RailCountError);
  });

  it("accepts the smallest and largest rail counts", () => {
    expect(railDecrypt(railEncrypt(PLAIN, RAIL_MIN), RAIL_MIN)).toBe(PLAIN);
    expect(railDecrypt(railEncrypt(PLAIN, RAIL_MAX), RAIL_MAX)).toBe(PLAIN);
  });
});

describe("rails at least as many as the letters", () => {
  it("returns the input unchanged when the rail count is 10 and the text is 8 letters", () => {
    expect(railEncrypt("ABCDEFGH", 10)).toBe("ABCDEFGH");
    expect(railDecrypt("ABCDEFGH", 10)).toBe("ABCDEFGH");
  });

  it("returns the input unchanged when the rail count equals the text length", () => {
    expect(railEncrypt("ABCDE", 5)).toBe("ABCDE");
  });

  it("refuses a count of 30 even for a short text, because the range is 2 to 10", () => {
    expect(() => railEncrypt(PLAIN, 30)).toThrow(RailCountError);
  });
});

describe("letter counts are kept", () => {
  it.each([2, 3, 4, 5, 6, 7, 8, 9, 10])(
    "keeps the sorted letter counts with %i rails",
    (rails) => {
      const out = railEncrypt(PLAIN, rails);
      expect(sortedCounts(out)).toBe(sortedCounts(PLAIN));
      expect(railDecrypt(out, rails)).toBe(PLAIN);
    },
  );
});

describe("railGrid", () => {
  it("returns exactly as many rows as there are rails", () => {
    expect(railGrid(PLAIN, 3)).toHaveLength(3);
    expect(railGrid(PLAIN, 7)).toHaveLength(7);
  });

  it("puts each letter on its zigzag rail and leaves other cells null", () => {
    const grid = railGrid("ABCDEF", 3);
    expect(grid[0]).toEqual(["A", null, null, null, "E", null]);
    expect(grid[1]).toEqual([null, "B", null, "D", null, "F"]);
    expect(grid[2]).toEqual([null, null, "C", null, null, null]);
  });

  it("reads back to the same text when the cells are read in column order", () => {
    const grid = railGrid(PLAIN, 4);
    const width = PLAIN.length;
    let out = "";
    for (let col = 0; col < width; col += 1) {
      for (const row of grid) {
        const cell = row[col];
        if (cell !== null && cell !== undefined) out += cell;
      }
    }
    expect(out).toBe(PLAIN);
  });
});
