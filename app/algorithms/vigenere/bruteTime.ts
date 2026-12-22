// Brute force time copy. The time shown is always labelled with the speed it was based on: either
// the figure measured in the research on the test machine, or the speed this browser just ran.
// Pure functions, no DOM.

// Keys per second measured in the research on the test machine: 456,976 keys in 0.33 seconds, about
// 1,384,776 keys per second, quoted as 1.4 million.
export const RESEARCH_KEYS_PER_SECOND = 1400000;

const SECONDS_UNTIL_MINUTES = 90;

// Comma thousands separators, written by code so the output does not depend on the locale. A count
// above 2^53 is passed as a BigInt, so every digit of 26 to the power of 12 is exact.
export function formatKeyCount(n: number | bigint): string {
  const digits = (typeof n === "bigint" ? n : BigInt(Math.round(n))).toString();
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// About N seconds below 90 seconds, otherwise about N minutes.
export function formatDuration(seconds: number): string {
  if (seconds < SECONDS_UNTIL_MINUTES) {
    return `about ${Math.round(seconds)} seconds`;
  }
  return `about ${Math.round(seconds / 60)} minutes`;
}

// The copy for a brute force run that does not run live. A null speed means the research figure is
// quoted; a number is the speed of a run that has just finished on this page.
export function bruteTimeCopy(
  count: number | bigint,
  measuredKeysPerSecond: number | null,
): string {
  const keys = formatKeyCount(count);
  const total = Number(count);
  if (measuredKeysPerSecond === null) {
    const time = formatDuration(total / RESEARCH_KEYS_PER_SECOND);
    return `${keys} keys. At about 1.4 million keys per second, the speed measured on our test machine, that would take ${time}, so it does not run here.`;
  }
  const time = formatDuration(total / measuredKeysPerSecond);
  return `${keys} keys. At the speed this browser just ran, that would take ${time}, so it does not run here.`;
}
