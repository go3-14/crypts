// Playfair cipher maths. Pure TypeScript: no DOM, no React, no routing and no UI imports.
// The 5 by 5 square holds the 25 letters A to Z without J, so I and J share a cell.
// Text is written in pairs. A doubled letter is split with X (with Q when the doubled letter is X),
// and an odd final letter is padded with X (with Q when that letter is X, so that no pair repeats).
// Every other character is dropped before the text is counted or prepared.

export const PLAYFAIR_FILLER = "X";

// The letter that splits a doubled X, and pads a final X, so that no digram repeats a letter.
const FILLER_FOR_X = "Q";

const SIDE = 5;

// The alphabet without J, in order. Unused letters are appended to the keyword in this order.
const ALPHABET_WITHOUT_J = "ABCDEFGHIKLMNOPQRSTUVWXYZ";

export type PlayfairErrorCode = "keyword-not-letters" | "odd-length";

// A typed error for a refused keyword or ciphertext. The engine throws it and never changes the value.
export class PlayfairError extends RangeError {
  readonly code: PlayfairErrorCode;

  constructor(code: PlayfairErrorCode, message: string) {
    super(message);
    this.name = "PlayfairError";
    this.code = code;
  }
}

// Keeps A to Z only, writes lower case as upper case, and writes J as I. Other characters are dropped.
// The check is by character code, so no Unicode case mapping can add a letter (for example ß to SS).
function letterCodes(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    let upper = -1;
    if (code >= 65 && code <= 90) {
      upper = code;
    } else if (code >= 97 && code <= 122) {
      upper = code - 32;
    }
    if (upper === -1) continue;
    const letter = String.fromCharCode(upper);
    out += letter === "J" ? "I" : letter;
  }
  return out;
}

// The keyword must be letters only. Spaces are word breaks, so they are dropped first, as in the
// published keyword "playfair example". Any other character is refused before any other work.
function keywordLetters(keyword: string): string {
  const compact = keyword.replace(/ /g, "");
  if (!/^[A-Za-z]*$/.test(compact)) {
    throw new PlayfairError("keyword-not-letters", "Use letters only.");
  }
  return letterCodes(compact);
}

// The 25 cells of the square, row by row: the keyword letters with repeats removed, then the unused
// letters of A to Z without J in alphabetical order.
export function playfairSquare(keyword: string): string[] {
  const seen = new Set<string>();
  const square: string[] = [];
  const ordered = `${keywordLetters(keyword)}${ALPHABET_WITHOUT_J}`.split("");
  for (const letter of ordered) {
    if (seen.has(letter)) continue;
    seen.add(letter);
    square.push(letter);
  }
  return square;
}

// The length the attack and the page count: the A to Z letters of the text, with J counted as I.
// Digits, spaces, punctuation and accented letters are not counted.
export function playfairLetterCount(text: string): number {
  return letterCodes(text).length;
}

// Splits prepared text into digrams. Letters are taken in pairs; a doubled letter is split, and
// an odd final letter is padded. Each digram holds two different letters.
export function playfairPrepare(text: string): string[] {
  const letters = letterCodes(text);
  const digrams: string[] = [];
  let i = 0;
  while (i < letters.length) {
    const first = letters.charAt(i);
    if (i + 1 >= letters.length) {
      const pad = first === PLAYFAIR_FILLER ? FILLER_FOR_X : PLAYFAIR_FILLER;
      digrams.push(first + pad);
      i += 1;
      continue;
    }
    const second = letters.charAt(i + 1);
    if (first === second) {
      const split = first === PLAYFAIR_FILLER ? FILLER_FOR_X : PLAYFAIR_FILLER;
      digrams.push(first + split);
      i += 1;
      continue;
    }
    digrams.push(first + second);
    i += 2;
  }
  return digrams;
}

// Applies the digram rule to one pair of letters from the square. Encrypting moves each letter one
// place right or down, and decrypting moves it one place left or up, wrapping at the edges. A pair
// that shares neither a row nor a column takes the other letter's column in its own row.
export function playfairPairRule(
  square: readonly string[],
  pair: string,
  encrypt: boolean,
): string {
  const a = square.indexOf(pair.charAt(0));
  const b = square.indexOf(pair.charAt(1));
  if (pair.length !== 2 || a < 0 || b < 0) {
    throw new RangeError("A Playfair pair is two letters from the square.");
  }
  const ra = Math.floor(a / SIDE);
  const ca = a % SIDE;
  const rb = Math.floor(b / SIDE);
  const cb = b % SIDE;
  // Adding 4 to a position mod 5 is the same as moving one place back.
  const step = encrypt ? 1 : SIDE - 1;
  let outA: number;
  let outB: number;
  if (ra === rb) {
    outA = ra * SIDE + ((ca + step) % SIDE);
    outB = rb * SIDE + ((cb + step) % SIDE);
  } else if (ca === cb) {
    outA = ((ra + step) % SIDE) * SIDE + ca;
    outB = ((rb + step) % SIDE) * SIDE + cb;
  } else {
    outA = ra * SIDE + cb;
    outB = rb * SIDE + ca;
  }
  const cells = square.join("");
  return cells.charAt(outA) + cells.charAt(outB);
}

// Encrypts text with a keyword. An empty text returns an empty text. The keyword is checked first.
export function playfairEncrypt(text: string, keyword: string): string {
  const square = playfairSquare(keyword);
  return playfairPrepare(text)
    .map((digram) => playfairPairRule(square, digram, true))
    .join("");
}

// Decrypts ciphertext with a keyword. The letters come out as they are, including any X or Q
// padding and split letters, because the decrypt step does not prepare the text again.
// Ciphertext must have an even number of letters, so an odd count is refused.
export function playfairDecrypt(text: string, keyword: string): string {
  const square = playfairSquare(keyword);
  const letters = letterCodes(text);
  if (letters.length % 2 !== 0) {
    throw new PlayfairError(
      "odd-length",
      "Ciphertext needs an even number of letters.",
    );
  }
  let out = "";
  for (let i = 0; i < letters.length; i += 2) {
    out += playfairPairRule(square, letters.slice(i, i + 2), false);
  }
  return out;
}
