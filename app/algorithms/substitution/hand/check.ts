// The "Check the board" count (UI-SPEC, Break it by hand). It compares the learner's guesses with the
// practice key and reports only how many match. It names no letter and never reveals the key. Pure: no DOM
// types, no React.
import { inverseKey } from "../../../engine/substitution";

export interface BoardCheck {
  // Guessed rows whose guess equals the practice key's plain letter for that cipher letter.
  readonly matches: number;
  // Rows with a guess, whether or not it is right.
  readonly guessed: number;
}

// guesses has one entry for each cipher letter A to Z, "" or a capital letter. practiceKey is the encryption
// key of the practice text (plain letter index to cipher letter), so its inverse gives the right guess for
// each cipher letter.
export function checkBoard(
  guesses: readonly string[],
  practiceKey: string,
): BoardCheck {
  const correct = inverseKey(practiceKey);
  let matches = 0;
  let guessed = 0;
  for (let cipher = 0; cipher < correct.length; cipher++) {
    const guess = guesses[cipher] ?? "";
    if (guess === "") continue;
    guessed += 1;
    if (guess === correct.charAt(cipher)) matches += 1;
  }
  return { matches, guessed };
}

// The UI-SPEC sentence for a check, with the counts filled in and no letter named.
export function checkBoardText(check: BoardCheck): string {
  return `${check.matches} of ${check.guessed} guessed letters match the practice key.`;
}
