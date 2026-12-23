// Pure AES engine (FIPS 197). No DOM, no React, no routing imports (enforced by Oxlint).
// The state is column-major: index is row + 4 * column, so the 16 input bytes fill column 0
// first and byte 0 is row 0, column 0. Every operation returns a new array; nothing is mutated.
//
// Only encryption is implemented here. The key-size table and the key expansion cover all
// three key sizes, so decryption can be added without changing them.

export type AesKeySize = 128 | 192 | 256;

// Rounds for each key size, from FIPS 197 Table 3.
export const NR_BY_KEY_SIZE: Readonly<Record<AesKeySize, number>> = {
  128: 10,
  192: 12,
  256: 14,
};

// One id per operation the encrypt listing names. Ids are the listing ids, never line numbers.
export type AesOpId =
  | "load"
  | "ark0"
  | "sub"
  | "shift"
  | "mix"
  | "ark"
  | "sub-last"
  | "shift-last"
  | "ark-last";

// The state before and after one operation. Both are 16 bytes in column-major order.
export interface AesStateStep {
  id: AesOpId;
  round: number;
  before: Uint8Array;
  after: Uint8Array;
}

export interface AesEncryptRun {
  nr: number;
  // Round keys as big-endian words: (Nr + 1) * 4 words. Round r uses words 4r to 4r + 3.
  words: Uint32Array;
  // The start position (load) followed by every operation, in execution order.
  steps: AesStateStep[];
  output: Uint8Array;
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

// Reads one element. Throws instead of returning undefined, so an index bug cannot pass silently.
function at(values: ArrayLike<number>, index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new RangeError(`index ${index} is outside the array`);
  }
  return value;
}

function keyWords(keyLength: number): number {
  if (keyLength === 16) {
    return 4;
  }
  if (keyLength === 24) {
    return 6;
  }
  if (keyLength === 32) {
    return 8;
  }
  throw new RangeError(
    `AES key must be 16, 24 or 32 bytes, found ${keyLength}`,
  );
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

// Row r moves left by r columns. Row 0 stays put.
function shiftRows(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      next[row + 4 * col] = at(state, row + 4 * ((col + row) % 4));
    }
  }
  return next;
}

// Each column is multiplied by the fixed matrix [02 03 01 01; 01 02 03 01; 01 01 02 03; 03 01 01 02].
function mixColumns(state: Uint8Array): Uint8Array {
  const next = new Uint8Array(16);
  for (let col = 0; col < 4; col++) {
    const a0 = at(state, 4 * col);
    const a1 = at(state, 4 * col + 1);
    const a2 = at(state, 4 * col + 2);
    const a3 = at(state, 4 * col + 3);
    next[4 * col] = gmul(a0, 2) ^ gmul(a1, 3) ^ a2 ^ a3;
    next[4 * col + 1] = a0 ^ gmul(a1, 2) ^ gmul(a2, 3) ^ a3;
    next[4 * col + 2] = a0 ^ a1 ^ gmul(a2, 2) ^ gmul(a3, 3);
    next[4 * col + 3] = gmul(a0, 3) ^ a1 ^ a2 ^ gmul(a3, 2);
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
export function encryptStates(
  key: Uint8Array,
  block: Uint8Array,
): AesEncryptRun {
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
