// The Kasiski and IoC panels of the Autokey "What it leaks" section (review of plan 04-39). The chart must
// count letters only: a Vigenere ciphertext with its spaces kept gave a flat chart that marked 19 as the top
// length. A key of five must peak at 5, 10, 15 and 20, and the panel's suggested length must be 5.
import { describe, expect, it } from "vitest";
import { meanIocByLength } from "../../app/analysis/candidates";
import { repeatedSequences } from "../../app/analysis/kasiski";
import {
  LEAK_AUTOKEY_CIPHER,
  LEAK_VIGENERE_CIPHER,
  leakPanelData,
} from "../../app/algorithms/autokey/leak/leakPanels";
import { AUTOKEY_EXAMPLE } from "../../app/algorithms/autokey/examples";
import { encrypt, lettersOf } from "../../app/engine/vigenere";

const { plaintext, primer } = AUTOKEY_EXAMPLE;

describe("meanIocByLength counts letters only", () => {
  it("gives the same scores with and without spaces and punctuation", () => {
    const spaced = encrypt(plaintext, primer);
    expect(spaced).toContain(" ");
    const letters = lettersOf(spaced);
    expect(meanIocByLength(spaced, 20)).toEqual(meanIocByLength(letters, 20));
  });

  it("ignores punctuation as well as spaces", () => {
    expect(meanIocByLength("LE-MO N, LE!MON", 3)).toEqual(
      meanIocByLength("LEMONLEMON", 3),
    );
  });
});

describe("Vigenere panel of the Autokey leak section", () => {
  const vigenere = encrypt(plaintext, primer);
  const data = leakPanelData(vigenere);

  it("peaks at the key length and its multiples", () => {
    const mean = (length: number) =>
      data.scores.find((s) => s.length === length)?.meanIoc ?? 0;
    for (const length of [5, 10, 15, 20]) {
      expect(mean(length)).toBeGreaterThan(mean(length - 1));
      expect(mean(length)).toBeGreaterThan(mean(length + 1));
    }
  });

  it("suggests the key length 5", () => {
    expect(data.suggested).toBe(5);
    expect(data.top).toBe(10);
  });

  it("counts the repeats on the letters, so its positions count letters", () => {
    const letters = lettersOf(vigenere);
    expect(data.repeats).toEqual(
      repeatedSequences(letters, { minLength: 3, maxRows: 1_000_000 }),
    );
  });

  it("is the same panel whether or not the spaces are kept", () => {
    expect(leakPanelData(lettersOf(vigenere))).toEqual(data);
  });

  it("is built from the same letters as the working example constants", () => {
    expect(LEAK_VIGENERE_CIPHER).toBe(lettersOf(vigenere));
    expect(leakPanelData(LEAK_VIGENERE_CIPHER).suggested).toBe(5);
  });
});

describe("Autokey panel of the Autokey leak section", () => {
  it("is built from the letters of the Autokey ciphertext", () => {
    expect(LEAK_AUTOKEY_CIPHER).toBe(lettersOf(LEAK_AUTOKEY_CIPHER));
    expect(leakPanelData(LEAK_AUTOKEY_CIPHER).top).toBe(16);
  });
});
