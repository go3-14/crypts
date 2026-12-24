// Counting helpers for the text lab and the search. The expected counts are worked out by hand.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  digramCounts,
  letterValues,
  QUADGRAM_TABLE_SIZE,
  quadgramScore,
  topNgrams,
  trigramCounts,
} from "../../app/analysis/ngram";

const letter = (ch: string): number => ch.charCodeAt(0) - 65;

function cell(matrix: number[][], a: string, b: string): number {
  return matrix[letter(a)]?.[letter(b)] ?? 0;
}

function total(matrix: number[][]): number {
  return matrix.reduce(
    (sum, row) => sum + row.reduce((rowSum, c) => rowSum + c, 0),
    0,
  );
}

describe("digramCounts", () => {
  it("counts each consecutive pair of letters in THETHE", () => {
    // Pairs: TH, HE, ET, TH, HE. So TH 2, HE 2, ET 1 and five pairs in all.
    const m = digramCounts("THETHE");
    expect(cell(m, "T", "H")).toBe(2);
    expect(cell(m, "H", "E")).toBe(2);
    expect(cell(m, "E", "T")).toBe(1);
    expect(cell(m, "H", "T")).toBe(0);
    expect(total(m)).toBe(5);
  });

  it("is a 26 by 26 matrix", () => {
    const m = digramCounts("ABC");
    expect(m).toHaveLength(26);
    for (const row of m) {
      expect(row).toHaveLength(26);
    }
  });

  it("pairs letters across a removed space, as the bigram table does", () => {
    // Letters are A and B, so the one pair is AB.
    const m = digramCounts("A B");
    expect(cell(m, "A", "B")).toBe(1);
    expect(total(m)).toBe(1);
  });

  it("gives the same counts for lower case and upper case input", () => {
    expect(digramCounts("the")).toEqual(digramCounts("THE"));
  });

  it("adds no count for an accented letter", () => {
    expect(total(digramCounts("é"))).toBe(0);
    expect(digramCounts("café")).toEqual(digramCounts("caf"));
  });

  it("returns an empty matrix for fewer than two letters", () => {
    expect(total(digramCounts("A"))).toBe(0);
    expect(total(digramCounts(""))).toBe(0);
    expect(total(digramCounts(" ,! "))).toBe(0);
  });
});

describe("trigramCounts", () => {
  it("counts each run of three letters in THETHE", () => {
    // Windows: THE, HET, ETH, THE. So THE 2, HET 1, ETH 1.
    const t = trigramCounts("THETHE");
    expect(t.get("THE")).toBe(2);
    expect(t.get("HET")).toBe(1);
    expect(t.get("ETH")).toBe(1);
    expect(t.size).toBe(3);
  });

  it("counts windows after dropping other characters, and folds case", () => {
    // Letters are ABAB, so the windows are ABA and BAB.
    const t = trigramCounts("ab, Ab!");
    expect(t.get("ABA")).toBe(1);
    expect(t.get("BAB")).toBe(1);
    expect(t.size).toBe(2);
    expect(trigramCounts("café")).toEqual(trigramCounts("caf"));
  });

  it("returns an empty map for fewer than three letters", () => {
    expect(trigramCounts("AB").size).toBe(0);
    expect(trigramCounts("").size).toBe(0);
  });
});

describe("topNgrams", () => {
  it("returns the requested number in descending order, ties broken alphabetically", () => {
    const counts = new Map([
      ["THE", 5],
      ["AND", 5],
      ["ING", 2],
      ["ZZZ", 1],
    ]);
    expect(topNgrams(counts, 3)).toEqual([
      { ngram: "AND", count: 5 },
      { ngram: "THE", count: 5 },
      { ngram: "ING", count: 2 },
    ]);
  });

  it("returns every entry when asked for more than there are", () => {
    const counts = new Map([
      ["THE", 5],
      ["ZZZ", 1],
    ]);
    expect(topNgrams(counts, 10)).toHaveLength(2);
    expect(topNgrams(new Map(), 3)).toEqual([]);
  });
});

describe("letterValues and quadgramScore", () => {
  it("maps A to Z to 0 to 25 after case folding and drops everything else", () => {
    expect(letterValues("aZ, é9")).toEqual([0, 25]);
  });

  it("returns null for fewer than four letters, because no window exists", () => {
    const table = new Float64Array(QUADGRAM_TABLE_SIZE);
    expect(quadgramScore("ABC", table)).toBeNull();
    expect(quadgramScore("", table)).toBeNull();
  });

  it("sums the table over every window of four letters", () => {
    // A table that is 1 for ABCD and 2 for BCDE, and 0 elsewhere. The text ABCDE has two windows.
    const table = new Float64Array(QUADGRAM_TABLE_SIZE);
    const index = (s: string) =>
      s.split("").reduce((acc, ch) => acc * 26 + letter(ch), 0);
    table[index("ABCD")] = 1;
    table[index("BCDE")] = 2;
    expect(quadgramScore("ABCDE", table)).toBe(3);
  });
});

describe("engine boundary", () => {
  it("imports nothing from the UI, the algorithms or React", () => {
    const source = readFileSync(
      fileURLToPath(new URL("../../app/analysis/ngram.ts", import.meta.url)),
      "utf8",
    );
    expect(source).not.toMatch(/from\s+["'](react|react-dom|react-router)/);
    expect(source).not.toMatch(/app\/ui|app\/algorithms|\.\.\/ui\//);
  });
});
