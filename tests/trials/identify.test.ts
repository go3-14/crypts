// Re-ranks the committed test samples with the shipped ranking and tie rule, and checks the committed
// accuracy and confusion files against the result. The samples were measured by scripts/measure-identify.mjs.
// This test generates no sample and reads no corpus.
import { describe, expect, it } from "vitest";
import accuracy from "../../app/lab/identify/accuracy.json";
import confusion from "../../app/lab/identify/confusion.json";
import profiles from "../../app/lab/identify/profiles.json";
import samplesFile from "../../app/lab/identify/test-samples.json";
import {
  FAMILY_NAMES,
  guardProfiles,
  rankFamilies,
  rankFamilyCore,
  SHORT_TEXT_LIMIT,
  type FamilyName,
  type FamilyProfile,
} from "../../app/lab/identify/rank";
import {
  STATISTIC_NAMES,
  type Measurements,
} from "../../app/lab/identify/statistics";
import {
  applyTieRule,
  TIE_RULE_NAME,
  TIE_TOL,
} from "../../app/lab/identify/tieRule";

interface TestSample {
  readonly family: FamilyName;
  readonly length: number;
  readonly t: number;
  readonly stats: Measurements;
}

const samples = samplesFile.samples as unknown as readonly TestSample[];
const profileSet = profiles as unknown as FamilyProfile;
const LENGTHS = [50, 100, 200, 400, 1000];

// The shipped ranking for one sample: the report at 200 letters and above, and the core ranking below it.
function rankOne(sample: TestSample): {
  ranked: readonly { family: FamilyName }[];
  reported: readonly FamilyName[] | null;
} {
  if (sample.length < SHORT_TEXT_LIMIT) {
    return {
      ranked: rankFamilyCore(sample.stats, sample.length, profileSet),
      reported: null,
    };
  }
  const result = rankFamilies(sample.stats, sample.length, profileSet);
  if (result.status !== "ranked") {
    throw new Error(`${sample.family} at ${sample.length}: ${result.status}`);
  }
  return {
    ranked: result.candidates,
    reported: applyTieRule(result.candidates, result.lengthUsed),
  };
}

describe("committed identification data", () => {
  it("passes the profile guard", () => {
    expect(guardProfiles(profileSet)).toEqual({ ok: true });
  });

  it("names the tie rule that the accuracy file was scored with", () => {
    expect(accuracy.tieRule).toBe(TIE_RULE_NAME);
    expect(accuracy.tieTol).toBe(TIE_TOL);
  });

  it("holds 100 samples for each family at each length, with all nine statistics", () => {
    expect(samples).toHaveLength(FAMILY_NAMES.length * LENGTHS.length * 100);
    for (const sample of samples) {
      expect(FAMILY_NAMES).toContain(sample.family);
      expect(LENGTHS).toContain(sample.length);
      expect(Object.keys(sample.stats)).toEqual([...STATISTIC_NAMES]);
    }
    for (const length of LENGTHS) {
      const atLength = samples.filter((s) => s.length === length);
      expect(atLength).toHaveLength(FAMILY_NAMES.length * 100);
    }
  });

  it("gives too-short for every text under 200 letters, and the page never ranks them", () => {
    for (const sample of samples.filter((s) => s.length < SHORT_TEXT_LIMIT)) {
      expect(rankFamilies(sample.stats, sample.length, profileSet).status).toBe(
        "too-short",
      );
    }
  });

  it("marks the rows below 200 letters, and only those, as below the page limit", () => {
    for (const row of accuracy.byLength) {
      expect(row.belowPageLimit).toBe(row.length < SHORT_TEXT_LIMIT);
      expect(row.tie === undefined).toBe(row.length < SHORT_TEXT_LIMIT);
    }
  });
});

describe("re-ranking reproduces the committed accuracy", () => {
  it.each(accuracy.byLength.map((row) => [row.length, row] as const))(
    "length %i matches accuracy.json exactly",
    (length, row) => {
      const atLength = samples.filter((s) => s.length === length);
      let top1 = 0;
      let top2 = 0;
      let reportedTrue = 0;
      let twoFamilyReports = 0;
      let creditHalves = 0;
      for (const sample of atLength) {
        const { ranked, reported } = rankOne(sample);
        if (ranked[0]?.family === sample.family) top1++;
        if (ranked.slice(0, 2).some((c) => c.family === sample.family)) top2++;
        if (reported !== null) {
          if (reported.length === 2) twoFamilyReports++;
          if (reported.includes(sample.family)) {
            reportedTrue++;
            creditHalves += reported.length === 1 ? 2 : 1;
          }
        }
      }
      expect(row.samples).toBe(atLength.length);
      expect(row.top1).toBe(top1);
      expect(row.top2).toBe(top2);
      expect(row.top1Rate).toBe(top1 / atLength.length);
      expect(row.top2Rate).toBe(top2 / atLength.length);
      if (row.tie !== undefined) {
        expect(row.tie.reportedTrue).toBe(reportedTrue);
        expect(row.tie.twoFamilyReports).toBe(twoFamilyReports);
        expect(row.tie.expectedCreditHalves).toBe(creditHalves);
      }
    },
  );

  it("reproduces the committed confusion counts at every length", () => {
    for (const entry of confusion.byLength) {
      const atLength = samples.filter((s) => s.length === entry.length);
      const counts = FAMILY_NAMES.map(() => FAMILY_NAMES.map(() => 0));
      for (const sample of atLength) {
        const { ranked } = rankOne(sample);
        const top = ranked[0];
        if (top === undefined) throw new Error("empty ranking");
        counts[FAMILY_NAMES.indexOf(sample.family)]![
          FAMILY_NAMES.indexOf(top.family)
        ]! += 1;
      }
      expect(entry.counts).toEqual(counts);
    }
  });
});
