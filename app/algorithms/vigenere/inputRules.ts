// Copy for the Vigenere input rules. The input panel itself is generic: it
// receives these strings through its props.
import type { KeyError } from "../../engine/vigenere";
import { KEY_MAX_LETTERS, PLAYER_CHAR_LIMIT } from "../../engine/limits";

// The message names the problem and says which key the page is still showing.
export function keyErrorMessage(error: KeyError, lastValidKey: string): string {
  const showing = `Showing results for the last valid key: ${lastValidKey}.`;
  switch (error.code) {
    case "empty":
      return `Enter a key. The key needs at least one letter. ${showing}`;
    case "invalid-char":
      if (error.char === " ") {
        return `Key letters must be A to Z. Remove the space. ${showing}`;
      }
      return `Key letters must be A to Z. Remove "${error.char}". Digits, spaces and symbols are not allowed in the key. ${showing}`;
    case "too-long":
      return `Keys are limited to ${KEY_MAX_LETTERS} letters so the key row stays readable. ${showing}`;
  }
}

// Null when the text fits the player. Above the player limit the same sentence
// applies, and the analysis reads only the first 4,000 characters.
export function textLimitMessage(charCount: number): string | null {
  if (charCount <= PLAYER_CHAR_LIMIT) {
    return null;
  }
  return "The player shows the first 400 characters. Analysis uses up to 4,000 characters.";
}
