// Mean index of coincidence by key length, and the flags that the leak section shows.
// Pure functions, no DOM.
import { columnsOf } from "./columns";
import { indexOfCoincidence } from "./ioc";

// A length within this distance of the top mean is suggested as the key length.
export const SUGGESTED_TOLERANCE = 0.01;
// How many lengths to keep as candidates.
export const CANDIDATE_LENGTHS = 5;

export type LengthScore = { length: number; meanIoc: number | null };

export type LengthFlag = "top" | "multiple" | "none" | "not-enough-letters";

// For each key length from 1 to maxLength, the mean index of coincidence of its columns.
// A length with fewer than two letters per column has a null mean. Columns with fewer
// than two letters are ignored in the mean. Only the letters A to Z count: spaces and
// punctuation are dropped first, so text with and without them gives the same scores.
export function meanIocByLength(text: string, maxLength = 20): LengthScore[] {
  const letters = text.toUpperCase().replace(/[^A-Z]/g, "");
  const scores: LengthScore[] = [];
  for (let length = 1; length <= maxLength; length++) {
    if (letters.length < 2 * length) {
      scores.push({ length, meanIoc: null });
      continue;
    }
    const values: number[] = [];
    for (const column of columnsOf(letters, length)) {
      const ioc = indexOfCoincidence(column);
      if (ioc !== null) {
        values.push(ioc);
      }
    }
    const meanIoc =
      values.length === 0
        ? null
        : values.reduce((sum, v) => sum + v, 0) / values.length;
    scores.push({ length, meanIoc });
  }
  return scores;
}

// The length with the highest mean. The smallest length wins a tie. Null when every mean is null.
export function topLength(scores: readonly LengthScore[]): number | null {
  let best: { length: number; meanIoc: number } | null = null;
  for (const s of scores) {
    if (s.meanIoc === null) {
      continue;
    }
    if (
      best === null ||
      s.meanIoc > best.meanIoc ||
      (s.meanIoc === best.meanIoc && s.length < best.length)
    ) {
      best = { length: s.length, meanIoc: s.meanIoc };
    }
  }
  return best?.length ?? null;
}

// The shortest length whose mean is at least the top mean minus the tolerance.
export function suggestedLength(
  scores: readonly LengthScore[],
  tolerance: number = SUGGESTED_TOLERANCE,
): number | null {
  const top = topLength(scores);
  if (top === null) {
    return null;
  }
  const topScore = scores.find((s) => s.length === top);
  if (!topScore || topScore.meanIoc === null) {
    return null;
  }
  const threshold = topScore.meanIoc - tolerance;
  let chosen: number | null = null;
  for (const s of scores) {
    if (s.meanIoc === null || s.meanIoc < threshold) {
      continue;
    }
    if (chosen === null || s.length < chosen) {
      chosen = s.length;
    }
  }
  return chosen;
}

// The k lengths with the highest means, highest mean first. Ties go to the smaller length.
export function keepTopLengths(
  scores: readonly LengthScore[],
  k: number = CANDIDATE_LENGTHS,
): number[] {
  return scores
    .filter((s): s is { length: number; meanIoc: number } => s.meanIoc !== null)
    .sort((a, b) =>
      b.meanIoc === a.meanIoc ? a.length - b.length : b.meanIoc - a.meanIoc,
    )
    .slice(0, Math.max(0, k))
    .map((s) => s.length);
}

// Flag for one length. The suggested length is shown separately and is not a flag here.
export function flagFor(
  length: number,
  scores: readonly LengthScore[],
): LengthFlag {
  const score = scores.find((s) => s.length === length);
  if (!score || score.meanIoc === null) {
    return "not-enough-letters";
  }
  const top = topLength(scores);
  if (top === null) {
    return "none";
  }
  if (length === top) {
    return "top";
  }
  if (length % top === 0) {
    return "multiple";
  }
  return "none";
}
