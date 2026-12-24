// The too-short example (plan 03-27, UI-SPEC Choice C44). For a 40 letter sentence the search must, over many
// seeds at 20 restarts, return a best key that decrypts the sentence to different letters from the true key,
// and that scores strictly higher than the true key. Both scores come from the committed quadgram table, read
// from the run. No score is typed in this file, and no run count or rate for this text is shown anywhere.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  SHORT_EXAMPLE_CIPHERTEXT,
  SHORT_EXAMPLE_KEY,
  SHORT_EXAMPLE_TEXT,
} from "../../app/algorithms/substitution/short-example";
import {
  decryptSubstitution,
  encryptSubstitution,
  validateKey,
} from "../../app/engine/substitution";
import {
  prepareText,
  runRestarts,
  scoreKey,
  swapCipherLetters,
} from "../../app/engine/substitution-search";
import { keyComparison } from "../../app/algorithms/substitution/comparison";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

// Forty seeds, one per run. Each is a separate search at 20 restarts.
const SEEDS: readonly number[] = Array.from({ length: 40 }, (_, i) => i + 1);
const RESTARTS = 20;

function committedScoreFn() {
  const binary = new Uint8Array(readFileSync(BINARY_PATH));
  return loadQuadgrams(binary, meta);
}

describe("too-short example text and key", () => {
  it("is a 40 letter sentence from Pride and Prejudice", () => {
    const letters = SHORT_EXAMPLE_TEXT.replace(/[^A-Za-z]/g, "");
    expect(letters).toHaveLength(40);
    expect(SHORT_EXAMPLE_TEXT).toBe(
      "Has he, has my nephew, made you an offer of marriage?",
    );
  });

  it("has a valid true key that produces the stored ciphertext", () => {
    expect(validateKey(SHORT_EXAMPLE_KEY).valid).toBe(true);
    expect(encryptSubstitution(SHORT_EXAMPLE_TEXT, SHORT_EXAMPLE_KEY)).toBe(
      SHORT_EXAMPLE_CIPHERTEXT,
    );
  });

  it("runs 40 seeds", () => {
    expect(SEEDS).toHaveLength(40);
    expect(new Set(SEEDS).size).toBe(40);
  });
});

describe("too-short example over many seeds at 20 restarts", () => {
  const scoreFn = committedScoreFn();
  const cipher = prepareText(SHORT_EXAMPLE_CIPHERTEXT).letters;
  const trueDecrypt = decryptSubstitution(
    SHORT_EXAMPLE_CIPHERTEXT,
    SHORT_EXAMPLE_KEY,
  );
  const trueScore = scoreKey(cipher, SHORT_EXAMPLE_KEY, scoreFn);

  it.each(SEEDS)(
    "seed %i: the best key decrypts the letters differently and scores strictly higher than the true key",
    (seed) => {
      const best = runRestarts(SHORT_EXAMPLE_CIPHERTEXT, scoreFn, {
        seed,
        restarts: RESTARTS,
      }).bestCandidate;
      // Keys that decrypt the text to the same letters are the same result. Decrypting compares only the
      // letters that occur in the sentence, so a difference here is a difference in the text.
      expect(decryptSubstitution(SHORT_EXAMPLE_CIPHERTEXT, best.key)).not.toBe(
        trueDecrypt,
      );
      const candidateScore = scoreKey(cipher, best.key, scoreFn);
      expect(candidateScore).toBeGreaterThan(trueScore);
      // The score the run reports is the score of its key, so the page can show it.
      expect(best.score).toBeCloseTo(candidateScore, 6);
    },
  );

  it("gives the same best candidate when the same seed is run again", () => {
    const first = runRestarts(SHORT_EXAMPLE_CIPHERTEXT, scoreFn, {
      seed: SEEDS[0] ?? 1,
      restarts: RESTARTS,
    }).bestCandidate;
    const second = runRestarts(SHORT_EXAMPLE_CIPHERTEXT, scoreFn, {
      seed: SEEDS[0] ?? 1,
      restarts: RESTARTS,
    }).bestCandidate;
    expect(second.key).toBe(first.key);
  });
});

describe("the comparison copy for the search result and the key used", () => {
  const cipher = SHORT_EXAMPLE_CIPHERTEXT;
  // Swapping the cipher letters of two plain letters that do not occur in the sentence (B and C) changes the key
  // but not the decrypted text. The sentence has no B and no C.
  const sameTextKey = swapCipherLetters(
    SHORT_EXAMPLE_KEY,
    SHORT_EXAMPLE_KEY.charAt(1),
    SHORT_EXAMPLE_KEY.charAt(2),
  );
  // A key that differs in a letter that occurs in the sentence: swap the cipher letters of H and A.
  const differentKey = swapCipherLetters(
    SHORT_EXAMPLE_KEY,
    SHORT_EXAMPLE_KEY.charAt(7),
    SHORT_EXAMPLE_KEY.charAt(0),
  );

  it("the sentence has no B and no C, so the swapped key decrypts to the same text", () => {
    expect(sameTextKey).not.toBe(SHORT_EXAMPLE_KEY);
    expect(decryptSubstitution(cipher, sameTextKey)).toBe(
      decryptSubstitution(cipher, SHORT_EXAMPLE_KEY),
    );
  });

  it("found your key: the same text, with a note when the keys differ only in absent letters", () => {
    const same = keyComparison(
      cipher,
      SHORT_EXAMPLE_KEY,
      1,
      SHORT_EXAMPLE_KEY,
      1,
    );
    expect(same.kind).toBe("found-key-used");
    expect(same.lines).toEqual(["The search found your key."]);
    const absent = keyComparison(cipher, sameTextKey, 1, SHORT_EXAMPLE_KEY, 1);
    expect(absent.kind).toBe("found-key-used");
    expect(absent.lines).toHaveLength(2);
    expect(absent.lines[1]).toContain("do not occur in the text");
  });

  it("a key that scores higher than the key used is the wrong key scores higher case", () => {
    const higher = keyComparison(
      cipher,
      differentKey,
      3,
      SHORT_EXAMPLE_KEY,
      1.5,
    );
    expect(higher.kind).toBe("wrong-key-higher");
    expect(higher.heading).toBe("Your key and the search result");
    expect(higher.lines[0]).toBe(
      "The search found a key that scores 3.0. Your key scores 1.5.",
    );
    expect(higher.lines[1]).toContain("so more restarts cannot fix this");
  });

  it("tells the learner to try a longer text only when the search did not already read all it can", () => {
    const lineFor = (text: string) =>
      keyComparison(text, differentKey, 3, SHORT_EXAMPLE_KEY, 1.5).lines[1];
    expect(lineFor(cipher)).toContain("Try a longer text");
    expect(lineFor(cipher.repeat(20))).not.toMatch(/longer|short/);
    expect(lineFor(cipher.repeat(20))).toContain("cannot fix this");
  });

  it("a different key that scores no higher says how many letters match", () => {
    const lower = keyComparison(
      cipher,
      differentKey,
      1,
      SHORT_EXAMPLE_KEY,
      1.5,
    );
    expect(lower.kind).toBe("different-not-higher");
    expect(lower.lines).toEqual([
      "The search found a different key that scores 1.0. Your key scores 1.5. 24 of 26 letters match your key.",
    ]);
  });
});
