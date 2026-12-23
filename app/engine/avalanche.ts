// Avalanche for AES (D-12, PLAY-06): flip one bit of the input or of the key, run the original and
// the flipped cipher, and count for each round how many of its 128 state bits differ. Pure
// TypeScript, no DOM and no UI imports. A count shows one flip; it does not measure security.
//
// Bit numbering, used by flipBit and by every flag this file returns: bit i is bit (7 - i mod 8)
// of byte floor(i / 8), most significant bit first. The flags of a round use the same numbering
// over that round's 16 state bytes in array order, so flag i is the bit that flipBit would change.

import {
  encryptStates,
  keySizeForLength,
  type AesRun,
  type AesStateStep,
} from "./aes";

// The block is 16 bytes, so every state has 128 bits.
export const STATE_BITS = 128;

export interface AvalancheFlip {
  target: "input" | "key";
  bit: number;
}

export interface AvalancheRound {
  // 0 to Nr. Round 0 is the state after the first AddRoundKey.
  round: number;
  // 128 flags in bit order: 1 where the two runs differ, 0 where they agree.
  changed: Uint8Array;
  // The number of 1 flags, from 0 to 128.
  count: number;
}

// An out-of-range flip, a bad key length or a bad block length returns ok false and changes
// nothing. Nothing is thrown on these paths, so the view can show the message as it is.
export type AvalancheResult =
  | {
      ok: true;
      rounds: readonly AvalancheRound[];
      // The count at round 0. It is 1 for every input flip and for a key flip below bit 128, and 0
      // for a key flip from bit 128 upward, because round key 0 is the first 16 key bytes.
      round0Changes: number;
    }
  | { ok: false; error: string };

function byteAt(bytes: Uint8Array, index: number): number {
  const value = bytes[index];
  if (value === undefined) {
    throw new RangeError(`index ${index} is outside the array`);
  }
  return value;
}

// The value of bit i under the numbering above, 0 or 1.
function bitOf(bytes: Uint8Array, i: number): number {
  return (byteAt(bytes, Math.floor(i / 8)) >>> (7 - (i % 8))) & 1;
}

// Returns a copy of the bytes with bit i flipped. The input is never changed. A bit outside the
// value throws a RangeError that names it, since a caller that passes one has a bug.
export function flipBit(bytes: Uint8Array, bit: number): Uint8Array {
  const bits = bytes.length * 8;
  if (!Number.isInteger(bit) || bit < 0 || bit >= bits) {
    throw new RangeError(
      `bit ${bit} is outside the ${bits} bits of this ${bytes.length}-byte value`,
    );
  }
  const next = Uint8Array.from(bytes);
  const index = Math.floor(bit / 8);
  next[index] = byteAt(next, index) ^ (1 << (7 - (bit % 8)));
  return next;
}

// The state after a round is the after value of the last operation that carries that round
// number. Round 0 holds load and ark0, and load comes first, so ark0 is picked. Round Nr ends with
// ark-last.
function roundState(run: AesRun, round: number): Uint8Array {
  let last: AesStateStep | undefined;
  for (const step of run.steps) {
    if (step.round === round) {
      last = step;
    }
  }
  if (last === undefined) {
    throw new RangeError(`no operation belongs to round ${round}`);
  }
  return last.after;
}

// Runs the original and the flipped cipher and compares the state after every round.
export function avalancheRounds(
  key: Uint8Array,
  block: Uint8Array,
  flip: AvalancheFlip,
): AvalancheResult {
  if (keySizeForLength(key.length) === null) {
    return {
      ok: false,
      error: `AES key must be 16, 24 or 32 bytes, found ${key.length}`,
    };
  }
  if (block.length !== 16) {
    return {
      ok: false,
      error: `AES block must be 16 bytes, found ${block.length}`,
    };
  }
  const limit = flip.target === "input" ? block.length * 8 : key.length * 8;
  if (!Number.isInteger(flip.bit) || flip.bit < 0 || flip.bit >= limit) {
    return {
      ok: false,
      error: `${flip.target} bit ${flip.bit} is outside 0 to ${limit - 1}`,
    };
  }

  const flippedKey = flip.target === "key" ? flipBit(key, flip.bit) : key;
  const flippedBlock =
    flip.target === "input" ? flipBit(block, flip.bit) : block;
  const original = encryptStates(key, block);
  const flipped = encryptStates(flippedKey, flippedBlock);

  const rounds: AvalancheRound[] = [];
  for (let round = 0; round <= original.nr; round++) {
    const before = roundState(original, round);
    const after = roundState(flipped, round);
    const changed = new Uint8Array(STATE_BITS);
    let count = 0;
    for (let i = 0; i < STATE_BITS; i++) {
      const differs = bitOf(before, i) ^ bitOf(after, i);
      changed[i] = differs;
      count += differs;
    }
    rounds.push({ round, changed, count });
  }

  const first = rounds[0];
  if (first === undefined) {
    throw new RangeError("a run always has a round 0");
  }
  return { ok: true, rounds, round0Changes: first.count };
}
