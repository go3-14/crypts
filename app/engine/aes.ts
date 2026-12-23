// Pure AES engine (FIPS 197). No DOM, no React, no routing imports (enforced by Oxlint).
// The state is column-major: index is row + 4 * column, so the 16 input bytes fill column 0
// first and byte 0 is row 0, column 0. Every operation returns a new array; nothing is mutated.
//
// Encryption and decryption (the straightforward inverse cipher, FIPS 197 section 5.3) run for
// all three key sizes. Teaching use only: this engine exists to show the steps, and no file
// imports it to protect real data.

export type AesKeySize = 128 | 192 | 256;

// Rounds for each key size, from FIPS 197 Table 3.
export const NR_BY_KEY_SIZE: Readonly<Record<AesKeySize, number>> = {
  128: 10,
  192: 12,
  256: 14,
};

// One id per operation the listings name. Ids are the listing ids, never line numbers.
// The encrypt listing uses the first nine. The decrypt listing adds the five inverse operations.
// ark0 and ark-last mean round Nr and round 0 in decryption, so the round field tells them apart.
export type AesOpId =
  | "load"
  | "ark0"
  | "sub"
  | "shift"
  | "mix"
  | "ark"
  | "sub-last"
  | "shift-last"
  | "ark-last"
  | "inv-shift"
  | "inv-sub"
  | "inv-mix"
  | "inv-shift-last"
  | "inv-sub-last";

// The state before and after one operation. Both are 16 bytes in column-major order.
export interface AesStateStep {
  id: AesOpId;
  round: number;
  before: Uint8Array;
  after: Uint8Array;
}

export interface AesRun {
  nr: number;
  // Round keys as big-endian words: (Nr + 1) * 4 words. Round r uses words 4r to 4r + 3.
  words: Uint32Array;
  // The start position (load) followed by every operation, in execution order.
  steps: AesStateStep[];
  output: Uint8Array;
}

// The name plan 01 used for the encrypt result. Kept so existing imports still type-check.
export type AesEncryptRun = AesRun;

// The key length in bytes picks the key size: 16 gives AES-128, 24 AES-192, 32 AES-256.
// Any other length gives null, and the engine never pads or trims a key.
export function keySizeForLength(length: number): AesKeySize | null {
  if (length === 16) {
    return 128;
  }
  if (length === 24) {
    return 192;
  }
  if (length === 32) {
    return 256;
  }
  return null;
}

// Multiply in GF(2^8), reduced by x^8 + x^4 + x^3 + x + 1 (0x11b).
function gmul(a: number, b: number): number {
  let product = 0;
  let x = a;
  let y = b;
  for (let bit = 0; bit < 8; bit++) {
    if ((y & 1) !== 0) {
      product ^= x;
    }
    const high = x & 0x80;
    x = (x << 1) & 0xff;
    if (high !== 0) {
      x ^= 0x1b;
    }
    y >>= 1;
  }
  return product;
}

// Multiplicative inverse as x^254, since x^255 = 1 for every non-zero x. Zero maps to zero.
function gfInverse(x: number): number {
  if (x === 0) {
    return 0;
  }
  let result = 1;
  let base = x;
  let exponent = 254;
  while (exponent > 0) {
    if ((exponent & 1) !== 0) {
      result = gmul(result, base);
    }
    base = gmul(base, base);
    exponent >>= 1;
  }
  return result;
}

// Rotate one byte left by one bit.
function rotl8(value: number, shift: number): number {
  return ((value << shift) | (value >>> (8 - shift))) & 0xff;
}

// The S-box from FIPS 197 section 5.1.1: the field inverse, then the affine map with 0x63.
function buildSbox(): Uint8Array {
  const sbox = new Uint8Array(256);
  for (let x = 0; x < 256; x++) {
    const inverse = gfInverse(x);
    const value =
      inverse ^
      rotl8(inverse, 1) ^
      rotl8(inverse, 2) ^
      rotl8(inverse, 3) ^
      rotl8(inverse, 4) ^
      0x63;
    sbox[x] = value;
  }
  return sbox;
}

const SBOX: Uint8Array = buildSbox();

// The inverse S-box, read off the forward one: INV_SBOX[SBOX[x]] = x for every byte x.
const INV_SBOX: Uint8Array = buildInverseSbox(SBOX);

function buildInverseSbox(forward: Uint8Array): Uint8Array {
  const inverse = new Uint8Array(256);
  for (let x = 0; x < 256; x++) {
    inverse[at(forward, x)] = x;
  }
  return inverse;
}

