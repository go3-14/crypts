import { describe, expect, it } from "vitest";
import {
  measureStatistics,
  type Measurements,
  STATISTIC_NAMES,
} from "../../app/lab/identify/statistics";
import {
  FAMILY_NAMES,
  rankFamilies,
  rankFamilyCore,
  SHORT_TEXT_LIMIT,
  TIE_BAND_MAX,
  TIE_BAND_MIN,
  guardProfiles,
  type FamilyProfile,
} from "../../app/lab/identify/rank";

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

const PROFILE_LENGTHS = [50, 100, 200, 400, 1000];

// A range that no measurement falls inside.
const NARROW = { lo: 1e6, hi: 1e6 + 1, med: 1e6, iqr: 1 };

// A range that every finite measurement falls inside, with the given median and IQR.
function wide(med: number, iqr = 1) {
  return { lo: -1e9, hi: 1e9, med, iqr };
}

type Range = { lo: number; hi: number; med: number; iqr: number };
type LengthRanges = Record<(typeof STATISTIC_NAMES)[number], Range>;

// Builds a synthetic profile set. The range for each family is chosen by rangeFor.
function buildProfile(rangeFor: (family: string) => Range): FamilyProfile {
  const families: Record<string, Record<string, LengthRanges>> = {};
  for (const family of FAMILY_NAMES) {
    families[family] = {};
    for (const length of PROFILE_LENGTHS) {
      const perStat = {} as LengthRanges;
      for (const stat of STATISTIC_NAMES) {
        perStat[stat] = rangeFor(family);
      }
      families[family][String(length)] = perStat;
    }
  }
  return { lengths: PROFILE_LENGTHS, families };
}

// Deterministic pseudo-random letters, so the tests need no random source.
function pseudoLetters(n: number, seed: number): number[] {
  let state = seed >>> 0;
  const values: number[] = [];
  for (let i = 0; i < n; i++) {
    state = (state * 1664525 + 1013904223) >>> 0;
    values.push(Math.floor((state / 4294967296) * 26));
  }
  return values;
}

function measuredFrom(n: number, seed = 7): Measurements {
  return measureStatistics(pseudoLetters(n, seed));
}

describe("identification ranking", () => {
  it("names the nine families in the research order and the band limits", () => {
    expect([...FAMILY_NAMES]).toEqual([
      "English",
      "Monoalphabetic",
      "Transposition",
      "Vigenere",
      "Autokey",
      "Enigma",
      "Playfair",
      "Hill2",
      "Hill3",
    ]);
    expect(SHORT_TEXT_LIMIT).toBe(200);
    expect(TIE_BAND_MIN).toBe(200);
    expect(TIE_BAND_MAX).toBe(400);
  });

  it("returns too-short with no family list for a 199 letter text", () => {
    const profile = buildProfile(() => wide(0));
    const result = rankFamilies(measuredFrom(199), 199, profile);
    expect(result).toEqual({ status: "too-short" });
    expect("candidates" in result).toBe(false);
  });

  it("ranks a family first with inside 9 when its ranges contain every statistic", () => {
    const profile = buildProfile((family) =>
      family === "English" ? wide(0) : NARROW,
    );
    const result = rankFamilies(measuredFrom(200), 200, profile);
    expect(result.status).toBe("ranked");
    if (result.status !== "ranked") return;
    expect(result.candidates[0]?.family).toBe("English");
    expect(result.candidates[0]?.inside).toBe(9);
  });

  it("orders two families with the same inside count by the smaller distance to the median", () => {
    const profile = buildProfile((family) => {
      if (family === "Monoalphabetic") return wide(0, 1);
      if (family === "Vigenere") return wide(10000, 1);
      return NARROW;
    });
    const result = rankFamilyCore(measuredFrom(200), 200, profile);
    expect(result[0]?.family).toBe("Monoalphabetic");
    expect(result[1]?.family).toBe("Vigenere");
    expect(result[0]?.inside).toBe(9);
    expect(result[1]?.inside).toBe(9);
    expect(result[0]?.distance).toBeLessThan(result[1]?.distance ?? 0);
  });

  it("gives each candidate a family, inside count, distance and nine fits in statistic order", () => {
    const profile = buildProfile(() => wide(0));
    const result = rankFamilyCore(measuredFrom(200), 200, profile);
    expect(result).toHaveLength(FAMILY_NAMES.length);
    for (const candidate of result) {
      expect(FAMILY_NAMES).toContain(candidate.family);
      expect(typeof candidate.inside).toBe("number");
      expect(typeof candidate.distance).toBe("number");
      expect(candidate.fits).toHaveLength(STATISTIC_NAMES.length);
      expect(candidate.fits.every((fit) => typeof fit === "boolean")).toBe(
        true,
      );
      expect(candidate.fits.filter(Boolean)).toHaveLength(candidate.inside);
    }
  });

  it("uses the nearest profile length at or below the text length and reports it", () => {
    const profile = buildProfile(() => NARROW);
    const m = measuredFrom(200);
    const used = (textLength: number) => {
      const result = rankFamilies(m, textLength, profile);
      return result.status === "ranked" ? result.lengthUsed : null;
    };
    expect(used(200)).toBe(200);
    expect(used(399)).toBe(200);
    expect(used(400)).toBe(400);
    expect(used(999)).toBe(400);
    expect(used(1000)).toBe(1000);
    expect(used(5000)).toBe(1000);
  });

  it("ranks 50 and 100 letter texts through rankFamilyCore without the short-text guard", () => {
    const profile = buildProfile(() => NARROW);
    const candidates = rankFamilyCore(measuredFrom(50), 50, profile);
    expect(candidates).toHaveLength(FAMILY_NAMES.length);
  });
});

describe("profile guard", () => {
  it("accepts a complete profile set", () => {
    expect(guardProfiles(buildProfile(() => NARROW))).toEqual({ ok: true });
  });

  it("refuses a profile with a NaN median before any ranking, naming the first bad path", () => {
    const profile = buildProfile((family) =>
      family === "Enigma" ? { ...NARROW, med: Number.NaN } : NARROW,
    );
    const result = rankFamilies(measuredFrom(200), 200, profile);
    expect(result).toEqual({
      status: "profile-invalid",
      path: "families.Enigma.50.ioc.med",
    });
  });

  it("refuses a profile that is missing the Hill3 family", () => {
    const profile = buildProfile(() => NARROW);
    const families = { ...profile.families };
    delete families.Hill3;
    const result = rankFamilies(measuredFrom(200), 200, {
      lengths: profile.lengths,
      families,
    });
    expect(result).toEqual({
      status: "profile-invalid",
      path: "families.Hill3",
    });
  });
});
