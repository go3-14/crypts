// Pure Hill cipher maths. No DOM, no React, no routing imports (the engine tsconfig has no DOM lib).
// Hill works on blocks of 2 or 3 letters in column-vector form (D-15): each block b becomes K b, mod 26.
// A key with no inverse mod 26 is refused, never changed (D-16). Refusals are values; encrypt and decrypt
// throw a HillKeyError only when they are given a key that the check refuses.

import { gcd, inverseMultiplier } from "./affine";

const ALPHABET_SIZE = 26;
// The letter X (index 23) pads an odd final block.
const PAD_INDEX = 23;

export type HillSize = 2 | 3;

// A key is an array of rows. For size 3 it is 3 rows of 3 whole numbers from 0 to 25.
export type HillKey = number[][];

export type HillRefusal =
  | {
      ok: false;
      reason: "no-inverse";
      determinant: number;
      factor: number;
      message: string;
    }
  | { ok: false; reason: "bad-entry"; message: string };

export interface HillKeyOk {
  ok: true;
  size: HillSize;
  determinant: number;
}

export type HillKeyCheck = HillKeyOk | HillRefusal;

// A typed error for a key that hillCheckKey refuses. The engine throws it and never changes the key.
export class HillKeyError extends RangeError {
  readonly code = "invalid-hill-key";
  readonly refusal: HillRefusal;

  constructor(refusal: HillRefusal) {
    super(refusal.message);
    this.name = "HillKeyError";
    this.refusal = refusal;
  }
}

// The residue of n mod 26, from 0 to 25.
export function mod26(n: number): number {
  return ((n % ALPHABET_SIZE) + ALPHABET_SIZE) % ALPHABET_SIZE;
}

// The size of a square key of 2 or 3 rows, or null for any other shape.
function shapeOf(key: HillKey): HillSize | null {
  if (key.length === 2 && key.every((row) => row.length === 2)) return 2;
  if (key.length === 3 && key.every((row) => row.length === 3)) return 3;
  return null;
}

// The first entry that is not a whole number from 0 to 25, as a refusal, or null when every entry is valid.
function entryRefusal(key: HillKey): HillRefusal | null {
  for (let r = 0; r < key.length; r += 1) {
    const row = key[r] ?? [];
    for (let c = 0; c < row.length; c += 1) {
      const value = row[c];
      if (
        value === undefined ||
        !Number.isInteger(value) ||
        value < 0 ||
        value > 25
      ) {
        return {
          ok: false,
          reason: "bad-entry",
          message: `Row ${r + 1}, column ${c + 1} must be a whole number from 0 to 25, found ${String(value)}`,
        };
      }
    }
  }
  return null;
}

// The adjugate mod 26: the transpose of the cofactor matrix. For a key K, K times adj(K) is det(K) times the
// identity, so the inverse is det^-1 times adj(K).
function adjugate(key: HillKey, size: HillSize): number[][] {
  const m = (r: number, c: number): number => key[r]?.[c] ?? 0;
  if (size === 2) {
    return [
      [m(1, 1), -m(0, 1)],
      [-m(1, 0), m(0, 0)],
    ].map((row) => row.map(mod26));
  }
  return [
    [
      m(1, 1) * m(2, 2) - m(1, 2) * m(2, 1),
      -(m(0, 1) * m(2, 2) - m(0, 2) * m(2, 1)),
      m(0, 1) * m(1, 2) - m(0, 2) * m(1, 1),
    ],
    [
      -(m(1, 0) * m(2, 2) - m(1, 2) * m(2, 0)),
      m(0, 0) * m(2, 2) - m(0, 2) * m(2, 0),
      -(m(0, 0) * m(1, 2) - m(0, 2) * m(1, 0)),
    ],
    [
      m(1, 0) * m(2, 1) - m(1, 1) * m(2, 0),
      -(m(0, 0) * m(2, 1) - m(0, 1) * m(2, 0)),
      m(0, 0) * m(1, 1) - m(0, 1) * m(1, 0),
    ],
  ].map((row) => row.map(mod26));
}

// The determinant mod 26, taken from the first row of K times the first column of adj(K).
function determinantOf(key: HillKey, size: HillSize): number {
  const adj = adjugate(key, size);
  let sum = 0;
  for (let j = 0; j < size; j += 1) {
    sum += (key[0]?.[j] ?? 0) * (adj[j]?.[0] ?? 0);
  }
  return mod26(sum);
}