// Reads one element. Throws instead of returning undefined, so an index bug cannot pass silently.
function at(values: ArrayLike<number>, index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new RangeError(`index ${index} is outside the array`);
  }
  return value;
}

// Nk, the key length in 32-bit words: 4 for AES-128, 6 for AES-192, 8 for AES-256.
function keyWords(keyLength: number): number {
  const size = keySizeForLength(keyLength);
  if (size === null) {
    throw new RangeError(
      `AES key must be 16, 24 or 32 bytes, found ${keyLength}`,
    );
  }
  return size / 32;
}

function subWord(word: number): number {
  return (
    ((at(SBOX, word >>> 24) << 24) |
      (at(SBOX, (word >>> 16) & 0xff) << 16) |
      (at(SBOX, (word >>> 8) & 0xff) << 8) |
      at(SBOX, word & 0xff)) >>>
    0
  );
}

function rotWord(word: number): number {
  return ((word << 8) | (word >>> 24)) >>> 0;
}

// Multiply by x (0x02) in GF(2^8).
function xtime(value: number): number {
  return gmul(value, 0x02);
}

// Key expansion, FIPS 197 section 5.2. The round count follows the key length, never a constant.
export function expandKey(key: Uint8Array): Uint32Array {
  const nk = keyWords(key.length);
  const nr = nk + 6;
  const total = 4 * (nr + 1);
  const words = new Uint32Array(total);
  for (let i = 0; i < nk; i++) {
    words[i] =
      ((at(key, 4 * i) << 24) |
        (at(key, 4 * i + 1) << 16) |
        (at(key, 4 * i + 2) << 8) |
        at(key, 4 * i + 3)) >>>
      0;
  }
  let rcon = 0x01;
  for (let i = nk; i < total; i++) {
    let temp = at(words, i - 1);
    if (i % nk === 0) {
      temp = (subWord(rotWord(temp)) ^ (rcon << 24)) >>> 0;
      rcon = xtime(rcon);
    } else if (nk > 6 && i % nk === 4) {
      temp = subWord(temp);
    }
    words[i] = (at(words, i - nk) ^ temp) >>> 0;
  }
  return words;
}

function subBytes(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    next[i] = at(SBOX, at(state, i));
  }
  return next;
}

// The index of the byte that ShiftRows (or InvShiftRows when inverse is true) moves into one output
// index. Row r moves left by r columns, and the inverse moves it right by r columns. Row 0 stays put.
// The byte trace reads its sources through this helper, so the trace and the engine agree.
export function shiftSourceIndex(target: number, inverse: boolean): number {
  if (!Number.isInteger(target) || target < 0 || target > 15) {
    throw new RangeError(`state index must be 0 to 15, found ${target}`);
  }
  const row = target & 3;
  const col = target >>> 2;
  const sourceCol = inverse ? (col - row + 4) % 4 : (col + row) % 4;
  return row + 4 * sourceCol;
}

function shiftRows(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let target = 0; target < 16; target++) {
    next[target] = at(state, shiftSourceIndex(target, false));
  }
  return next;
}

// One column through the fixed matrix [02 03 01 01; 01 02 03 01; 01 01 02 03; 03 01 01 02].
// The column holds four bytes, row 0 first.
export function mixColumn(column: Uint8Array): Uint8Array {
  if (column.length !== 4) {
    throw new RangeError(`a column has 4 bytes, found ${column.length}`);
  }
  const a0 = at(column, 0);
  const a1 = at(column, 1);
  const a2 = at(column, 2);
  const a3 = at(column, 3);
  return Uint8Array.of(
    gmul(a0, 2) ^ gmul(a1, 3) ^ a2 ^ a3,
    a0 ^ gmul(a1, 2) ^ gmul(a2, 3) ^ a3,
    a0 ^ a1 ^ gmul(a2, 2) ^ gmul(a3, 3),
    gmul(a0, 3) ^ a1 ^ a2 ^ gmul(a3, 2),
  );
}

function mixColumns(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let col = 0; col < 4; col++) {
    next.set(mixColumn(state.subarray(4 * col, 4 * col + 4)), 4 * col);
  }
  return next;
}

function invSubBytes(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    next[i] = at(INV_SBOX, at(state, i));
  }
  return next;
}

function invShiftRows(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let target = 0; target < 16; target++) {
    next[target] = at(state, shiftSourceIndex(target, true));
  }
  return next;
}

