// RC4, with the state size as a parameter (D-24). 256 values is the real cipher, tested against RFC 6229. 16 values
// is a teaching size that runs the same code. The step player uses the same two operations as the full cipher.

export type Rc4Size = 16 | 256;

export const RC4_SIZE: Rc4Size = 256;
export const RC4_TEACHING_SIZE: Rc4Size = 16;

export const initialPermutation = (size: Rc4Size): Uint8Array =>
  Uint8Array.from({ length: size }, (_, value) => value);

function swap(state: Uint8Array, i: number, j: number): void {
  const held = state[i]!;
  state[i] = state[j]!;
  state[j] = held;
}

// One key schedule step. It changes the state and returns the new j. Both sizes are powers of two, so the mask is
// the same as the remainder.
export function scheduleStep(
  state: Uint8Array,
  key: Uint8Array,
  i: number,
  j: number,
): number {
  const next = (j + state[i]! + key[i % key.length]!) & (state.length - 1);
  swap(state, i, next);
  return next;
}

export interface OutputStep {
  i: number;
  j: number;
  // Where the output value is read, and the value.
  at: number;
  value: number;
}

// One output step. It changes the state and gives the new pointers and the keystream value.
export function outputStep(
  state: Uint8Array,
  i: number,
  j: number,
): OutputStep {
  const mask = state.length - 1;
  const nextI = (i + 1) & mask;
  const nextJ = (j + state[nextI]!) & mask;
  swap(state, nextI, nextJ);
  const at = (state[nextI]! + state[nextJ]!) & mask;
  return { i: nextI, j: nextJ, at, value: state[at]! };
}

function checkKey(key: Uint8Array, size: Rc4Size): void {
  if (key.length < 1 || key.length > size) {
    throw new RangeError(`the key needs 1 to ${size} values`);
  }
  if (key.some((value) => value >= size)) {
    throw new RangeError(`every key value must be below ${size}`);
  }
}

export function schedule(key: Uint8Array, size: Rc4Size): Uint8Array {
  checkKey(key, size);
  const state = initialPermutation(size);
  let j = 0;
  for (let i = 0; i < size; i += 1) j = scheduleStep(state, key, i, j);
  return state;
}

export function rc4Keystream(
  key: Uint8Array,
  length: number,
  size: Rc4Size = RC4_SIZE,
): Uint8Array {
  const state = schedule(key, size);
  const stream = new Uint8Array(length);
  let i = 0;
  let j = 0;
  for (let n = 0; n < length; n += 1) {
    const step = outputStep(state, i, j);
    i = step.i;
    j = step.j;
    stream[n] = step.value;
  }
  return stream;
}

export function rc4Xor(
  key: Uint8Array,
  data: Uint8Array,
  size: Rc4Size = RC4_SIZE,
): Uint8Array {
  const stream = rc4Keystream(key, data.length, size);
  return data.map((value, n) => value ^ stream[n]!);
}

// The teaching size works on hex digits: each byte becomes its high digit, then its low digit.
export const toDigits = (bytes: Uint8Array): Uint8Array =>
  Uint8Array.from([...bytes].flatMap((byte) => [byte >> 4, byte & 15]));

export function fromDigits(digits: Uint8Array): Uint8Array {
  return Uint8Array.from(
    { length: digits.length >> 1 },
    (_, n) => (digits[2 * n]! << 4) | digits[2 * n + 1]!,
  );
}

// Adds the second keystream byte of each key to the counts. The keys lie end to end in one array. One state array is
// reused, because a run covers tens of thousands of keys.
export function countSecondBytes(
  keys: Uint8Array,
  keyLength: number,
  counts: number[],
): void {
  if (keyLength < 1 || keyLength > 256 || keys.length % keyLength !== 0) {
    throw new RangeError("the keys must all have the given length");
  }
  const identity = initialPermutation(RC4_SIZE);
  const state = new Uint8Array(RC4_SIZE);
  for (let from = 0; from < keys.length; from += keyLength) {
    state.set(identity);
    const key = keys.subarray(from, from + keyLength);
    let j = 0;
    for (let i = 0; i < RC4_SIZE; i += 1) j = scheduleStep(state, key, i, j);
    const first = outputStep(state, 0, 0);
    const second = outputStep(state, first.i, first.j).value;
    counts[second] = (counts[second] ?? 0) + 1;
  }
}
