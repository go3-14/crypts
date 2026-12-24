// Pure affine maths. No DOM, no React, no routing imports (enforced by Oxlint and the engine tsconfig).
// The Caesar functions stay in monoalphabetic.ts. This file holds the affine cipher and its key rules.
// Each letter x (0 to 25) becomes a x + b, mod 26. The multiplier a must have no common factor with 26,
// so that a has an inverse and the map can be undone (D-04: an invalid a is refused, never changed).

const ALPHABET_SIZE = 26;

// The twelve multipliers with no common factor with 26, in ascending order.
const VALID_MULTIPLIERS: readonly number[] = [
  1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25,
];

// Why a key value is refused. "not-whole" covers a fraction or NaN, "out-of-range" a whole number
// outside 0 to 25, and "shares-factor" a multiplier with a common factor with 26. "not-letter" is a
// typed letter for the two-pair solve that is not one letter from A to Z.
export type AffineKeyReason =
  "not-whole" | "out-of-range" | "shares-factor" | "not-letter";

// Which input was refused: the key fields a and b, or the four letters of the two-pair solve.
export type AffineKeyField = "a" | "b" | "p1" | "c1" | "p2" | "c2";

function affineKeyMessage(
  field: AffineKeyField,
  value: number | string,
  reason: AffineKeyReason,
): string {
  if (reason === "not-letter") {
    return `${field} must be one letter from A to Z, found "${String(value)}"`;
  }
  if (reason === "not-whole") {
    return `${field} must be a whole number, found ${String(value)}`;
  }
  if (reason === "out-of-range") {
    return `${field} must be a whole number from 0 to 25, found ${String(value)}`;
  }
  return `a must have no common factor with 26, found ${String(value)}`;
}

// A typed error for a refused affine key or letter. The engine throws it and never changes the value.
export class AffineKeyError extends RangeError {
  readonly code = "invalid-affine-key";
  readonly field: AffineKeyField;
  readonly value: number | string;
  readonly reason: AffineKeyReason;

  constructor(
    field: AffineKeyField,
    value: number | string,
    reason: AffineKeyReason,
  ) {
    super(affineKeyMessage(field, value, reason));
    this.name = "AffineKeyError";
    this.field = field;
    this.value = value;
    this.reason = reason;
  }
}

// The greatest common divisor of two whole numbers, by Euclid's method.
export function gcd(x: number, y: number): number {
  let a = Math.abs(x);
  let b = Math.abs(y);
  while (b !== 0) {
    const rest = a % b;
    a = b;
    b = rest;
  }
  return a;
}

// The multipliers that have no common factor with 26: 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25.
export function validMultipliers(): number[] {
  return [...VALID_MULTIPLIERS];
}

// True for a whole number from 1 to 25 with no common factor with 26. Every other value is refused.
export function isValidMultiplier(a: number): boolean {
  return (
    Number.isInteger(a) && a >= 1 && a <= 25 && gcd(a, ALPHABET_SIZE) === 1
  );
}

// Throws an AffineKeyError when the value is not a whole number from 0 to 25. Rounding never happens.
function assertWhole(field: "a" | "b", value: number): void {
  if (!Number.isInteger(value)) {
    throw new AffineKeyError(field, value, "not-whole");
  }
  if (value < 0 || value > 25) {
    throw new AffineKeyError(field, value, "out-of-range");
  }
}

// The multiplier must be a whole number from 0 to 25 with no common factor with 26.
function assertMultiplier(a: number): void {
  assertWhole("a", a);
  if (gcd(a, ALPHABET_SIZE) !== 1) {
    throw new AffineKeyError("a", a, "shares-factor");
  }
}

// Checks a full key for encrypt and decrypt. a is checked first, then b. The trace calls it too, so
// a trace is never built for a key the engine would refuse.
export function assertAffineKey(a: number, b: number): void {
  assertMultiplier(a);
  assertWhole("b", b);
}

