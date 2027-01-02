// Counts of the 256 byte values, and how far they are from flat.
const VALUES = 256;

// Uniform expectation for one byte value, as a percentage: 100 divided by 256, rounded to two
// decimals (D-13). The reference line reads this value.
export const UNIFORM_PERCENT = Math.round((100 / 256) * 100) / 100;

// Degrees of freedom of the chi-squared test over 256 byte values.
export const CHI_SQUARED_DF = 255;

// How often each byte value appears. Earlier counts can be passed in to be added to.
export function countBytes(
  bytes: Uint8Array,
  counts: number[] = new Array<number>(VALUES).fill(0),
): number[] {
  for (const byte of bytes) counts[byte] = (counts[byte] ?? 0) + 1;
  return counts;
}

// Pearson chi-squared statistic of a 256-value histogram against a uniform expectation: every
// value is expected total divided by 256 times. Compare it with CHI_SQUARED_DF degrees of freedom.
export function chiSquared(counts: readonly number[]): number {
  if (counts.length !== VALUES) {
    throw new RangeError(
      `histogram must have ${VALUES} values, found ${counts.length}`,
    );
  }
  let total = 0;
  for (const count of counts) {
    total += count;
  }
  if (total === 0) {
    // An empty histogram has no expectation to test against, so it is refused, not reported as flat.
    throw new RangeError("histogram is empty, so there is nothing to test");
  }
  const expected = total / VALUES;
  let statistic = 0;
  for (const count of counts) {
    const difference = count - expected;
    statistic += (difference * difference) / expected;
  }
  return statistic;
}
