// The 26-shift ranking for the Caesar break. Each shift decrypts the text, and the decryption is scored
// by chi-squared against English letter frequencies. Pure functions, no DOM, no React.
import { caesarDecrypt } from "../engine/monoalphabetic";
import { chiSquared } from "./columns";

const SHIFT_COUNT = 26;

export type ShiftScore = {
  // The decryption shift, 0 to 25.
  shift: number;
  // Chi-squared of the decryption against English. Lower is closer to English.
  chi: number;
};

// The ASCII letters of the text, folded to capitals. Every other character is dropped, so case and
// punctuation never change the ranking.
export function lettersOf(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code >= 97 && code <= 122) {
      out += String.fromCharCode(code - 32);
    } else if (code >= 65 && code <= 90) {
      out += String.fromCharCode(code);
    }
  }
  return out;
}

// All 26 shifts, lowest chi-squared first. Equal scores keep ascending shift order. Fewer than two
// letters give an empty ranking, so the page shows no rows rather than 26 identical ones.
export function rankShifts(text: string): ShiftScore[] {
  const letters = lettersOf(text);
  if (letters.length < 2) return [];
  const rows: ShiftScore[] = [];
  for (let shift = 0; shift < SHIFT_COUNT; shift++) {
    rows.push({ shift, chi: chiSquared(caesarDecrypt(letters, shift)) });
  }
  rows.sort((a, b) => a.chi - b.chi || a.shift - b.shift);
  return rows;
}
