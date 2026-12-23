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

// A sample built in slices. Each slice encrypts the next blocks in order and adds them to the same
// histograms, so the finished result is the same whether it was built at once or in slices. The page
// runs one slice per timer task so no single task holds the main thread for the whole sample.
export interface LeakAccumulator {
  readonly key: Uint8Array;
  readonly blocks: number;
  // The number of blocks encrypted so far. The next block is this block number.
  next: number;
  readonly outputCounts: number[];
  readonly inputCounts: number[];
}

// Starts a sample of the counter blocks 0 to blocks minus 1 under the key. Nothing is encrypted yet.
export function startLeakSample(
  key: Uint8Array,
  blocks: number,
): LeakAccumulator {
  if (!Number.isInteger(blocks) || blocks < 0) {
    throw new RangeError(
      `block count must be a non-negative integer, found ${blocks}`,
    );
  }
  return {
    key,
    blocks,
    next: 0,
    outputCounts: new Array<number>(VALUES).fill(0),
    inputCounts: new Array<number>(VALUES).fill(0),
  };
}

// Encrypts up to maxBlocks more counter blocks (at least one). Returns true once every block is done.
export function advanceLeakSample(
  accumulator: LeakAccumulator,
  maxBlocks: number,
): boolean {
  const end = Math.min(
    accumulator.blocks,
    accumulator.next + Math.max(1, Math.floor(maxBlocks)),
  );
  const counter = new Uint8Array(BLOCK_BYTES);
  for (let block = accumulator.next; block < end; block++) {
    let remaining = block;
    for (let position = BLOCK_BYTES - 1; position >= 0; position--) {
      counter[position] = remaining % VALUES;
      remaining = Math.floor(remaining / VALUES);
    }
    for (const byte of counter) {
      accumulator.inputCounts[byte] = (accumulator.inputCounts[byte] ?? 0) + 1;
    }
    const { output } = encryptStates(accumulator.key, counter);
    for (const byte of output) {
      accumulator.outputCounts[byte] =
        (accumulator.outputCounts[byte] ?? 0) + 1;
    }
  }
  accumulator.next = end;
  return accumulator.next >= accumulator.blocks;
}

// The finished sample. Only call it after advanceLeakSample has returned true.
export function finishLeakSample(accumulator: LeakAccumulator): LeakSample {
  if (accumulator.next < accumulator.blocks) {
    throw new RangeError(
      `the sample has ${accumulator.blocks - accumulator.next} blocks left`,
    );
  }
  return {
    outputCounts: accumulator.outputCounts,
    inputCounts: accumulator.inputCounts,
    blocks: accumulator.blocks,
    bytes: accumulator.blocks * BLOCK_BYTES,
  };
}

// Encrypts the counter blocks 0 to blocks minus 1 under the key, all at once. Each counter is 16 bytes,
// big-endian, so byte 15 holds the least significant part of the number.
export function leakSample(key: Uint8Array, blocks: number): LeakSample {
  const accumulator = startLeakSample(key, blocks);
  advanceLeakSample(accumulator, blocks);
  return finishLeakSample(accumulator);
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
