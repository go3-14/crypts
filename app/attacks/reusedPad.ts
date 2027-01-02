// The logic behind the reused-pad tool. Two messages encrypted with one pad have ciphertexts whose XOR is the
// XOR of the messages, because the pad cancels. Every function here takes ciphertexts and what the learner typed.
// None takes a pad or a hidden message, so the tool cannot read the answer. Positions count bytes from 0.

import { byteScore } from "../analysis/byteScore";

// The XOR of two ciphertexts. Bytes past the end of the shorter one have nothing to compare with.
export function xorOverlap(first: Uint8Array, second: Uint8Array): Uint8Array {
  return first
    .slice(0, second.length)
    .map((byte, i) => byte ^ (second[i] ?? 0));
}

export type CribPlacement =
  | {
      status: "ok";
      // What the other message says here, if the crib is in one of the messages at this position.
      revealed: Uint8Array;
    }
  | {
      status: "refused";
      reason: "empty-crib" | "too-long" | "out-of-range";
    };

export function placeCrib(
  xor: Uint8Array,
  crib: Uint8Array,
  position: number,
): CribPlacement {
  if (crib.length === 0) return { status: "refused", reason: "empty-crib" };
  if (crib.length > xor.length) {
    return { status: "refused", reason: "too-long" };
  }
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position + crib.length > xor.length
  ) {
    return { status: "refused", reason: "out-of-range" };
  }
  return {
    status: "ok",
    revealed: crib.map((byte, i) => byte ^ (xor[position + i] ?? 0)),
  };
}

// A copy of the bytes with one bit changed. Bit 0 is the least significant.
export function flipBit(
  data: Uint8Array,
  byteIndex: number,
  bitIndex: number,
): Uint8Array {
  const byte = data[byteIndex];
  if (byte === undefined) {
    throw new RangeError(`no byte at index ${byteIndex}`);
  }
  if (!Number.isInteger(bitIndex) || bitIndex < 0 || bitIndex > 7) {
    throw new RangeError(`no bit at index ${bitIndex}`);
  }
  const flipped = data.slice();
  flipped[byteIndex] = byte ^ (1 << bitIndex);
  return flipped;
}

export interface RankedPosition {
  position: number;
  revealed: Uint8Array;
  // From byteScore. Higher is more like English.
  score: number;
}

export interface PositionRanking {
  // Best first. Equal scores stay in position order.
  ranked: RankedPosition[];
  // How many positions reveal a byte that is not printable text.
  ruledOut: number;
}

// Tries the crib at every position. A crib that is empty or does not fit has no positions.
export function rankPositions(
  xor: Uint8Array,
  crib: Uint8Array,
): PositionRanking {
  const ranked: RankedPosition[] = [];
  let ruledOut = 0;
  for (let position = 0; position + crib.length <= xor.length; position++) {
    const placed = placeCrib(xor, crib, position);
    if (placed.status === "refused") break;
    const score = byteScore(placed.revealed);
    if (score === null) ruledOut++;
    else ranked.push({ position, revealed: placed.revealed, score });
  }
  ranked.sort((a, b) => b.score - a.score);
  return { ranked, ruledOut };
}

// A crib the learner has fixed in place. The XOR alone cannot tell which message a word belongs to, so the
// learner says so, and can change it.
export interface Lock {
  position: number;
  crib: Uint8Array;
  owner: "first" | "second";
}

// The bytes known so far, one entry per byte of the overlap. Unknown bytes are null.
export interface KnownBytes {
  first: (number | null)[];
  second: (number | null)[];
}

export type LockChange =
  | { status: "ok"; locks: readonly Lock[] }
  // The first byte where the lock disagrees with one already held.
  | { status: "clash"; index: number }
  | Extract<CribPlacement, { status: "refused" }>;

// The locks must come from addLock or swapLock for the same XOR.
export function applyLocks(
  xor: Uint8Array,
  locks: readonly Lock[],
): KnownBytes {
  const known: KnownBytes = {
    first: Array.from(xor, () => null),
    second: Array.from(xor, () => null),
  };
  for (const { position, crib, owner } of locks) {
    const placed = placeCrib(xor, crib, position);
    if (placed.status === "refused") {
      throw new RangeError(`lock at byte ${position}: ${placed.reason}`);
    }
    const other = owner === "first" ? "second" : "first";
    known[owner].splice(position, crib.length, ...crib);
    known[other].splice(position, crib.length, ...placed.revealed);
  }
  return known;
}

// Where a lock disagrees with the others. One message is enough to compare, because the XOR fixes the other.
function clashIndex(
  xor: Uint8Array,
  others: readonly Lock[],
  lock: Lock,
): number {
  const held = applyLocks(xor, others).first;
  return applyLocks(xor, [lock]).first.findIndex(
    (byte, i) => byte !== null && held[i] !== null && held[i] !== byte,
  );
}

export function addLock(
  xor: Uint8Array,
  locks: readonly Lock[],
  lock: Lock,
): LockChange {
  const placed = placeCrib(xor, lock.crib, lock.position);
  if (placed.status === "refused") return placed;
  const index = clashIndex(xor, locks, lock);
  return index === -1
    ? { status: "ok", locks: [...locks, lock] }
    : { status: "clash", index };
}

// Moves one lock to the other message. The list keeps its order.
export function swapLock(
  xor: Uint8Array,
  locks: readonly Lock[],
  lockIndex: number,
): LockChange {
  const lock = locks[lockIndex];
  if (lock === undefined) throw new RangeError(`no lock at ${lockIndex}`);
  const swapped: Lock = {
    ...lock,
    owner: lock.owner === "first" ? "second" : "first",
  };
  const others = locks.filter((_, i) => i !== lockIndex);
  const index = clashIndex(xor, others, swapped);
  return index === -1
    ? { status: "ok", locks: locks.map((l) => (l === lock ? swapped : l)) }
    : { status: "clash", index };
}

// Two messages the learner recovers. The page holds them, and the workbench never sees them.
export interface HiddenPair {
  first: string;
  second: string;
  // A word that is in at least one of the messages, to start with.
  crib: string;
}
