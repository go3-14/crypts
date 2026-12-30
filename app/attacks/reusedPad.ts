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
