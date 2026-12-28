import { describe, expect, it } from "vitest";
import {
  isRotatedPracticeSquare,
  rotateSquare,
} from "../../app/algorithms/playfair/rotation";
import {
  playfairDecrypt,
  playfairEncrypt,
  playfairSquare,
} from "../../app/engine/playfair";

const KEY = "BRIGHTEN";
const PLAIN =
  "ELIZABETHASTHEYDROVEALONGWATCHEDFORTHEFIRSTAPPEARANCEOFPEMBERLEYWOODSANDTHEMANYOTHERSTHATWEREONEVERYPAGEOFTHEBOOK";
const CIPHER = playfairEncrypt(PLAIN, KEY);

describe("playfair rotated squares (fix 04-41)", () => {
  const square = playfairSquare(KEY);

  it("decrypts every pair the same way under any row and column rotation", () => {
    const expected = playfairDecrypt(CIPHER, square.join(""));
    for (let rows = 0; rows < 5; rows++) {
      for (let columns = 0; columns < 5; columns++) {
        const rotated = rotateSquare(square, rows, columns).join("");
        expect(playfairDecrypt(CIPHER, rotated)).toBe(expected);
      }
    }
  });

  it("says a rotated square is rotated, and not the practice square itself", () => {
    for (let rows = 0; rows < 5; rows++) {
      for (let columns = 0; columns < 5; columns++) {
        const rotated = rotateSquare(square, rows, columns).join("");
        expect(isRotatedPracticeSquare(rotated, KEY)).toBe(
          rows !== 0 || columns !== 0,
        );
      }
    }
  });

  it("does not call the practice square, a transpose or an unrelated square a rotation", () => {
    expect(isRotatedPracticeSquare(square.join(""), KEY)).toBe(false);
    const transposed = Array.from({ length: 25 }, (_, i) => {
      const row = Math.floor(i / 5);
      const column = i % 5;
      return square[column * 5 + row] ?? "";
    }).join("");
    expect(isRotatedPracticeSquare(transposed, KEY)).toBe(false);
    expect(
      isRotatedPracticeSquare(playfairSquare("PLAYFAIR").join(""), KEY),
    ).toBe(false);
    expect(isRotatedPracticeSquare("ABC", KEY)).toBe(false);
  });
});
