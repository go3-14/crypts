// Letter counts and percentages. Pure functions, no DOM.
// Only the ASCII letters A to Z are counted. Any other character is ignored,
// so these functions are safe on any input, including accented letters.

const LETTER_CODE_A = 65;
const LETTER_CODE_Z = 90;

function isAsciiUpper(code: number): boolean {
  return code >= LETTER_CODE_A && code <= LETTER_CODE_Z;
}

// Counts for A to Z, as an array of 26 numbers.
export function letterCounts(letters: string): number[] {
  const counts: number[] = new Array<number>(26).fill(0);
  for (let i = 0; i < letters.length; i++) {
    const code = letters.charCodeAt(i);
    if (isAsciiUpper(code)) {
      counts[code - LETTER_CODE_A] = (counts[code - LETTER_CODE_A] ?? 0) + 1;
    }
  }
  return counts;
}

// Percentage of each letter among the counted letters. All zeros when there are no letters.
export function letterPercentages(letters: string): number[] {
  const counts = letterCounts(letters);
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total === 0) {
    return new Array<number>(26).fill(0);
  }
  return counts.map((c) => (100 * c) / total);
}

// The most common letter, the earliest letter on a tie, or null when there are no letters.
export function mostCommon(
  letters: string,
): { letter: string; percent: number } | null {
  const counts = letterCounts(letters);
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total === 0) {
    return null;
  }
  let best = 0;
  for (let i = 1; i < 26; i++) {
    if ((counts[i] ?? 0) > (counts[best] ?? 0)) {
      best = i;
    }
  }
  return {
    letter: String.fromCharCode(LETTER_CODE_A + best),
    percent: (100 * (counts[best] ?? 0)) / total,
  };
}
