// The Kasiski sentences on the Autokey leak panels (plan 04-26, Task 1). The working passage is the
// chapter 1 example with the keyword LEMON, and the sentences are checked against counts computed from
// the ciphertexts, not typed in.
import { describe, expect, it } from "vitest";
import {
  KASISKI_AUTOKEY_WORKING,
  KASISKI_FEW,
  KASISKI_NO_POINT,
  KASISKI_VIGENERE_WORKING,
  kasiskiCounts,
  kasiskiDistances,
  kasiskiSentence,
} from "../../app/algorithms/autokey/leak/kasiskiSentence";
import { AUTOKEY_EXAMPLE } from "../../app/algorithms/autokey/examples";
import { autokeyEncrypt } from "../../app/engine/autokey";
import { encrypt, lettersOf } from "../../app/engine/vigenere";

describe("kasiskiSentence", () => {
  it("gives the few-repeats sentence for fewer than 3 distances", () => {
    expect(kasiskiSentence([])).toBe(KASISKI_FEW);
    expect(kasiskiSentence([5, 10])).toBe(KASISKI_FEW);
  });

  it("names the factor when every distance shares it", () => {
    expect(kasiskiSentence([5, 10, 15])).toBe(
      "The repeats point to key length 5.",
    );
  });

  it("gives the no-point sentence when no factor divides at least half the distances", () => {
    expect(kasiskiSentence([7, 11, 13])).toBe(KASISKI_NO_POINT);
  });

  it("takes the smaller factor on a tie", () => {
    // 4 and 6 are divisible by 2; 6 and 9 by 3. Both divide two of three, so 2 wins.
    expect(kasiskiCounts([4, 6, 9])).toEqual({
      total: 3,
      divisibleBy: 2,
      k: 2,
    });
    expect(kasiskiSentence([4, 6, 9])).toBe(
      "The repeats point to key length 2.",
    );
  });

  it("counts a factor that divides exactly half of the distances as a point", () => {
    // 10 and 15 divide by 5: two of four, which is half.
    expect(kasiskiSentence([10, 15, 7, 11])).toBe(
      "The repeats point to key length 5.",
    );
  });
});

describe("working passage", () => {
  const letters = AUTOKEY_EXAMPLE.plaintext;
  const vigenere = lettersOf(encrypt(letters, AUTOKEY_EXAMPLE.primer));
  const autokey = autokeyEncrypt(letters, AUTOKEY_EXAMPLE.primer);

  it("counts 9 repeat distances on the Vigenere ciphertext, 5 of them divisible by 5", () => {
    const counts = kasiskiCounts(kasiskiDistances(vigenere));
    expect(counts).toEqual({ total: 9, divisibleBy: 5, k: 5 });
  });

  it("counts 3 repeat distances on the Autokey ciphertext, 1 of them divisible by 5", () => {
    const counts = kasiskiCounts(kasiskiDistances(autokey));
    expect(counts).toEqual({ total: 3, divisibleBy: 1, k: 5 });
  });

  it("gives the two sentences from the computed distances", () => {
    expect(KASISKI_VIGENERE_WORKING).toBe(
      kasiskiSentence(kasiskiDistances(vigenere)),
    );
    expect(KASISKI_AUTOKEY_WORKING).toBe(
      kasiskiSentence(kasiskiDistances(autokey)),
    );
    expect(KASISKI_VIGENERE_WORKING).toBe("The repeats point to key length 5.");
    expect(KASISKI_AUTOKEY_WORKING).toBe(KASISKI_NO_POINT);
  });
});
