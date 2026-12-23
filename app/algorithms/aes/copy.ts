// Plain-language copy for the AES player. The sentences come from the Copywriting Contract in
// 02-UI-SPEC.md, so the wording is reviewed in one place. Copy here contains no em dash and no en dash.
// Nothing in this file reads the page, storage or the engine: it only builds text from the values it
// is given.

import type { KeyWordKind } from "./keyTrace";

export type AesDirection = "encrypt" | "decrypt";

export interface Sentences {
  readonly happens: string;
  readonly purpose: string;
}

export interface OperationExplanation extends Sentences {
  // The round-level pair, on the final operation of the last encrypt round and of decrypt round 0.
  readonly round: Sentences | null;
  // The note on round key 0, on the step that XORs round key 0 with the state.
  readonly roundKeyZero: string | null;
}

// One hex byte as two lower-case digits, for example 0x19 gives "19". A value outside 0 to 255 is a
// programming error, so it throws rather than print a wrong byte.
export function hexByte(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 255) {
    throw new RangeError(`a byte is 0 to 255, found ${value}`);
  }
  return value.toString(16).padStart(2, "0");
}

// Bytes separated by spaces, for example "d4 bf 5d 30".
export function hexBytes(values: readonly number[]): string {
  return values.map(hexByte).join(" ");
}

// Removes a /b{k} or /c{j} suffix, then a -last suffix. The result is the operation id that names the
// step. The -last suffix marks the final round, and the unit suffix marks a byte or column step.
// The line shown when the typed field does not check. The results then keep the last valid block, and this
// says which block that is (W-4). The block text is the block as the page shows it, in the field's format.
export function lastValidBlockSentence(
  direction: AesDirection,
  blockText: string,
): string {
  const field = direction === "decrypt" ? "ciphertext" : "plaintext";
  const read = direction === "decrypt" ? "as ciphertext" : "as plaintext";
  return `The typed ${field} does not check. The results show the last valid block, ${blockText}, ${read}.`;
}

export function baseOperationId(id: string): string {
  const withoutUnit = id.replace(/\/[bc]\d+$/, "");
  return withoutUnit.endsWith("-last")
    ? withoutUnit.slice(0, -"-last".length)
    : withoutUnit;
}

// Operation names by base id. ark0 and ark are AddRoundKey in both directions. The start step is
// named Start, because it is a load and not an operation.
const NAMES: Readonly<Record<AesDirection, Readonly<Record<string, string>>>> =
  {
    encrypt: {
      load: "Start",
      ark0: "AddRoundKey",
      sub: "SubBytes",
      shift: "ShiftRows",
      mix: "MixColumns",
      ark: "AddRoundKey",
    },
    decrypt: {
      load: "Start",
      ark0: "AddRoundKey",
      "inv-shift": "InvShiftRows",
      "inv-sub": "InvSubBytes",
      ark: "AddRoundKey",
      "inv-mix": "InvMixColumns",
    },
  };

// The operation name shown for a listing id. An id with no name comes back unchanged.
export function operationNameFor(direction: AesDirection, id: string): string {
  const base = baseOperationId(id);
  return NAMES[direction][base] ?? id;
}

// The dashed box that stands in for the MixColumns that a round does not have. It names the missing
// operation and the round, for example "No MixColumns in round 10" or "No InvMixColumns in round 0".
export function missingOperationLabel(
  direction: AesDirection,
  round: number,
): string {
  const name = direction === "encrypt" ? "MixColumns" : "InvMixColumns";
  return `No ${name} in round ${round}`;
}

const START: Sentences = {
  happens:
    "The 16 input bytes are loaded into the state, one column at a time.",
  purpose:
    "The state at step 0 is the input, so each later value can be checked against it.",
};

const ROUND_KEY_ZERO_NOTE =
  "Round key 0 is the first four words of the cipher key, copied without change.";

// AddRoundKey in encrypt round 0 XORs the cipher key, which is round key 0.
const ENCRYPT_ROUND_ZERO_ARK: Sentences = {
  happens: "Each state byte is XORed with the matching byte of round key 0.",
  purpose:
    "This is the first use of the key. After it, the state is input XOR key.",
};

// AddRoundKey in encrypt round r. The last encrypt round (r = Nr) uses the same sentences.
function encryptArk(round: number): Sentences {
  return {
    happens: `Each state byte is XORed with the matching byte of round key ${round}.`,
    purpose: `The round key is where the secret key enters each round, so every round depends on the key. Round key ${round} is in the key schedule: open words ${4 * round} to ${4 * round + 3}.`,
  };
}

