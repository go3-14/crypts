// Shared numbers for the lab views of plan 04-25. The readouts take their values from measureStatistics,
// so the lab and the identification section show the same figure. Pure functions, no DOM.
import { measureStatistics, type Measurements } from "../identify/statistics";

// The copy for a readout that has too few letters for its statistic (every statistic but the index of
// coincidence is null below 50 letters).
export const NEEDS_LETTERS_COPY = "Needs at least 50 letters.";

// The statistics of the lab's letters (LabModel.letters, uppercase A to Z).
export function measureLetters(letters: string): Measurements {
  const values: number[] = [];
  for (let i = 0; i < letters.length; i++) {
    values.push(letters.charCodeAt(i) - 65);
  }
  return measureStatistics(values);
}

// A readout sentence built from a statistic at a fixed number of decimals. A text too short to measure
// the statistic gets the short-text copy instead of the sentence.
export function statLine(
  value: number | null,
  digits: number,
  sentence: (figure: string) => string,
): string {
  return value === null ? NEEDS_LETTERS_COPY : sentence(value.toFixed(digits));
}
