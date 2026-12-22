// Index of coincidence for a letters-only string. Pure function, no DOM.
import { letterCounts } from "./frequency";

// The probability that two letters picked at random (without replacement) are equal.
// Returns null when there are fewer than two letters, because the value is undefined.
export function indexOfCoincidence(letters: string): number | null {
  const counts = letterCounts(letters);
  const n = counts.reduce((sum, c) => sum + c, 0);
  if (n < 2) {
    return null;
  }
  let pairs = 0;
  for (const c of counts) {
    pairs += c * (c - 1);
  }
  return pairs / (n * (n - 1));
}