// AddRoundKey in decrypt. The first step XORs round key Nr and the last step XORs round key 0, so
// neither is described as the cipher key. Only round key 0 is the cipher key.
function decryptArk(round: number): Sentences {
  return {
    happens: `Each state byte is XORed with round key ${round}, the same key used for that round in encryption.`,
    purpose:
      "XOR undoes itself, so the same key bytes remove what AddRoundKey added.",
  };
}

const SUB: Sentences = {
  happens:
    "Each byte is replaced by its S-box value. The S-box looks up the byte's row and column in a fixed 16 by 16 table.",
  purpose:
    "The lookup is the only non-linear step in AES, so the cipher is not a set of linear equations.",
};

const SHIFT: Sentences = {
  happens:
    "Row 0 stays. Row 1 shifts left by 1 byte, row 2 by 2 and row 3 by 3.",
  purpose:
    "Bytes from one column move into other columns, so the next MixColumns mixes bytes from different columns.",
};

const MIX: Sentences = {
  happens:
    "Each column is multiplied by one fixed 4 by 4 matrix. The arithmetic is in GF(2^8), in the note below.",
  purpose:
    "Each output byte depends on all four bytes of its column, so a change to one byte reaches the whole column.",
};

const INV_SHIFT: Sentences = {
  happens: "Row 1 shifts right by 1 byte, row 2 by 2 and row 3 by 3.",
  purpose:
    "This undoes ShiftRows, so each byte returns to the column it came from.",
};

const INV_SUB: Sentences = {
  happens: "Each byte is replaced by its inverse S-box value.",
  purpose:
    "This undoes SubBytes: the inverse table maps each S-box output back to its input.",
};

const INV_MIX: Sentences = {
  happens: "Each column is multiplied by the inverse matrix.",
  purpose:
    "This undoes MixColumns. Decryption runs the same rounds as encryption, in reverse.",
};

// The round-level pair on the final operation of the last encrypt round.
function encryptLastRound(nr: number): Sentences {
  return {
    happens: `Round ${nr} has SubBytes, ShiftRows and AddRoundKey. It has no MixColumns.`,
    purpose:
      "MixColumns is left out because it would add no security here: anyone could undo it without the key. Leaving it out also makes decryption line up with encryption.",
  };
}

// The round-level pair on the final operation of decrypt round 0.
const DECRYPT_ROUND_ZERO: Sentences = {
  happens:
    "Round 0 has InvShiftRows, InvSubBytes and AddRoundKey. It has no InvMixColumns.",
  purpose:
    "This mirrors the last encryption round, which has no MixColumns, and it ends with round key 0.",
};

// The explanation of one step. The id is a listing id (for example sub-last) or a base id. The round
// is the step's round and nr is the number of rounds. The last AddRoundKey of each direction carries
// its round-level pair and the round key 0 note where they apply. Returns null for an id with no
// explanation.
export function explanationFor(
  direction: AesDirection,
  id: string,
  round: number,
  nr: number,
): OperationExplanation | null {
  const base = baseOperationId(id);
  const isLast = id.endsWith("-last");

  if (direction === "encrypt") {
    switch (base) {
      case "load":
        return withoutExtras(START);
      case "ark0":
        return {
          ...ENCRYPT_ROUND_ZERO_ARK,
          round: null,
          roundKeyZero: ROUND_KEY_ZERO_NOTE,
        };
      case "sub":
        return withoutExtras(SUB);
      case "shift":
        return withoutExtras(SHIFT);
      case "mix":
        return withoutExtras(MIX);
      case "ark": {
        const r = isLast ? nr : round;
        return {
          ...encryptArk(r),
          round: isLast ? encryptLastRound(nr) : null,
          roundKeyZero: null,
        };
      }
      default:
        return null;
    }
  }

  switch (base) {
    case "load":
      return withoutExtras(START);
    case "ark0":
      return withoutExtras(decryptArk(nr));
    case "inv-shift":
      return withoutExtras(INV_SHIFT);
    case "inv-sub":
      return withoutExtras(INV_SUB);
    case "inv-mix":
      return withoutExtras(INV_MIX);
    case "ark":
      if (isLast) {
        return {
          ...decryptArk(0),
          round: DECRYPT_ROUND_ZERO,
          roundKeyZero: ROUND_KEY_ZERO_NOTE,
        };
      }
      return withoutExtras(decryptArk(round));
    default:
      return null;
  }
}

function withoutExtras(pair: Sentences): OperationExplanation {
  return {
    happens: pair.happens,
    purpose: pair.purpose,
    round: null,
    roundKeyZero: null,
  };
}

