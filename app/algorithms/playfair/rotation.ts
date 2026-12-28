// Tells when a square is the practice square with its rows or columns rotated. The five rows are moved as
// whole rows, cyclically, and the five columns as whole columns. A pair still shares a row, a column or a
// rectangle after that move, and the wrap at the edge moves with it, so the rotated square decrypts every
// pair the same way. Pure: no DOM and no React, so the engine tests can check it.
import { playfairSquare } from "../../engine/playfair";

const SIDE = 5;

// The square with its rows moved up by rowShift and its columns moved left by columnShift, both cyclic.
export function rotateSquare(
  square: readonly string[],
  rowShift: number,
  columnShift: number,
): string[] {
  const out: string[] = [];
  for (let row = 0; row < SIDE; row++) {
    for (let column = 0; column < SIDE; column++) {
      const fromRow = (row + rowShift) % SIDE;
      const fromColumn = (column + columnShift) % SIDE;
      out.push(square[fromRow * SIDE + fromColumn] ?? "");
    }
  }
  return out;
}

// True when the square is not the practice square itself, but one of its rotations: some row shift and column
// shift, not both zero, give the square as a string of 25 letters.
export function isRotatedPracticeSquare(
  square: string,
  practiceKeyword: string,
): boolean {
  if (square.length !== SIDE * SIDE) return false;
  const practice = playfairSquare(practiceKeyword);
  if (square === practice.join("")) return false;
  for (let rowShift = 0; rowShift < SIDE; rowShift++) {
    for (let columnShift = 0; columnShift < SIDE; columnShift++) {
      if (rowShift === 0 && columnShift === 0) continue;
      if (rotateSquare(practice, rowShift, columnShift).join("") === square) {
        return true;
      }
    }
  }
  return false;
}
