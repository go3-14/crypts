// The tie rule for the identification report. It was chosen on the tuning text (Alice in Wonderland) by
// scripts/measure-identify.mjs --set tune --select-tie, before the test text was scored. The table and the
// reason are in the plan 04-23 summary.
//
// Rule R2 with TIE_TOL 0.5: the family ranked first and the family ranked second are reported together when
// their inside counts are equal and their distances differ by at most TIE_TOL. The pair is always the top two,
// so the test covers every pair of families, and a report never lists more than two.
import type { Candidate, FamilyName } from "./rank";

export const TIE_RULE_NAME = "R2";
export const TIE_TOL = 0.5;

// The families the report shows for one ranking, best first. The length is accepted for the rule's
// signature. R2 applies at every length, so it is not used.
export function applyTieRule(
  candidates: readonly Candidate[],
  _lengthUsed: number,
): FamilyName[] {
  const [first, second] = candidates;
  if (first === undefined) {
    return [];
  }
  if (
    second !== undefined &&
    first.inside === second.inside &&
    Math.abs(first.distance - second.distance) <= TIE_TOL
  ) {
    return [first.family, second.family];
  }
  return [first.family];
}
