import { describe, expect, it } from "vitest";
import {
  COLUMN_WIDTH_MAX,
  COLUMN_WIDTH_MIN,
  ColumnarError,
  columnarDecrypt,
  columnarEncrypt,
  columnarGrid,
  columnarOrderFromKeyword,
} from "../../app/engine/columnar";

const PLAIN = "WEAREDISCOVEREDFLEEATONCE";
const KEYWORD = "ZEBRAS";
const COLUMNAR_CIPHER = "EVLNACDTESEAROFODEECWIREE";

function sortedCounts(text: string): string {
  return Array.from(text).sort().join("");
}

describe("column width limits", () => {
  it("publishes the column width range as 2 to 12", () => {
    expect(COLUMN_WIDTH_MIN).toBe(2);
    expect(COLUMN_WIDTH_MAX).toBe(12);
  });
});

describe("keyword order", () => {
  it("orders TOTAL as [3, 4, 1, 0, 2]", () => {
    expect(columnarOrderFromKeyword("TOTAL")).toEqual([3, 4, 1, 0, 2]);
  });

  it("reads the left T before the right T when a keyword letter repeats", () => {
    const order = columnarOrderFromKeyword("TOTAL");
    expect(order.indexOf(0)).toBeLessThan(order.indexOf(2));
  });

  it("orders ZEBRAS as [4, 2, 1, 3, 5, 0]", () => {
    expect(columnarOrderFromKeyword(KEYWORD)).toEqual([4, 2, 1, 3, 5, 0]);
  });

  it("accepts a lower case keyword and orders it the same way", () => {
    expect(columnarOrderFromKeyword("zebras")).toEqual([4, 2, 1, 3, 5, 0]);
  });
});

describe("columnarEncrypt and columnarDecrypt, published vector", () => {
  it("encrypts the plaintext with ZEBRAS to the published ciphertext", () => {
    expect(columnarEncrypt(PLAIN, KEYWORD)).toBe(COLUMNAR_CIPHER);
  });

  it("decrypts the published ciphertext back to the plaintext", () => {
    expect(columnarDecrypt(COLUMNAR_CIPHER, KEYWORD)).toBe(PLAIN);
  });

  it("returns empty text as an empty string", () => {
    expect(columnarEncrypt("", KEYWORD)).toBe("");
    expect(columnarDecrypt("", KEYWORD)).toBe("");
  });
});

describe("keyword refusals", () => {
  it("refuses a 1 letter keyword with a ColumnarError and no output", () => {
    expect(() => columnarEncrypt(PLAIN, "A")).toThrow(ColumnarError);
    expect(() => columnarDecrypt(COLUMNAR_CIPHER, "A")).toThrow(ColumnarError);
  });

  it("refuses a 13 letter keyword with the width message", () => {
    expect(() => columnarEncrypt(PLAIN, "ABCDEFGHIJKLM")).toThrow(
      "Enter a whole number from 2 to 12.",
    );
  });

  it("accepts keywords of 2 and 12 letters", () => {
    expect(() => columnarEncrypt(PLAIN, "AB")).not.toThrow();
    expect(() => columnarEncrypt(PLAIN, "ABCDEFGHIJKL")).not.toThrow();
  });

  it("refuses a keyword with a digit", () => {
    expect(() => columnarEncrypt(PLAIN, "ZEB1AS")).toThrow(
      "Use letters only.",
    );
  });

  it("refuses a keyword with a space", () => {
    expect(() => columnarOrderFromKeyword("ZE BRA")).toThrow(
      "Use letters only.",
    );
  });
});

describe("short final row", () => {
  it("leaves the missing cells of the last row empty and adds no filler letter", () => {
    const grid = columnarGrid(PLAIN, KEYWORD);
    expect(grid).toHaveLength(5);
    expect(grid[4]).toEqual(["E", null, null, null, null, null]);
  });

  it("makes the first column one letter longer than the others, not padded", () => {
    const grid = columnarGrid(PLAIN, KEYWORD);
    const counts = [0, 1, 2, 3, 4, 5].map(
      (col) => grid.filter((row) => row[col] !== null).length,
    );
    expect(counts).toEqual([5, 4, 4, 4, 4, 4]);
  });

  it("keeps the letter counts of the output equal to the input", () => {
    expect(sortedCounts(columnarEncrypt(PLAIN, KEYWORD))).toBe(
      sortedCounts(PLAIN),
    );
  });

  it("returns a grid of rows the keyword width", () => {
    for (const row of columnarGrid(PLAIN, KEYWORD)) {
      expect(row).toHaveLength(KEYWORD.length);
    }
  });
});

describe("columnar grid cells", () => {
  it("places the first row under the keyword letters in order", () => {
    const grid = columnarGrid(PLAIN, KEYWORD);
    expect(grid[0]).toEqual(["W", "E", "A", "R", "E", "D"]);
    expect(grid[1]).toEqual(["I", "S", "C", "O", "V", "E"]);
  });
});
