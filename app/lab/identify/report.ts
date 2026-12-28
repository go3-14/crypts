// The report on a ranking (plan 04-45, D-10 and D-11). Pure functions, no DOM, no file reads: the committed
// confusion and accuracy files are passed in, so the page and the tests read the same rules.
//
// Two kinds of tie. The fixed tie (D-11): from TIE_BAND_MIN to TIE_BAND_MAX letters, Autokey and Enigma are a
// tie whenever either of them ranks first. The closeness tie (D-10): the rule in tieRule.ts, applied to the
// two families ranked first at any measured length.
import { applyTieRule } from "./tieRule";
import {
  TIE_BAND_MAX,
  TIE_BAND_MIN,
  type Candidate,
  type FamilyName,
} from "./rank";
import { FAMILY_LABEL } from "./measureInfo";

// The committed confusion counts (confusion.json): rows are the true family, columns the top-1 family.
export interface ConfusionFile {
  readonly families: readonly string[];
  readonly byLength: readonly {
    readonly length: number;
    readonly counts: readonly (readonly number[])[];
  }[];
}

// The committed accuracy figures (accuracy.json): one row per measured length.
export interface AccuracyFile {
  readonly asOf: string;
  readonly byLength: readonly {
    readonly length: number;
    readonly top1Rate: number;
    readonly samples: number;
  }[];
}

export type TieReason = "band" | "closeness";

// The counts behind a closeness tie: x of nA true A texts were called B, and y of nB true B texts were called A.
export interface TieCounts {
  readonly length: number;
  readonly x: number;
  readonly nA: number;
  readonly y: number;
  readonly nB: number;
}

export interface TieReport {
  readonly first: FamilyName;
  readonly second: FamilyName;
  readonly reason: TieReason;
  // The distance gap between the two, in inter-quartile units. Null for the fixed tie when they are not both scored.
  readonly closeness: number | null;
  // The confusion counts at the length used, or null when the file has none for this pair and length.
  readonly confusion: TieCounts | null;
}

export type RankedEntry =
  | {
      readonly kind: "family";
      readonly rank: number;
      readonly candidate: Candidate;
    }
  | { readonly kind: "tie"; readonly rank: number; readonly tie: TieReport };

// The fixed tie covers these two families, in this order.
const BAND_FAMILIES: readonly [FamilyName, FamilyName] = ["Autokey", "Enigma"];

// True from TIE_BAND_MIN to TIE_BAND_MAX letters, both included (D-11).
export function inTieBand(textLength: number): boolean {
  return textLength >= TIE_BAND_MIN && textLength <= TIE_BAND_MAX;
}

function confusionCounts(
  confusion: ConfusionFile,
  length: number,
  a: FamilyName,
  b: FamilyName,
): TieCounts | null {
  const row = confusion.byLength.find((entry) => entry.length === length);
  if (row === undefined) {
    return null;
  }
  const ia = confusion.families.indexOf(a);
  const ib = confusion.families.indexOf(b);
  const rowA = row.counts[ia];
  const rowB = row.counts[ib];
  if (ia < 0 || ib < 0 || rowA === undefined || rowB === undefined) {
    return null;
  }
  return {
    length,
    x: rowA[ib] ?? 0,
    nA: rowA.reduce((sum, value) => sum + value, 0),
    y: rowB[ia] ?? 0,
    nB: rowB.reduce((sum, value) => sum + value, 0),
  };
}

function scoreOf(
  candidates: readonly Candidate[],
  family: FamilyName,
): Candidate | undefined {
  return candidates.find((candidate) => candidate.family === family);
}

