// Ranks the nine cipher families from the statistics of a text. Pure functions, no DOM, no file reads.
//
// The score is the research ranking. For each family, at the length used, count the statistics whose
// value lies inside the family's 10th to 90th percentile range (the "inside" count). Then sort by that
// count, highest first, and break ties by the distance to the family median in inter-quartile units
// (smaller first). The profiles are a parameter, so the ranking can be tested before the committed
// profiles exist.
import {
  STATISTIC_NAMES,
  type Measurements,
  type StatisticName,
} from "./statistics";

// The family keys. The page shows them with its own copy.
export const FAMILY_NAMES = [
  "English",
  "Monoalphabetic",
  "Transposition",
  "Vigenere",
  "Autokey",
  "Enigma",
  "Playfair",
  "Hill2",
  "Hill3",
] as const;

export type FamilyName = (typeof FAMILY_NAMES)[number];

// The text lengths the profiles are measured at.
export const PROFILE_LENGTHS: readonly number[] = [50, 100, 200, 400, 1000];

// Texts under this many letters get no ranking (decision D-11).
export const SHORT_TEXT_LIMIT = 200;

// From this length to TIE_BAND_MAX, Autokey and Enigma are reported as a tie (decision 3, D-11).
export const TIE_BAND_MIN = 200;
export const TIE_BAND_MAX = 400;

// The range of one statistic for one family at one length.
export interface StatRange {
  readonly lo: number;
  readonly hi: number;
  readonly med: number;
  readonly iqr: number;
}

// The ranges of every statistic for one family at one length.
export type LengthProfile = Readonly<Record<StatisticName, StatRange>>;

// The committed profile set: the lengths, and for each family and each length (as a string key), the
// ranges of the nine statistics.
export interface FamilyProfile {
  readonly lengths: readonly number[];
  readonly families: Readonly<
    Record<string, Readonly<Record<string, LengthProfile>>>
  >;
}

export interface Candidate {
  readonly family: FamilyName;
  // How many of the nine statistics lie inside the family's range.
  readonly inside: number;
  // Distance to the family median, in inter-quartile units. A missing statistic adds 10.
  readonly distance: number;
  // One flag per statistic, in STATISTIC_NAMES order: true when the statistic lies inside the range.
  readonly fits: readonly boolean[];
}

export type ProfileGuard =
  { readonly ok: true } | { readonly ok: false; readonly path: string };

export type RankingResult =
  | { readonly status: "too-short" }
  | { readonly status: "profile-invalid"; readonly path: string }
  | {
      readonly status: "ranked";
      readonly lengthUsed: number;
      readonly candidates: readonly Candidate[];
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

// Refuses a profile set before any ranking: a missing family or length, a missing statistic, or a
// value that is not a finite number. An inter-quartile range must also be above zero. Returns the
// first failing path, so a bad committed file names its own fault.
export function guardProfiles(profiles: FamilyProfile): ProfileGuard {
  const lengths: unknown = profiles.lengths;
  if (
    !Array.isArray(lengths) ||
    lengths.length !== PROFILE_LENGTHS.length ||
    !PROFILE_LENGTHS.every((length) => lengths.includes(length))
  ) {
    return { ok: false, path: "lengths" };
  }
  if (!isRecord(profiles.families)) {
    return { ok: false, path: "families" };
  }
  const families: Record<string, unknown> = profiles.families;
  for (const family of FAMILY_NAMES) {
    const byLength = families[family];
    if (!isRecord(byLength)) {
      return { ok: false, path: `families.${family}` };
    }
    for (const length of PROFILE_LENGTHS) {
      const perStat = byLength[String(length)];
      const lengthPath = `families.${family}.${length}`;
      if (!isRecord(perStat)) {
        return { ok: false, path: lengthPath };
      }
      for (const stat of STATISTIC_NAMES) {
        const range = perStat[stat];
        const statPath = `${lengthPath}.${stat}`;
        if (!isRecord(range)) {
          return { ok: false, path: statPath };
        }
        for (const field of ["lo", "hi", "med", "iqr"] as const) {
          const value = range[field];
          if (typeof value !== "number" || !Number.isFinite(value)) {
            return { ok: false, path: `${statPath}.${field}` };
          }
        }
        if (!((range.iqr as number) > 0)) {
          return { ok: false, path: `${statPath}.iqr` };
        }
      }
    }
  }
  return { ok: true };
}

// The inside count, the distance and the fits of one family at one length.
function scoreFamily(
  measurements: Measurements,
  byStat: LengthProfile,
): { inside: number; distance: number; fits: boolean[] } {
  let inside = 0;
  let distance = 0;
  const fits: boolean[] = [];
  for (const stat of STATISTIC_NAMES) {
    const value = measurements[stat];
    const range = byStat[stat];
    const ok = value !== null && value >= range.lo && value <= range.hi;
    if (ok) {
      inside++;
    }
    fits.push(ok);
    distance += value === null ? 10 : Math.abs(value - range.med) / range.iqr;
  }
  return { inside, distance, fits };
}

// The nearest profile length at or below the text length. The text length is at least
// SHORT_TEXT_LIMIT here, and the profile set always holds 200, so a length is always found.
function nearestLengthAtOrBelow(
  textLength: number,
  lengths: readonly number[],
): number {
  let best = Math.min(...lengths);
  for (const length of lengths) {
    if (length <= textLength && length > best) {
      best = length;
    }
  }
  return best;
}

// The research score and sort at one length, with no short-text guard. The accuracy measurement uses
// it for the 50 and 100 letter rows, which the page does not show. The profiles must already be guarded.
export function rankFamilyCore(
  measurements: Measurements,
  lengthUsed: number,
  profiles: FamilyProfile,
): Candidate[] {
  const candidates: Candidate[] = FAMILY_NAMES.map((family) => {
    const byStat = profiles.families[family]?.[String(lengthUsed)];
    if (byStat === undefined) {
      throw new Error(`no profile for ${family} at length ${lengthUsed}`);
    }
    const { inside, distance, fits } = scoreFamily(measurements, byStat);
    return { family, inside, distance, fits };
  });
  candidates.sort((a, b) => b.inside - a.inside || a.distance - b.distance);
  return candidates;
}

// Ranks a text. A text under SHORT_TEXT_LIMIT letters gets too-short and no candidates (D-11). A
// malformed profile set gets profile-invalid before any ranking. The caller passes at most the
// analysis character limit (4000 characters); the page enforces that limit, not this function.
export function rankFamilies(
  measurements: Measurements,
  textLength: number,
  profiles: FamilyProfile,
): RankingResult {
  const guard = guardProfiles(profiles);
  if (!guard.ok) {
    return { status: "profile-invalid", path: guard.path };
  }
  if (textLength < SHORT_TEXT_LIMIT) {
    return { status: "too-short" };
  }
  const lengthUsed = nearestLengthAtOrBelow(textLength, profiles.lengths);
  return {
    status: "ranked",
    lengthUsed,
    candidates: rankFamilyCore(measurements, lengthUsed, profiles),
  };
}
