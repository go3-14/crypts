import fc from "fast-check";
import { describe, it } from "vitest";
import { decrypt, encrypt } from "../../app/engine/vigenere";

// Folds only ASCII a to z. Other code points, including accented letters, are kept.
function foldAscii(text: string): string {
  return Array.from(text)
    .map((ch) => {
      const code = ch.codePointAt(0) ?? -1;
      return code >= 97 && code <= 122 ? String.fromCharCode(code - 32) : ch;
    })
    .join("");
}

const keyArb = fc.stringMatching(/^[A-Za-z]{1,64}$/);

describe("Vigenere properties", () => {
  it("decrypt(encrypt(text, key), key) equals the ASCII-folded text", () => {
    fc.assert(
      fc.property(fc.string(), keyArb, (text, key) => {
        return decrypt(encrypt(text, key), key) === foldAscii(text);
      }),
    );
  });

  it("keeps the code point count and every non-letter in place", () => {
    fc.assert(
      fc.property(fc.string(), keyArb, (text, key) => {
        const input = Array.from(text);
        const output = Array.from(encrypt(text, key));
        if (output.length !== input.length) {
          return false;
        }
        return input.every((ch, i) => {
          const code = ch.codePointAt(0) ?? -1;
          const isAsciiLetter =
            (code >= 65 && code <= 90) || (code >= 97 && code <= 122);
          if (isAsciiLetter) {
            const out = output[i] ?? "";
            return out.length === 1 && out >= "A" && out <= "Z";
          }
          return output[i] === ch;
        });
      }),
    );
  });
});