// The tie for one ranking, or null. The fixed band tie wins where it applies. Otherwise the closeness rule
// decides the two families ranked first. The length used picks the confusion counts.
export function findTie(
  candidates: readonly Candidate[],
  textLength: number,
  lengthUsed: number,
  confusion: ConfusionFile,
): TieReport | null {
  const top = candidates[0];
  if (top === undefined) {
    return null;
  }
  if (
    inTieBand(textLength) &&
    (top.family === "Autokey" || top.family === "Enigma")
  ) {
    const [first, second] = BAND_FAMILIES;
    const a = scoreOf(candidates, first);
    const b = scoreOf(candidates, second);
    return {
      first,
      second,
      reason: "band",
      closeness:
        a !== undefined && b !== undefined
          ? Math.abs(a.distance - b.distance)
          : null,
      confusion: confusionCounts(confusion, lengthUsed, first, second),
    };
  }
  const families = applyTieRule(candidates, lengthUsed);
  const [first, second] = families;
  if (first === undefined || second === undefined) {
    return null;
  }
  const a = scoreOf(candidates, first);
  const b = scoreOf(candidates, second);
  return {
    first,
    second,
    reason: "closeness",
    closeness:
      a !== undefined && b !== undefined
        ? Math.abs(a.distance - b.distance)
        : null,
    confusion: confusionCounts(confusion, lengthUsed, first, second),
  };
}

// The list the page shows. A tie is one entry at rank 1 that covers the two families ranked first (the band
// moves the other family of the pair up to rank 2 beside the top one). The other families follow, numbered
// from 3 when there is a tie, so each family keeps one number.
export function rankedEntries(
  candidates: readonly Candidate[],
  tie: TieReport | null,
): RankedEntry[] {
  if (tie === null) {
    return candidates.map((candidate, index) => ({
      kind: "family",
      rank: index + 1,
      candidate,
    }));
  }
  const rest = candidates.filter(
    (candidate) =>
      candidate.family !== tie.first && candidate.family !== tie.second,
  );
  return [
    { kind: "tie", rank: 1, tie },
    ...rest.map((candidate, index) => ({
      kind: "family" as const,
      rank: index + 3,
      candidate,
    })),
  ];
}

// Where a family sits in the list, and whether it is in the tie.
export function guessPlace(
  entries: readonly RankedEntry[],
  family: FamilyName,
): { rank: number; inTie: boolean } | null {
  for (const entry of entries) {
    if (entry.kind === "family" && entry.candidate.family === family) {
      return { rank: entry.rank, inTie: false };
    }
    if (
      entry.kind === "tie" &&
      (entry.tie.first === family || entry.tie.second === family)
    ) {
      return { rank: entry.rank, inTie: true };
    }
  }
  return null;
}

// The accuracy row for a text: the largest measured length at or below its length, or null when the text is
// shorter than the first measured length. The figure is the family ranked first, and ties are not counted apart.
export function accuracyRow(
  textLength: number,
  accuracy: AccuracyFile,
): { length: number; top1Rate: number; samples: number } | null {
  let best: { length: number; top1Rate: number; samples: number } | null = null;
  for (const row of accuracy.byLength) {
    if (
      row.length <= textLength &&
      (best === null || row.length > best.length)
    ) {
      best = row;
    }
  }
  return best;
}

// The sentence that explains a guess when its place in the list is not its place by score (C-02). A tie holds places
// 1 and 2, so a family the scores put second can read third. The sentence gives the score place and names the tie,
// so no family looks worse placed than its score without a reason. Null when the place and the score agree.
export function placeNote(
  candidates: readonly Candidate[],
  tie: TieReport | null,
  family: FamilyName,
  place: { rank: number; inTie: boolean },
): string | null {
  const scoreRank = candidates.findIndex((item) => item.family === family) + 1;
  if (tie === null || scoreRank === 0 || scoreRank === place.rank) {
    return null;
  }
  const holders = `The tie of ${FAMILY_LABEL[tie.first]} and ${FAMILY_LABEL[tie.second]} holds places 1 and 2.`;
  return place.inTie
    ? `Its score ranks it ${scoreRank} of 9. ${holders}`
    : `Its score ranks it ${scoreRank} of 9. ${holders}`;
}
