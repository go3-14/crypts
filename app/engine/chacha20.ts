// ChaCha20 as RFC 8439 defines it: a 96-bit nonce and a 32-bit block counter. The step player and every demo run
// this same code.
export const CHACHA_KEY_BYTES = 32;
export const CHACHA_NONCE_BYTES = 12;
export const CHACHA_BLOCK_BYTES = 64;
export const CHACHA_ROUNDS = 20;
export const CHACHA_COUNTER_MAX = 0xffffffff;

export type QuarterCells = readonly [number, number, number, number];

// The words each quarter round mixes. The first four are the columns (odd rounds), the last four the diagonals
// (even rounds).
export const QUARTERS: readonly QuarterCells[] = [
  [0, 4, 8, 12],
  [1, 5, 9, 13],
  [2, 6, 10, 14],
  [3, 7, 11, 15],
  [0, 5, 10, 15],
  [1, 6, 11, 12],
  [2, 7, 8, 13],
  [3, 4, 9, 14],
];

// One operation of a quarter round. The numbers are places in QuarterCells: 0 is a, 1 is b, 2 is c and 3 is d.
export type QuarterOp =
  | { kind: "add" | "xor"; to: number; from: number }
  | { kind: "rotate"; to: number; bits: number };

export const QUARTER_OPS: readonly QuarterOp[] = (
  [
    [0, 1, 3, 16],
    [2, 3, 1, 12],
    [0, 1, 3, 8],
    [2, 3, 1, 7],
  ] as const
).flatMap(([sum, addend, mixed, bits]): QuarterOp[] => [
  { kind: "add", to: sum, from: addend },
  { kind: "xor", to: mixed, from: sum },
  { kind: "rotate", to: mixed, bits },
]);

export function applyQuarterOp(
  state: Uint32Array,
  cells: QuarterCells,
  op: QuarterOp,
): void {
  const to = cells[op.to] ?? 0;
  const value = state[to] ?? 0;
  if (op.kind === "rotate") {
    state[to] = (value << op.bits) | (value >>> (32 - op.bits));
    return;
  }
  const other = state[cells[op.from] ?? 0] ?? 0;
  // A Uint32Array keeps the low 32 bits, which is addition modulo 2^32.
  state[to] = op.kind === "add" ? value + other : value ^ other;
}

export function quarterRound(state: Uint32Array, cells: QuarterCells): void {
  for (const op of QUARTER_OPS) applyQuarterOp(state, cells, op);
}

// The cells of each quarter round of a round. Rounds count from 1.
export function quartersOfRound(round: number): readonly QuarterCells[] {
  return round % 2 === 1 ? QUARTERS.slice(0, 4) : QUARTERS.slice(4);
}

// "expand 32-byte k" read as four little-endian words.
const CONSTANTS = [0x61707865, 0x3320646e, 0x79622d32, 0x6b206574];

function wordAt(bytes: Uint8Array, offset: number): number {
  return (
    ((bytes[offset] ?? 0) |
      ((bytes[offset + 1] ?? 0) << 8) |
      ((bytes[offset + 2] ?? 0) << 16) |
      ((bytes[offset + 3] ?? 0) << 24)) >>>
    0
  );
}

export function initialState(
  key: Uint8Array,
  counter: number,
  nonce: Uint8Array,
): Uint32Array {
  if (key.length !== CHACHA_KEY_BYTES) {
    throw new RangeError(`the key has ${key.length} bytes, not 32`);
  }
  if (nonce.length !== CHACHA_NONCE_BYTES) {
    throw new RangeError(`the nonce has ${nonce.length} bytes, not 12`);
  }
  if (
    !Number.isInteger(counter) ||
    counter < 0 ||
    counter > CHACHA_COUNTER_MAX
  ) {
    throw new RangeError(`the counter ${counter} is not a 32-bit number`);
  }
  const state = new Uint32Array(16);
  state.set(CONSTANTS);
  for (let i = 0; i < 8; i++) state[4 + i] = wordAt(key, 4 * i);
  state[12] = counter;
  for (let i = 0; i < 3; i++) state[13 + i] = wordAt(nonce, 4 * i);
  return state;
}

export function addStates(a: Uint32Array, b: Uint32Array): Uint32Array {
  return a.map((word, i) => word + (b[i] ?? 0));
}

// Each word gives four bytes, the lowest first.
export function stateBytes(state: Uint32Array): Uint8Array {
  return Uint8Array.from(
    { length: 4 * state.length },
    (_, i) => (state[i >> 2] ?? 0) >>> (8 * (i % 4)),
  );
}

export interface ChachaBlock {
  initial: Uint32Array;
  // After the 20 rounds, before the starting state is added.
  mixed: Uint32Array;
  final: Uint32Array;
  keystream: Uint8Array;
}

export function chachaBlock(
  key: Uint8Array,
  counter: number,
  nonce: Uint8Array,
): ChachaBlock {
  const initial = initialState(key, counter, nonce);
  const mixed = initial.slice();
  for (let round = 1; round <= CHACHA_ROUNDS; round++) {
    for (const cells of quartersOfRound(round)) quarterRound(mixed, cells);
  }
  const final = addStates(mixed, initial);
  return { initial, mixed, final, keystream: stateBytes(final) };
}

// The keystream from the given counter on. A counter that would pass 32 bits is refused, because wrapping to 0
// would repeat a keystream.
export function chachaKeystream(
  key: Uint8Array,
  counter: number,
  nonce: Uint8Array,
  length: number,
): Uint8Array {
  const out = new Uint8Array(length);
  for (let at = 0, block = counter; at < length; at += 64, block++) {
    const { keystream } = chachaBlock(key, block, nonce);
    out.set(keystream.subarray(0, length - at), at);
  }
  return out;
}

export function chacha20Xor(
  key: Uint8Array,
  counter: number,
  nonce: Uint8Array,
  data: Uint8Array,
): Uint8Array {
  const stream = chachaKeystream(key, counter, nonce, data.length);
  return data.map((byte, i) => byte ^ (stream[i] ?? 0));
}