// Throws a HillKeyError when the key is not a valid 2 by 2 or 3 by 3 key with an inverse mod 26.
function requireValidKey(key: HillKey): HillKeyOk {
  const check = hillCheckKey(key);
  if (!check.ok) throw new HillKeyError(check);
  return check;
}

// Upper-case A to Z only. Every other character is dropped. Only ASCII letters are read, so no locale casing applies.
export function letterIndexes(text: string): number[] {
  const out: number[] = [];
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code >= 65 && code <= 90) out.push(code - 65);
    else if (code >= 97 && code <= 122) out.push(code - 97);
  }
  return out;
}

// The letters of the text, with an incomplete final block padded with X. Used by encrypt, decrypt and the
// changed-outputs helper, so every one of them agrees on where each block starts.
function paddedLetters(text: string, size: HillSize): number[] {
  const letters = letterIndexes(text);
  while (letters.length % size !== 0) letters.push(PAD_INDEX);
  return letters;
}

// Multiplies each block of letters by the matrix, mod 26, in column-vector form.
function applyBlocks(
  letters: number[],
  size: HillSize,
  matrix: number[][],
): string {
  let out = "";
  for (let start = 0; start < letters.length; start += size) {
    for (let r = 0; r < size; r += 1) {
      let sum = 0;
      for (let c = 0; c < size; c += 1) {
        sum += (matrix[r]?.[c] ?? 0) * (letters[start + c] ?? 0);
      }
      out += String.fromCharCode(65 + mod26(sum));
    }
  }
  return out;
}

// The inverse of an invertible matrix mod 26: det^-1 times the adjugate. The caller checks that the determinant
// has an inverse; an invertible matrix is never changed to make it work.
function matrixInverse(matrix: number[][], size: HillSize): number[][] {
  const inverseDeterminant = inverseMultiplier(determinantOf(matrix, size));
  return adjugate(matrix, size).map((row) =>
    row.map((value) => mod26(inverseDeterminant * value)),
  );
}

// The product of two size by size matrices, mod 26.
function multiplyMatrices(
  left: number[][],
  right: number[][],
  size: HillSize,
): number[][] {
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      let sum = 0;
      for (let j = 0; j < size; j += 1) {
        sum += (left[r]?.[j] ?? 0) * (right[j]?.[c] ?? 0);
      }
      return mod26(sum);
    }),
  );
}

// A size by size matrix whose columns are the blocks of letters, one block per column.
function matrixFromBlocks(letters: number[], size: HillSize): number[][] {
  return Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => letters[c * size + r] ?? 0),
  );
}

// The determinant mod 26 of a key. It does not check the key; use hillCheckKey for that.
// A key whose shape is not 2 by 2 or 3 by 3 throws a HillKeyError.
export function hillDeterminant(key: HillKey): number {
  const size = shapeOf(key);
  if (size === null) {
    throw new HillKeyError({
      ok: false,
      reason: "bad-entry",
      message: "A Hill key is a 2 by 2 or a 3 by 3 square of rows",
    });
  }
  return determinantOf(key, size);
}

// Checks a key without changing it. A key is refused when its shape is wrong, when an entry is not a whole
// number from 0 to 25, or when its determinant shares a factor with 26. The refusal names the determinant
// and that factor (gcd with 26, which is 2, 13 or 26).
export function hillCheckKey(key: HillKey): HillKeyCheck {
  const size = shapeOf(key);
  if (size === null) {
    return {
      ok: false,
      reason: "bad-entry",
      message: "A Hill key is a 2 by 2 or a 3 by 3 square of rows",
    };
  }
  const bad = entryRefusal(key);
  if (bad !== null) return bad;
  const determinant = determinantOf(key, size);
  const factor = gcd(determinant, ALPHABET_SIZE);
  if (factor !== 1) {
    return {
      ok: false,
      reason: "no-inverse",
      determinant,
      factor,
      message: `The determinant is ${determinant}, which shares the factor ${factor} with 26, so this key has no inverse. Choose a key whose determinant has no factor in common with 26.`,
    };
  }
  return { ok: true, size, determinant };
}