// One column through the inverse matrix [0e 0b 0d 09; 09 0e 0b 0d; 0d 09 0e 0b; 0b 0d 09 0e].
// The column holds four bytes, row 0 first.
export function invMixColumn(column: Uint8Array): Uint8Array {
  if (column.length !== 4) {
    throw new RangeError(`a column has 4 bytes, found ${column.length}`);
  }
  const a0 = at(column, 0);
  const a1 = at(column, 1);
  const a2 = at(column, 2);
  const a3 = at(column, 3);
  return Uint8Array.of(
    gmul(a0, 0x0e) ^ gmul(a1, 0x0b) ^ gmul(a2, 0x0d) ^ gmul(a3, 0x09),
    gmul(a0, 0x09) ^ gmul(a1, 0x0e) ^ gmul(a2, 0x0b) ^ gmul(a3, 0x0d),
    gmul(a0, 0x0d) ^ gmul(a1, 0x09) ^ gmul(a2, 0x0e) ^ gmul(a3, 0x0b),
    gmul(a0, 0x0b) ^ gmul(a1, 0x0d) ^ gmul(a2, 0x09) ^ gmul(a3, 0x0e),
  );
}

function invMixColumns(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let col = 0; col < 4; col++) {
    next.set(invMixColumn(state.subarray(4 * col, 4 * col + 4)), 4 * col);
  }
  return next;
}

// XOR with round key r. Byte row of column c is the big-endian byte of word 4r + c.
function addRoundKey(
  state: Uint8Array,
  words: Uint32Array,
  round: number,
): Uint8Array {
  const next = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    const word = at(words, 4 * round + (i >>> 2));
    const keyByte = (word >>> (24 - 8 * (i & 3))) & 0xff;
    next[i] = at(state, i) ^ keyByte;
  }
  return next;
}

// Encrypts one 16-byte block and records the state before and after every operation.
// For AES-128 this gives 41 steps: load, then 40 operation steps, so the last index is 40.
// AES-192 gives 4 * 12 + 1 = 49 steps and AES-256 gives 4 * 14 + 1 = 57 steps.
export function encryptStates(key: Uint8Array, block: Uint8Array): AesRun {
  if (block.length !== 16) {
    throw new RangeError(`AES block must be 16 bytes, found ${block.length}`);
  }
  const words = expandKey(key);
  const nr = words.length / 4 - 1;
  const steps: AesStateStep[] = [];
  let state: Uint8Array = Uint8Array.from(block);

  steps.push({
    id: "load",
    round: 0,
    before: Uint8Array.from(state),
    after: Uint8Array.from(state),
  });

  const record = (id: AesOpId, round: number, next: Uint8Array): void => {
    steps.push({ id, round, before: state, after: next });
    state = next;
  };

  record("ark0", 0, addRoundKey(state, words, 0));
  for (let round = 1; round < nr; round++) {
    record("sub", round, subBytes(state));
    record("shift", round, shiftRows(state));
    record("mix", round, mixColumns(state));
    record("ark", round, addRoundKey(state, words, round));
  }
  record("sub-last", nr, subBytes(state));
  record("shift-last", nr, shiftRows(state));
  record("ark-last", nr, addRoundKey(state, words, nr));

  return { nr, words, steps, output: state };
}

// Decrypts one 16-byte block with the straightforward inverse cipher (FIPS 197 section 5.3), so
// the same rounds run in reverse order. Round Nr has no InvMixColumns after its AddRoundKey, and
// round 0 has no InvMixColumns at all. Records the state before and after every operation.
// For AES-128 this gives 41 steps too: load, then 40 operation steps.
export function decryptStates(key: Uint8Array, block: Uint8Array): AesRun {
  if (block.length !== 16) {
    throw new RangeError(`AES block must be 16 bytes, found ${block.length}`);
  }
  const words = expandKey(key);
  const nr = words.length / 4 - 1;
  const steps: AesStateStep[] = [];
  let state: Uint8Array = Uint8Array.from(block);

  steps.push({
    id: "load",
    round: nr,
    before: Uint8Array.from(state),
    after: Uint8Array.from(state),
  });

  const record = (id: AesOpId, round: number, next: Uint8Array): void => {
    steps.push({ id, round, before: state, after: next });
    state = next;
  };

  record("ark0", nr, addRoundKey(state, words, nr));
  for (let round = nr - 1; round >= 1; round--) {
    record("inv-shift", round, invShiftRows(state));
    record("inv-sub", round, invSubBytes(state));
    record("ark", round, addRoundKey(state, words, round));
    record("inv-mix", round, invMixColumns(state));
  }
  record("inv-shift-last", 0, invShiftRows(state));
  record("inv-sub-last", 0, invSubBytes(state));
  record("ark-last", 0, addRoundKey(state, words, 0));

  return { nr, words, steps, output: state };
}

