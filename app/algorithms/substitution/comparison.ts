// The comparison of the search's best key with the key the learner used (plan 03-27, UI-SPEC "Your key and the
// search result", Choice C44). Pure: no React and no DOM, so the three cases and their copy are tested in Node.
//
// Two keys are the same result when they decrypt the text to the same letters. That compares only the letters
// that occur in the text, so a key that differs only for letters that do not occur is the same result. The
// score is the engine's score over the same first 400 letters the search scored.
import { decryptSubstitution } from "../../engine/substitution";
import { SEARCH_TEXT_LETTER_LIMIT } from "../../engine/substitution-search";
import { matchingLetters } from "./results";

export type KeyComparisonKind =
  "found-key-used" | "wrong-key-higher" | "different-not-higher";

export interface KeyComparison {
  readonly kind: KeyComparisonKind;
  // The heading, always "Your key and the search result".
  readonly heading: string;
  // The sentences the block shows, in order.
  readonly lines: readonly string[];
}

export const COMPARISON_HEADING = "Your key and the search result";

// The letters that do not occur in the text cannot be told apart, so a key that differs from the one used only
// for them is the same result. The block says so when that happens.
const ABSENT_LETTERS_NOTE =
  "The two keys differ only for letters that do not occur in the text. Letters that do not occur in the text cannot be determined.";

function letterCount(text: string): number {
  return text.replace(/[^A-Za-z]/g, "").length;
}

function formatScore(score: number): string {
  return score.toFixed(1);
}

// Compares the search's best key with the key used. Both scores come from the engine. The cipher is the break
// text the search read. The result is the copy for one of three cases.
export function keyComparison(
  cipher: string,
  searchKey: string,
  searchScore: number,
  keyUsed: string,
  keyScore: number,
): KeyComparison {
  const sameText =
    decryptSubstitution(cipher, searchKey) ===
    decryptSubstitution(cipher, keyUsed);
  if (sameText) {
    const lines = ["The search found your key."];
    if (searchKey !== keyUsed) lines.push(ABSENT_LETTERS_NOTE);
    return {
      kind: "found-key-used",
      heading: COMPARISON_HEADING,
      lines,
    };
  }
  const s1 = formatScore(searchScore);
  const s2 = formatScore(keyScore);
  if (searchScore > keyScore) {
    return {
      kind: "wrong-key-higher",
      heading: COMPARISON_HEADING,
      lines: [
        `The search found a key that scores ${s1}. Your key scores ${s2}.`,
        // The search reads at most the first 400 letters, so a longer text helps only below that limit.
        letterCount(cipher) < SEARCH_TEXT_LETTER_LIMIT
          ? "The search found a key that scores higher than your key. The score prefers the wrong key for a text this short, so more restarts cannot fix this. Try a longer text."
          : "The search found a key that scores higher than your key. The score prefers the wrong key for this text, so more restarts cannot fix this.",
      ],
    };
  }
  const matching = matchingLetters(searchKey, keyUsed);
  return {
    kind: "different-not-higher",
    heading: COMPARISON_HEADING,
    lines: [
      `The search found a different key that scores ${s1}. Your key scores ${s2}. ${matching} of 26 letters match your key.`,
    ],
  };
}
