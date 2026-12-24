// The substitution practice text (plan 03-24): its length, its key, and that the default search finds the
// key on the letters the passage uses. The board check counts guesses and names no letter.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  PRACTICE_CIPHERTEXT,
  PRACTICE_KEY,
  PRACTICE_LETTERS,
  PRACTICE_PASSAGE,
  PRACTICE_SEARCH_SEED,
} from "../../app/algorithms/substitution/practice";
import {
  checkBoard,
  checkBoardText,
} from "../../app/algorithms/substitution/hand/check";
import {
  decryptSubstitution,
  validateKey,
} from "../../app/engine/substitution";
import {
  DEFAULT_RESTARTS,
  runRestarts,
} from "../../app/engine/substitution-search";

const BINARY = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

const IDENTITY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

function lettersOf(text: string): string[] {
  return Array.from(text.toUpperCase()).filter((ch) => /[A-Z]/.test(ch));
}

describe("the practice passage", () => {
  it("is exactly 400 letters, plain ASCII, with no quotation marks", () => {
    expect(lettersOf(PRACTICE_PASSAGE)).toHaveLength(PRACTICE_LETTERS);
    expect(PRACTICE_LETTERS).toBe(400);
    expect(/^[\x20-\x7e]*$/.test(PRACTICE_PASSAGE)).toBe(true);
    expect(PRACTICE_PASSAGE.includes('"')).toBe(false);
  });

  it("is ciphered to the same shape, and decrypts back to the passage", () => {
    expect(PRACTICE_CIPHERTEXT).toHaveLength(PRACTICE_PASSAGE.length);
    expect(decryptSubstitution(PRACTICE_CIPHERTEXT, PRACTICE_KEY)).toBe(
      PRACTICE_PASSAGE,
    );
  });
});

describe("the stored practice key", () => {
  it("is a valid rearrangement, not the identity, and it changes the text", () => {
    expect(validateKey(PRACTICE_KEY).valid).toBe(true);
    expect(PRACTICE_KEY).not.toBe(IDENTITY);
    expect(PRACTICE_CIPHERTEXT).not.toBe(PRACTICE_PASSAGE);
    expect(PRACTICE_CIPHERTEXT.toUpperCase()).not.toBe(
      PRACTICE_PASSAGE.toUpperCase(),
    );
  });
});

describe("the default search on the practice text", () => {
  it("finds the practice key on every letter the passage uses", () => {
    const score = loadQuadgrams(new Uint8Array(readFileSync(BINARY)), meta);
    const result = runRestarts(PRACTICE_CIPHERTEXT, score, {
      seed: PRACTICE_SEARCH_SEED,
      restarts: DEFAULT_RESTARTS,
    });
    expect(DEFAULT_RESTARTS).toBe(20);
    const candidate = result.bestCandidate.key;
    const used = new Set(lettersOf(PRACTICE_PASSAGE));
    // Letters that never occur in the passage cannot be recovered, so the check is over the used ones.
    expect(used.size).toBe(23);
    for (const plain of used) {
      const index = plain.charCodeAt(0) - 65;
      expect(candidate.charAt(index)).toBe(PRACTICE_KEY.charAt(index));
    }
  }, 60_000);
});

describe("the board check", () => {
  it("counts the guessed rows that match the practice key and names no letter", () => {
    // Build the right guess for C and for Q from the inverse of the practice key.
    const rightForCipher = (cipher: string) =>
      String.fromCharCode(65 + PRACTICE_KEY.indexOf(cipher));
    const guesses = Array.from({ length: 26 }, () => "");
    guesses[2] = rightForCipher("C");
    guesses[16] = rightForCipher("Q");
    guesses[5] = "Z";
    const check = checkBoard(guesses, PRACTICE_KEY);
    expect(check).toEqual({ matches: 2, guessed: 3 });
    expect(checkBoardText(check)).toBe(
      "2 of 3 guessed letters match the practice key.",
    );
    expect(checkBoardText(check)).not.toMatch(/[A-Z]{1}\b/);
  });

  it("reports 0 of 0 for an empty board, with no letter named", () => {
    const empty = Array.from({ length: 26 }, () => "");
    expect(checkBoardText(checkBoard(empty, PRACTICE_KEY))).toBe(
      "0 of 0 guessed letters match the practice key.",
    );
  });
});