// Every operation id, so a listing or a test can check that each id is named.
export const AES_OP_IDS: readonly AesOpId[] = [
  "load",
  "ark0",
  "sub",
  "shift",
  "mix",
  "ark",
  "sub-last",
  "shift-last",
  "ark-last",
  "inv-shift",
  "inv-sub",
  "inv-mix",
  "inv-shift-last",
  "inv-sub-last",
];

// The two operations that work on whole columns. Every other operation works one byte at a time.
export function isColumnOperation(id: AesOpId): boolean {
  return id === "mix" || id === "inv-mix";
}

// One byte of the S-box, FIPS 197 section 5.1.1.
export function subByte(value: number): number {
  return at(SBOX, value);
}

// One byte of the inverse S-box, FIPS 197 section 5.3.2.
export function invSubByte(value: number): number {
  return at(INV_SBOX, value);
}

// The byte of round key `round` at `index`, using the same layout as AddRoundKey: index is row + 4 * column
// of the round key, and the column is the word 4 * round + column.
function roundKeyByte(
  words: Uint32Array,
  round: number,
  index: number,
): number {
  const word = at(words, 4 * round + (index >>> 2));
  return (word >>> (24 - 8 * (index & 3))) & 0xff;
}

// One unit of a byte-level replay: one byte, or one column for the mix operations.
export interface AesByteUnit {
  // Index of the operation in run.steps. The start step has no units.
  operation: number;
  // Position inside the operation: the byte index for a byte operation, the column for a mix operation.
  unit: number;
  // The state indices this unit writes: one byte, or the four bytes of one column.
  writes: readonly number[];
  // The whole 16-byte state after this unit. Bytes the operation has not reached keep their value from
  // before the operation, so every step holds a complete state.
  state: Uint8Array;
}

// The value one byte operation writes to `index`. Every read comes from the operation's before state,
// so a ShiftRows byte is correct even after an earlier unit has overwritten its source.
function byteOperationValue(
  op: AesStateStep,
  words: Uint32Array,
  index: number,
): number {
  const source = op.before;
  switch (op.id) {
    case "sub":
    case "sub-last":
      return subByte(at(source, index));
    case "inv-sub":
    case "inv-sub-last":
      return invSubByte(at(source, index));
    case "shift":
    case "shift-last":
      return at(source, shiftSourceIndex(index, false));
    case "inv-shift":
    case "inv-shift-last":
      return at(source, shiftSourceIndex(index, true));
    case "ark0":
    case "ark":
    case "ark-last":
      return at(source, index) ^ roundKeyByte(words, op.round, index);
    default:
      throw new RangeError(`operation ${op.id} is not a byte operation`);
  }
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

// Replays every operation one byte at a time (one column for the mix operations), recording the whole
// state after each unit. The last unit of each operation must equal that operation's after state, or the
// replay throws, so a byte trace cannot disagree with the engine without a visible error.
export function replayStates(run: AesRun): AesByteUnit[] {
  const units: AesByteUnit[] = [];
  run.steps.forEach((op, operation) => {
    if (op.id === "load") {
      return;
    }
    const working = Uint8Array.from(op.before);
    const column = isColumnOperation(op.id);
    const count = column ? 4 : 16;
    for (let unit = 0; unit < count; unit++) {
      let writes: number[];
      if (column) {
        const start = 4 * unit;
        writes = [start, start + 1, start + 2, start + 3];
        const source = op.before.subarray(start, start + 4);
        const out = op.id === "mix" ? mixColumn(source) : invMixColumn(source);
        out.forEach((value, row) => {
          working[start + row] = value;
        });
      } else {
        writes = [unit];
        working[unit] = byteOperationValue(op, run.words, unit);
      }
      units.push({ operation, unit, writes, state: Uint8Array.from(working) });
    }
    if (!sameBytes(working, op.after)) {
      throw new Error("byte replay disagrees with operation state");
    }
  });
  return units;
}

// The 16 bytes of every round key in order, round 0 first. Byte i of round r is at index 16 * r + i,
// the same index AddRoundKey uses for the state.
export function roundKeyBytes(words: Uint32Array): number[] {
  const bytes: number[] = [];
  for (let i = 0; i < words.length; i++) {
    const word = at(words, i);
    bytes.push(
      (word >>> 24) & 0xff,
      (word >>> 16) & 0xff,
      (word >>> 8) & 0xff,
      word & 0xff,
    );
  }
  return bytes;
}