// The inverse of a valid multiplier mod 26: the x from 1 to 25 with a x = 1 (mod 26). Found by trying
// every x, which is exact for a modulus of 26. An invalid multiplier throws an AffineKeyError.
export function inverseMultiplier(a: number): number {
  assertMultiplier(a);
  for (let x = 1; x < ALPHABET_SIZE; x++) {
    if ((a * x) % ALPHABET_SIZE === 1) {
      return x;
    }
  }
  throw new AffineKeyError("a", a, "shares-factor");
}

// The remainder mod 26, always from 0 to 25, also for a negative input.
function mod26(n: number): number {
  return ((n % ALPHABET_SIZE) + ALPHABET_SIZE) % ALPHABET_SIZE;
}

// Fold a code point to its position in the alphabet, keeping the case in the output. Returns -1 for
// anything that is not an ASCII letter. String.prototype.toUpperCase is not used, because it changes
// the length of some accented letters.
function letterIndexOf(code: number): number {
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  return -1;
}

// Replaces each ASCII letter with the letter at the position step returns. Upper case stays upper
// case and lower case stays lower case. Every other code point is copied unchanged.
function mapLetters(text: string, step: (index: number) => number): string {
  let out = "";
  for (const ch of Array.from(text)) {
    const code = ch.codePointAt(0) ?? -1;
    const index = letterIndexOf(code);
    if (index < 0) {
      out += ch;
      continue;
    }
    const base = code <= 90 ? 65 : 97;
    out += String.fromCharCode(base + step(index));
  }
  return out;
}

// Each letter p becomes (a p + b) mod 26. A key with a shared factor, or a value that is not a whole
// number from 0 to 25, throws an AffineKeyError. A = 25 and b = 25 is Atbash.
export function encryptAffine(text: string, a: number, b: number): string {
  assertAffineKey(a, b);
  return mapLetters(text, (p) => (a * p + b) % ALPHABET_SIZE);
}

// Each letter c becomes a^-1 (c - b) mod 26. The same key checks as encryptAffine apply.
export function decryptAffine(text: string, a: number, b: number): string {
  assertAffineKey(a, b);
  const inverse = inverseMultiplier(a);
  return mapLetters(text, (c) => (inverse * mod26(c - b)) % ALPHABET_SIZE);
}

// Atbash, the affine cipher with a = 25 and b = 25: A becomes Z, B becomes Y, and so on (MONO-02). It
// is its own inverse, because 25 times 25 is 1 mod 26. The mapping is the one encryptAffine makes, so
// there is one implementation of the mirror.
export function atbash(text: string): string {
  return encryptAffine(text, 25, 25);
}

// One valid key: a is one of the twelve multipliers and b is a shift from 0 to 25.
export interface AffineKey {
  a: number;
  b: number;
}

// Every valid key, 12 multipliers times 26 shifts = 312, in ascending a and then ascending b.
export function listAffineKeys(): AffineKey[] {
  const keys: AffineKey[] = [];
  for (const a of VALID_MULTIPLIERS) {
    for (let b = 0; b < ALPHABET_SIZE; b++) {
      keys.push({ a, b });
    }
  }
  return keys;
}

// The index of one letter from A to Z, in either case. Anything else throws an AffineKeyError.
function letterIndex(field: AffineKeyField, letter: string): number {
  const index = letter.length === 1 ? letterIndexOf(letter.charCodeAt(0)) : -1;
  if (index < 0) {
    throw new AffineKeyError(field, letter, "not-letter");
  }
  return index;
}

// zero: no key fits both pairs. one: exactly one key fits. several: more than one key fits.
export type AffineSolveOutcome = "zero" | "one" | "several";

export interface AffineSolveResult {
  outcome: AffineSolveOutcome;
  // The valid keys that fit both pairs, in listAffineKeys order. Candidates only, never a true key.
  keys: AffineKey[];
  // How many values of a with a common factor with 26 also fit both pairs. Each one is refused, so
  // it is counted here and never listed as a key (D-04).
  rejectedCount: number;
  // True when the two plaintext letters are the same letter but the cipher letters differ.
  conflict: boolean;
}