// Picture labels.
export const PICTURE = {
  start: "Byte 0 is row 0, column 0. Bytes run down the columns.",
  // The note names the example column (the column of the example byte, 0 to 3).
  startExample: (column: number): string =>
    `Bold outline: column ${column} is the example column. Its bytes are ${4 * column}, ${4 * column + 1}, ${4 * column + 2} and ${4 * column + 3} of the input.`,
  shiftEncrypt:
    "Row 0 stays. Row 1 shifts 1 byte left, row 2 shifts 2 bytes left, row 3 shifts 3 bytes left.",
  shiftDecrypt:
    "Row 0 stays. Row 1 shifts 1 byte right, row 2 shifts 2 bytes right, row 3 shifts 3 bytes right.",
  shiftStays: "Stays",
  sboxToggle: "Show the full S-box",
  mixMatrixLabel: "MixColumns matrix",
  invMixMatrixLabel: "InvMixColumns matrix",
  sboxCaption:
    "S-box. The row is the high hex digit and the column is the low hex digit.",
  invSboxCaption:
    "Inverse S-box. The row is the high hex digit and the column is the low hex digit.",
} as const;

// The S-box example: the input, its row and column, and the result.
export function sboxExample(
  byteIndex: number,
  input: number,
  output: number,
  inverse: boolean,
): string {
  const inverseNote = inverse ? " In decrypt: inverse S-box." : "";
  // Rows and columns are named by the hex digit that the S-box table uses for its headers.
  const row = (input >>> 4).toString(16);
  const column = (input & 0x0f).toString(16);
  return `Example: byte ${byteIndex}, input 0x${hexByte(input)}.${inverseNote} 0x${hexByte(input)} is row ${row}, column ${column}. The result is ${hexByte(output)}.`;
}

// The line that says which byte a byte-mode ShiftRows step takes its value from.
export function shiftSourceLine(target: number, source: number): string {
  return `Byte ${target} takes the value of byte ${source}.`;
}

// The line under the MixColumns picture.
export function mixColumnLine(
  column: number,
  before: readonly number[],
  after: readonly number[],
): string {
  return `Column ${column} before: ${hexBytes(before)}. After: ${hexBytes(after)}.`;
}

// Notes shown as Collapsibles.
export const FINITE_FIELD_NOTE = {
  title: "Finite field arithmetic",
  body: "Each byte is read as a polynomial with 8 coefficients of 0 or 1. Multiplying by 02 shifts the byte left. If the top bit was set, the result is XORed with 1B (hex), which is the reduction by x^8 + x^4 + x^3 + x + 1 (hex 11B). For example, 02 times 87 is 15 (hex). Addition is XOR.",
} as const;

export const ROUND_STRUCTURE_NOTE = {
  title: "Round structure",
  body: (nr: number): string =>
    `Rounds 1 to ${nr - 1} have four operations: SubBytes, ShiftRows, MixColumns and AddRoundKey. The last round has three: SubBytes, ShiftRows and AddRoundKey. The standard defines it this way, so the page follows FIPS 197 round by round.`,
} as const;

// Key schedule copy (D-05, D-34, UI spec Key schedule view and Copywriting Contract). The word
// numbers are FIPS 197 indexes, so every sentence can be checked against the standard.

// The labels of the arithmetic rows in the word picture.
export const KEY_ROW_LABELS = {
  rotWord: "RotWord",
  subWord: "SubWord",
  xorRcon: "XOR Rcon",
} as const;

// Why a word is made the way it is, by its kind. Each sentence is checked against the standard:
// without SubWord, RotWord and Rcon the schedule is a pure XOR of the cipher key words, and the
// sbox pass at index 4 mod 8 is the halfway point of each 8-word group that AES-256 uses.
const KIND_PURPOSE: Readonly<Record<KeyWordKind, string>> = {
  rotate:
    "RotWord, SubWord and Rcon make this word hard to predict from a simple pattern. Without them, every round key would be a plain XOR mix of the cipher key.",
  sbox: "AES-256 has a longer key, so it adds one more S-box pass halfway through each group of 8 words.",
  plain:
    "The XOR passes the change on, so one changed word affects the words after it.",
};

// Explanation of a key schedule step. index is null for the start step, which holds the cipher key.
// nk and nr come from the key size, so the sentences give the real byte and round key counts.
export function keyScheduleExplainFor(
  index: number | null,
  nk: number,
  nr: number,
  kind: KeyWordKind = "plain",
): Sentences {
  if (index === null) {
    return {
      happens: `Your cipher key is the first ${nk} words, w0 to w${nk - 1}. It is copied without change.`,
      purpose: `AES needs a separate 16-byte key for the start and for every round. The key schedule stretches your ${4 * nk}-byte key into ${nr + 1} round keys.`,
    };
  }
  const happens =
    kind === "rotate"
      ? `Word w${index} = w${index - nk} XOR temp. Because ${index} is a multiple of ${nk}, temp is SubWord(RotWord(w${index - 1})) XOR Rcon[${index / nk}].`
      : kind === "sbox"
        ? `Word w${index} = w${index - nk} XOR temp. Because ${index} mod 8 is 4, temp is SubWord(w${index - 1}), with no RotWord and no Rcon.`
        : `Word w${index} = w${index - nk} XOR temp, and temp is w${index - 1} unchanged. The word is a single XOR.`;
  return { happens, purpose: KIND_PURPOSE[kind] };
}

