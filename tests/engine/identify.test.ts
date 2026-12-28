import { describe, expect, it } from "vitest";
import {
  measureStatistics,
  STATISTIC_NAMES,
} from "../../app/lab/identify/statistics";

// A passage of about 1000 letters from the opening chapter of Pride and Prejudice (public domain).
// It is a literal so that the test needs no corpus file.
const ENGLISH_PASSAGE = `It is a truth universally acknowledged, that a single man in possession of a good fortune, must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered the rightful property of some one or other of their daughters. "My dear Mr. Bennet," said his lady to him one day, "have you heard that Netherfield Park is let at last?" Mr. Bennet replied that he had not. "But it is," returned she; "for Mrs. Long has just been here, and she told me all about it." Mr. Bennet made no answer. "Do not you want to know who has taken it?" cried his wife, impatiently. "You want to tell me, and I have no objection to hearing it." This was invitation enough. "Why, my dear, you must know, Mrs. Long says that Netherfield is taken by a young man of large fortune from the north of England; that he came down on Monday in a chaise and four to see the place, and was so much delighted with it that he agreed with Mr. Morris immediately; that he is to take possession before Michaelmas, and some of his servants are to be in the house by the end of next week." "What is his name?" "Bingley." "Is he married or single?" "Oh, single, my dear, to be sure! A single man of large fortune; four or five thousand a year. What a fine thing for our girls!" "How so? how can it affect them?"`;

// Maps the letters of a text to the integers 0 to 25, as the page does before measuring.
function lettersOf(text: string): number[] {
  const values: number[] = [];
  for (const ch of text.toUpperCase()) {
    const code = ch.charCodeAt(0) - 65;
    if (code >= 0 && code < 26) {
      values.push(code);
    }
  }
  return values;
}

describe("identification statistics", () => {
  it("names the nine statistics in the research order", () => {
    expect([...STATISTIC_NAMES]).toEqual([
      "ioc",
      "peak",
      "chi2n",
      "sortedL1",
      "digPer",
      "blk2e",
      "blk2o",
      "dbl2e",
      "blk3",
    ]);
  });

  it("gives English prose an index of coincidence in the English band", () => {
    const m = measureStatistics(lettersOf(ENGLISH_PASSAGE));
    expect(m.ioc).not.toBeNull();
    expect(m.ioc as number).toBeGreaterThanOrEqual(0.06);
    expect(m.ioc as number).toBeLessThanOrEqual(0.072);
  });

  it("keeps the sorted letter spread of English prose small", () => {
    // Real 1000-letter prose measures 4 to 13 in this statistic (see the SUMMARY). The excerpt is 8.5.
    const m = measureStatistics(lettersOf(ENGLISH_PASSAGE));
    expect(m.sortedL1).not.toBeNull();
    expect(m.sortedL1 as number).toBeLessThan(10);
  });

  it("returns a number for ioc and null for the statistics that need 50 letters, on a 20 letter text", () => {
    const m = measureStatistics(lettersOf("ABCDEFGHIJKLMNOPQRST"));
    expect(typeof m.ioc).toBe("number");
    expect(m.peak).toBeNull();
    expect(m.chi2n).toBeNull();
    expect(m.sortedL1).toBeNull();
    expect(m.digPer).toBeNull();
    expect(m.blk2e).toBeNull();
    expect(m.blk2o).toBeNull();
    expect(m.dbl2e).toBeNull();
    expect(m.blk3).toBeNull();
  });

  it("returns only finite numbers or null, never NaN, and exactly the nine keys", () => {
    const m = measureStatistics(lettersOf(ENGLISH_PASSAGE));
    expect(Object.keys(m)).toEqual([...STATISTIC_NAMES]);
    for (const key of STATISTIC_NAMES) {
      const value = m[key];
      if (value !== null) {
        expect(Number.isFinite(value)).toBe(true);
      }
    }
  });
});
