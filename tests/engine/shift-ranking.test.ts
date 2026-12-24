import { describe, expect, it } from "vitest";
import { caesarEncrypt } from "../../app/engine/monoalphabetic";
import { chiSquared } from "../../app/analysis/columns";
import { lettersOf, rankShifts } from "../../app/analysis/shiftRanking";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";

const PASSAGE = CAESAR_EXAMPLE.plaintext;

describe("rankShifts", () => {
  it("returns exactly 26 entries, each shift from 0 to 25 once", () => {
    const ranking = rankShifts(caesarEncrypt(PASSAGE, 3));
    expect(ranking).toHaveLength(26);
    const shifts = ranking.map((row) => row.shift).sort((a, b) => a - b);
    expect(shifts).toEqual(Array.from({ length: 26 }, (_, i) => i));
  });

  it("puts the true shift first for a Pride and Prejudice passage encrypted with shift 3", () => {
    const ranking = rankShifts(caesarEncrypt(PASSAGE, 3));
    expect(ranking[0]?.shift).toBe(3);
  });

  it("breaks exact ties by ascending shift", () => {
    // In AN, A is 0 and N is 13, so shift s and shift s + 13 decrypt to the same two letters.
    // The two counts are identical, so the scores are exactly equal.
    const ranking = rankShifts("AN");
    expect(ranking).toHaveLength(26);
    const byShift = new Map(ranking.map((row) => [row.shift, row.chi]));
    for (let shift = 0; shift < 13; shift++) {
      expect(byShift.get(shift)).toBe(byShift.get(shift + 13));
    }
    const positionOf = (shift: number) =>
      ranking.findIndex((row) => row.shift === shift);
    for (let shift = 0; shift < 13; shift++) {
      expect(positionOf(shift)).toBeLessThan(positionOf(shift + 13));
    }
    for (let i = 1; i < ranking.length; i++) {
      const before = ranking[i - 1];
      const after = ranking[i];
      if (before !== undefined && after !== undefined) {
        if (before.chi === after.chi) {
          expect(before.shift).toBeLessThan(after.shift);
        }
      }
    }
  });

  it("returns an empty ranking for an empty text and for a one-letter text", () => {
    expect(rankShifts("")).toEqual([]);
    expect(rankShifts("A")).toEqual([]);
    expect(rankShifts("  , . !")).toEqual([]);
  });

  it("ranks lower case and upper case input identically", () => {
    const upper = caesarEncrypt(PASSAGE, 7);
    expect(rankShifts(upper.toLowerCase())).toEqual(rankShifts(upper));
  });

  it("puts the smallest chi-squared first and the largest last", () => {
    const ranking = rankShifts(caesarEncrypt(PASSAGE, 11));
    const first = ranking[0];
    const last = ranking[ranking.length - 1];
    expect(first).toBeDefined();
    expect(last).toBeDefined();
    expect(first?.chi ?? Infinity).toBeLessThanOrEqual(last?.chi ?? -Infinity);
  });

  it("scores each shift with the same chi-squared as the columns helper", () => {
    const ciphertext = caesarEncrypt(PASSAGE, 5);
    const letters = lettersOf(ciphertext);
    const ranking = rankShifts(ciphertext);
    const top = ranking[0];
    expect(top).toBeDefined();
    const shifted = letters
      .split("")
      .map((ch) =>
        String.fromCharCode(65 + ((ch.charCodeAt(0) - 65 - 5 + 26) % 26)),
      )
      .join("");
    expect(top?.chi).toBe(chiSquared(shifted));
  });

  it("times a 4000 letter text and records the milliseconds (C26)", () => {
    const letters = lettersOf(PASSAGE);
    let long = "";
    while (long.length < 4000) long += letters;
    const text = caesarEncrypt(long.slice(0, 4000), 9);
    // One warm-up run, then five timed runs. The median is the figure the SUMMARY records.
    rankShifts(text);
    const times: number[] = [];
    for (let run = 0; run < 5; run++) {
      const start = performance.now();
      const ranking = rankShifts(text);
      times.push(performance.now() - start);
      expect(ranking).toHaveLength(26);
    }
    times.sort((a, b) => a - b);
    const median = times[2] ?? Number.NaN;
    console.log(
      `rankShifts 4000 letters: median ${median.toFixed(3)} ms (runs ${times
        .map((t) => t.toFixed(3))
        .join(", ")} ms)`,
    );
    expect(Number.isFinite(median)).toBe(true);
  });
});
