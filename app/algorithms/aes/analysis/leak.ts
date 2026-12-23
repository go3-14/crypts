// Counter sample for the What it leaks section (BLCK-05, D-13, D-31). Pure TypeScript: no DOM, no
// React, no routing. Every number the page shows is computed here from the sample, never typed.
import { encryptStates } from "../../../engine/aes";

// Uniform expectation for one byte value, as a percentage: 100 divided by 256, rounded to two
// decimals (D-13). The reference line reads this value.
export const UNIFORM_PERCENT = Math.round((100 / 256) * 100) / 100;

// Degrees of freedom of the chi-squared test over 256 byte values.
export const CHI_SQUARED_DF = 255;

export interface LeakSample {
  // How often each byte value appears among the output bytes of the encrypted counter blocks.
  readonly outputCounts: readonly number[];
  // How often each byte value appears among the counter bytes that were encrypted.
  readonly inputCounts: readonly number[];
  // Number of 16-byte counter blocks encrypted.
  readonly blocks: number;
  // Total bytes in each histogram (blocks times 16).
  readonly bytes: number;
}

const BLOCK_BYTES = 16;
const VALUES = 256;

// Encrypts the counter blocks 0 to blocks minus 1 under the key. Each counter is 16 bytes,
// big-endian, so byte 15 holds the least significant part of the number.
export function leakSample(key: Uint8Array, blocks: number): LeakSample {
  if (!Number.isInteger(blocks) || blocks < 0) {
    throw new RangeError(
      `block count must be a non-negative integer, found ${blocks}`,
    );
  }
  const outputCounts: number[] = new Array<number>(VALUES).fill(0);
  const inputCounts: number[] = new Array<number>(VALUES).fill(0);
  const counter = new Uint8Array(BLOCK_BYTES);

  for (let block = 0; block < blocks; block++) {
    let remaining = block;
    for (let position = BLOCK_BYTES - 1; position >= 0; position--) {
      counter[position] = remaining % VALUES;
      remaining = Math.floor(remaining / VALUES);
    }
    for (const byte of counter) {
      inputCounts[byte] = (inputCounts[byte] ?? 0) + 1;
    }
    const { output } = encryptStates(key, counter);
    for (const byte of output) {
      outputCounts[byte] = (outputCounts[byte] ?? 0) + 1;
    }
  }

  return {
    outputCounts,
    inputCounts,
    blocks,
    bytes: blocks * BLOCK_BYTES,
  };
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