// The result of the known-plaintext solve. A cannot-solve refusal names the determinant and its factor with 26:
// of the plaintext matrix when it has no inverse, or of the solved key when the ciphertext blocks cannot come from
// an invertible key. A block-count refusal means the texts do not hold size blocks of size letters.
export type HillSolveResult =
  | { ok: true; key: number[][]; determinant: number }
  | {
      ok: false;
      reason: "cannot-solve";
      // Which texts make the refusal: the plaintext matrix has no inverse, or the ciphertext blocks give a key that has none.
      side: "plaintext" | "ciphertext";
      determinant: number;
      factor: number;
      message: string;
    }
  | { ok: false; reason: "block-count"; message: string };

// Recovers the key from known plaintext. The plaintext blocks form the matrix P, one block per column, and the
// ciphertext blocks form C the same way. Then K = C P^-1, mod 26. Both texts must hold exactly size blocks of
// size letters. When P has no inverse mod 26, the solve refuses; it never returns a key for that case.
export function hillSolveKey(
  plainText: string,
  cipherText: string,
  size: HillSize,
): HillSolveResult {
  const plain = letterIndexes(plainText);
  const cipher = letterIndexes(cipherText);
  if (plain.length !== size * size || cipher.length !== size * size) {
    return {
      ok: false,
      reason: "block-count",
      message: `The known-plaintext solve needs exactly ${size} blocks of ${size} letters in both texts, found ${plain.length} and ${cipher.length} letters`,
    };
  }
  const plainMatrix = matrixFromBlocks(plain, size);
  const determinant = determinantOf(plainMatrix, size);
  const factor = gcd(determinant, ALPHABET_SIZE);
  if (factor !== 1) {
    return {
      ok: false,
      reason: "cannot-solve",
      side: "plaintext",
      determinant,
      factor,
      message: `The plaintext blocks have determinant ${determinant}, which shares the factor ${factor} with 26, so they cannot be inverted and the key cannot be found. Use plaintext blocks whose matrix has no factor in common with 26.`,
    };
  }
  const key = multiplyMatrices(
    matrixFromBlocks(cipher, size),
    matrixInverse(plainMatrix, size),
    size,
  );
  // A key with no inverse cannot encrypt or decrypt, so it is never reported as the answer (review A-07). This happens
  // when the ciphertext blocks are dependent, for example all A.
  if (!hillCheckKey(key).ok) {
    const keyDeterminant = hillDeterminant(key);
    const keyFactor = gcd(keyDeterminant, ALPHABET_SIZE);
    return {
      ok: false,
      reason: "cannot-solve",
      side: "ciphertext",
      determinant: keyDeterminant,
      factor: keyFactor,
      message: `The solved key has determinant ${keyDeterminant} mod 26, so it has no inverse and the key cannot be found. The ciphertext blocks do not come from an invertible key.`,
    };
  }
  return { ok: true, key, determinant };
}

// Encrypts the letters of the text in blocks of the key's size. Non-letters are dropped and the final block
// is padded with X. A key that hillCheckKey refuses throws a HillKeyError.
export function hillEncryptBlocks(text: string, key: HillKey): string {
  const { size } = requireValidKey(key);
  return applyBlocks(paddedLetters(text, size), size, key);
}

// Decrypts the letters of the text in blocks of the key's size, using the inverse key mod 26. The output keeps
// any X padding. A key that hillCheckKey refuses throws a HillKeyError.
export function hillDecryptBlocks(text: string, key: HillKey): string {
  const { size } = requireValidKey(key);
  return applyBlocks(paddedLetters(text, size), size, matrixInverse(key, size));
}

// The output positions that change when the letter at one position of the padded text changes by one step.
// Output r depends on input c exactly when K[r][c] is not 0 mod 26, so the result lists those rows of the
// block that holds the position. Positions are indexes into the padded letters, which are also the output
// indexes, so the result can be used to draw the link.
export function hillChangedOutputs(
  text: string,
  key: HillKey,
  position: number,
): number[] {
  const { size } = requireValidKey(key);
  const letters = paddedLetters(text, size);
  if (
    !Number.isInteger(position) ||
    position < 0 ||
    position >= letters.length
  ) {
    throw new RangeError(
      `position ${String(position)} is outside the ${letters.length} padded letters`,
    );
  }
  const blockStart = position - (position % size);
  const column = position % size;
  const changed: number[] = [];
  for (let r = 0; r < size; r += 1) {
    if (mod26(key[r]?.[column] ?? 0) !== 0) changed.push(blockStart + r);
  }
  return changed;
}