// The formula for temp, as the word picture shows it on its first line.
export function keyTempFormula(
  index: number,
  nk: number,
  kind: KeyWordKind,
): string {
  if (kind === "rotate") {
    return `temp = SubWord(RotWord(w${index - 1})) XOR Rcon[${index / nk}]`;
  }
  if (kind === "sbox") {
    return `temp = SubWord(w${index - 1})`;
  }
  return `temp = w${index - 1}`;
}

// The rows of the word picture. Each row has one sentence on what it is and why it is there.
export type KeyRow =
  | "cipher"
  | "temp"
  | "input"
  | "rot"
  | "sub"
  | "sub-only"
  | "rcon"
  | "back"
  | "new";

export function keyRowSentence(row: KeyRow, index: number, nk: number): string {
  switch (row) {
    case "cipher":
      return `w${index} is part of the cipher key, copied without change.`;
    case "temp":
      return `temp is w${index - 1} unchanged, because ${index} is not a multiple of ${nk}.`;
    case "input":
      return `w${index - 1} is the word before. It is the input to temp.`;
    case "rot":
      return "RotWord moves the first byte to the end, so the bytes change places before the S-box.";
    case "sub":
      return "SubWord runs the S-box on each of the four bytes. It is the only non-linear step in the key schedule.";
    case "sub-only":
      return `For AES-256, word ${index} (index 4 mod 8) runs SubWord alone, with no RotWord and no Rcon.`;
    case "rcon":
      return `The round constant Rcon[${index / nk}] is XORed into the first byte only, so the schedule does not repeat from one round to the next.`;
    case "back":
      return `w${index - nk} is the word ${nk} places earlier. It is XORed with temp to give w${index}.`;
    case "new":
      return `w${index} = w${index - nk} XOR temp. Later words are built from it.`;
  }
}

// The sentence under a round key group (D-34 for round 0, and the AddRoundKey use for the others).
export function roundKeySentence(round: number): string {
  if (round === 0) {
    return ROUND_KEY_ZERO_NOTE;
  }
  return `Round key ${round} is used by AddRoundKey in round ${round}.`;
}

// The Overview summary. The manifest and the Overview read this one constant, so the two cannot differ.
// Only the worked example can be checked against the standard, so the claim is limited to it.
export const OVERVIEW_SUMMARY =
  "AES encrypts one 16-byte block at a time with a 128, 192 or 256-bit key. Each round applies SubBytes, ShiftRows, MixColumns and AddRoundKey, and the key schedule expands the key into one round key for each round. This page shows one block, round by round. For the FIPS 197 Appendix B example, every round value can be checked against the standard.";

// Overview copy for the Overview section.
export const OVERVIEW = {
  summary: OVERVIEW_SUMMARY,
  facts: [
    { label: "Block size", value: "128 bits (16 bytes)" },
    {
      label: "Key size",
      value:
        "128, 192 or 256 bits: 16, 24 or 32 bytes, with exactly that many bytes. No padding.",
    },
    { label: "Rounds", value: "10, 12 or 14" },
    {
      label: "Round",
      value:
        "SubBytes, ShiftRows, MixColumns, AddRoundKey. The last round has no MixColumns.",
    },
  ],
} as const;

// What AddRoundKey does in one step, for its picture. Encrypt round 0 uses the cipher key sentence,
// and every other step uses the sentence for its direction and round key. The round names the round
// key. The sentence for a non-final step depends only on the round, so the round also stands in for
// the round count that explanationFor takes.
export function addRoundKeyHappens(
  direction: AesDirection,
  round: number,
): string {
  const id = direction === "encrypt" && round === 0 ? "ark0" : "ark";
  return explanationFor(direction, id, round, round)?.happens ?? "";
}

// The bit picture under the AddRoundKey grids: how XOR acts on one bit, and what the filled bits mean.
export const ADD_ROUND_KEY_BITS = {
  xor: "XOR compares two bits: the result is 1 when they differ and 0 when they match. Where the key bit is 1, the state bit flips.",
  flipped: "The filled bits in the result are the ones that flipped.",
} as const;
