// The 4-round cut of AES-128 (D-14). Rounds 1 to 3 are full rounds. Round 4 has no MixColumns, so
// the last step is the round key 4 addition, the same shape as the last round of the full cipher.
// The square attack in square.ts uses this cut as its oracle. Pure TypeScript: it imports only the
// engine, never the UI or the worker.
import {
  expandKey,
  mixColumn,
  roundKeyBytes,
  shiftSourceIndex,
  subByte,
} from "../../../engine/aes";

const BLOCK_BYTES = 16;
const KEY_BYTES = 16;
// Round keys 0 to 4: the initial key and the four rounds of the cut.
const CUT_ROUND_KEYS = 5;
const CUT_LAST_ROUND = 4;

// Round constants Rcon[1] to Rcon[10] from FIPS 197 section 5.2, held in a zero-based array.
const RCON: readonly number[] = [
  0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36,
];

// Reads one byte or word and fails loudly when the index is outside the array. The engine keeps
// its own copy private, so this file keeps one too.
function valueAt(values: ArrayLike<number>, index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new RangeError(`index ${index} is outside the array`);
  }
  return value;
}

function roundKeyAt(
  roundKeys: readonly Uint8Array[],
  round: number,
): Uint8Array {
  const key = roundKeys[round];
  if (key === undefined) {
    throw new RangeError(`round key ${round} is missing`);
  }
  return key;
}

// The five round keys (0 to 4) of a 16-byte AES-128 key. Round key r is bytes 16 * r to 16 * r + 15
// of the expansion, in the same column-major layout AddRoundKey uses.
export function roundKeys128(key: Uint8Array): Uint8Array[] {
  if (key.length !== KEY_BYTES) {
    throw new RangeError(`AES-128 key must be 16 bytes, found ${key.length}`);
  }
  const bytes = Uint8Array.from(roundKeyBytes(expandKey(key)));
  const keys: Uint8Array[] = [];
  for (let round = 0; round < CUT_ROUND_KEYS; round++) {
    keys.push(bytes.slice(BLOCK_BYTES * round, BLOCK_BYTES * (round + 1)));
  }
  return keys;
}

function addRoundKey(state: Uint8Array, key: Uint8Array): Uint8Array {
  const next = new Uint8Array(BLOCK_BYTES);
  for (let i = 0; i < BLOCK_BYTES; i++) {
    next[i] = valueAt(state, i) ^ valueAt(key, i);
  }
  return next;
}

function subBytes(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(BLOCK_BYTES);
  for (let i = 0; i < BLOCK_BYTES; i++) {
    next[i] = subByte(valueAt(state, i));
  }
  return next;
}

// ShiftRows through the engine's index rule, so the cut and the full cipher move bytes the same way.
function shiftRows(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(BLOCK_BYTES);
  for (let target = 0; target < BLOCK_BYTES; target++) {
    next[target] = valueAt(state, shiftSourceIndex(target, false));
  }
  return next;
}

function mixColumns(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(BLOCK_BYTES);
  for (let column = 0; column < 4; column++) {
    next.set(mixColumn(state.subarray(4 * column, 4 * column + 4)), 4 * column);
  }
  return next;
}

// Encrypts one block with the 4-round cut. The round keys are the five keys from roundKeys128.
// Output is the state after round 4 AddRoundKey, column-major like the engine.
export function cutEncrypt(
  roundKeys: readonly Uint8Array[],
  block: Uint8Array,
): Uint8Array {
  if (roundKeys.length !== CUT_ROUND_KEYS) {
    throw new RangeError(
      `the cut needs ${CUT_ROUND_KEYS} round keys, found ${roundKeys.length}`,
    );
  }
  if (block.length !== BLOCK_BYTES) {
    throw new RangeError(`a block is 16 bytes, found ${block.length}`);
  }
  let state = addRoundKey(block, roundKeyAt(roundKeys, 0));
  for (let round = 1; round < CUT_LAST_ROUND; round++) {
    state = addRoundKey(
      mixColumns(shiftRows(subBytes(state))),
      roundKeyAt(roundKeys, round),
    );
  }
  // Round 4: SubBytes, ShiftRows and AddRoundKey, with no MixColumns.
  return addRoundKey(
    shiftRows(subBytes(state)),
    roundKeyAt(roundKeys, CUT_LAST_ROUND),
  );
}

function wordAt(bytes: Uint8Array, offset: number): number {
  return (
    ((valueAt(bytes, offset) << 24) |
      (valueAt(bytes, offset + 1) << 16) |
      (valueAt(bytes, offset + 2) << 8) |
      valueAt(bytes, offset + 3)) >>>
    0
  );
}

function subWord(word: number): number {
  return (
    ((subByte(word >>> 24) << 24) |
      (subByte((word >>> 16) & 0xff) << 16) |
      (subByte((word >>> 8) & 0xff) << 8) |
      subByte(word & 0xff)) >>>
    0
  );
}

function rotWord(word: number): number {
  return ((word << 8) | (word >>> 24)) >>> 0;
}

// Recovers the AES-128 cipher key from round key 4 by running the key expansion backwards. Round
// key 4 is expanded words 16 to 19. Expanded word i is w[i] = w[i - 4] XOR g(w[i - 1]), where g is
// RotWord, SubWord and the round constant when i is a multiple of 4, and g is the identity
// otherwise. Solving for w[i - 4] gives the step used below, and the words are recovered from 15
// down to 0.
export function invertKeySchedule128(roundKey4: Uint8Array): Uint8Array {
  if (roundKey4.length !== BLOCK_BYTES) {
    throw new RangeError(`round key 4 is 16 bytes, found ${roundKey4.length}`);
  }
  const words = new Uint32Array(20);
  for (let column = 0; column < 4; column++) {
    words[16 + column] = wordAt(roundKey4, 4 * column);
  }
  for (let previous = 15; previous >= 0; previous--) {
    const i = previous + 4;
    let temp = valueAt(words, i - 1);
    if (i % 4 === 0) {
      temp = (subWord(rotWord(temp)) ^ (valueAt(RCON, i / 4 - 1) << 24)) >>> 0;
    }
    words[previous] = (valueAt(words, i) ^ temp) >>> 0;
  }
  const key = new Uint8Array(KEY_BYTES);
  for (let column = 0; column < 4; column++) {
    const word = valueAt(words, column);
    key[4 * column] = word >>> 24;
    key[4 * column + 1] = (word >>> 16) & 0xff;
    key[4 * column + 2] = (word >>> 8) & 0xff;
    key[4 * column + 3] = word & 0xff;
  }
  return key;
}