// Solves the two known letter pairs (D-03). Subtracting c = a p + b for the two pairs gives
// e = a d (mod 26), where d = p1 - p2 and e = c1 - c2. Each valid multiplier is tried in turn, so
// the result never relies on a modular inverse. Each candidate b = c1 - a p1 is checked against
// both pairs. Letters are the typed fields p1, c1, p2 and c2, and any other input throws.
export function solveFromPairs(
  p1: string,
  c1: string,
  p2: string,
  c2: string,
): AffineSolveResult {
  const plainOne = letterIndex("p1", p1);
  const cipherOne = letterIndex("c1", c1);
  const plainTwo = letterIndex("p2", p2);
  const cipherTwo = letterIndex("c2", c2);
  const d = mod26(plainOne - plainTwo);
  const e = mod26(cipherOne - cipherTwo);

  const keys: AffineKey[] = [];
  for (const a of VALID_MULTIPLIERS) {
    if (mod26(a * d - e) !== 0) continue;
    const b = mod26(cipherOne - a * plainOne);
    if (mod26(a * plainTwo + b - cipherTwo) === 0) {
      keys.push({ a, b });
    }
  }

  // The same two checks for every a that a common factor with 26 would refuse (0 and the even and
  // multiple-of-13 values). Each such a gives at most one b, so counting the a values is enough.
  let rejectedCount = 0;
  for (let a = 0; a < ALPHABET_SIZE; a++) {
    if (isValidMultiplier(a)) continue;
    if (mod26(a * d - e) === 0) rejectedCount++;
  }

  let outcome: AffineSolveOutcome = "several";
  if (keys.length === 0) {
    outcome = "zero";
  } else if (keys.length === 1) {
    outcome = "one";
  }

  return {
    outcome,
    keys,
    rejectedCount,
    conflict: plainOne === plainTwo && cipherOne !== cipherTwo,
  };
}

// One plaintext letter and the cipher letter it maps to with the key. The indexes run from 0 to 25.
export interface AffinePair {
  plain: string;
  cipher: string;
  plainIndex: number;
  cipherIndex: number;
}

// A cipher letter that two or more plaintext letters reach. Such a letter cannot be decrypted.
export interface AffineCollision {
  cipher: string;
  cipherIndex: number;
  // The plaintext letters that reach this cipher letter, in alphabet order.
  plain: string[];
}

export interface AffineMapping {
  // One pair for each plaintext letter, in alphabet order.
  pairs: AffinePair[];
  // Every cipher letter reached by more than one plaintext letter, in alphabet order.
  collisions: AffineCollision[];
  // True when a is a valid multiplier. Only then is the map one-to-one.
  invertible: boolean;
}

// The mapping picture data (D-03). Each plaintext letter x is joined to (a x + b) mod 26. An invalid a
// is allowed here, so the picture can show the collisions that explain why it is refused (D-04).
// a and b must still be whole numbers from 0 to 25. Nothing is rounded.
export function mappingLines(a: number, b: number): AffineMapping {
  assertWhole("a", a);
  assertWhole("b", b);
  const reached: string[][] = Array.from({ length: ALPHABET_SIZE }, () => []);
  const pairs: AffinePair[] = [];
  for (let p = 0; p < ALPHABET_SIZE; p++) {
    const c = (a * p + b) % ALPHABET_SIZE;
    const plain = String.fromCharCode(65 + p);
    const cipher = String.fromCharCode(65 + c);
    pairs.push({ plain, cipher, plainIndex: p, cipherIndex: c });
    reached[c]?.push(plain);
  }
  const collisions: AffineCollision[] = [];
  reached.forEach((plain, c) => {
    if (plain.length > 1) {
      collisions.push({
        cipher: String.fromCharCode(65 + c),
        cipherIndex: c,
        plain,
      });
    }
  });
  return { pairs, collisions, invertible: isValidMultiplier(a) };
}
