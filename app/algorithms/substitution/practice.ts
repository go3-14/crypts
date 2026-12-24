// The substitution practice ciphertext (plan 03-24). The passage is from Pride and Prejudice (Jane Austen,
// 1813), Project Gutenberg eBook 1342, retrieved 2026-12-24, public domain in the United States. It is the
// dinner invitation in Chapter 3, a different part of the book from the working example and from the Caesar
// passage, so the break never reads text the learner has already seen. The passage is exactly 400 letters
// (UI-SPEC, Working example), counting A to Z in either case, and it is plain ASCII with no quotes.
//
// The key is a stored, hidden rearrangement. It is encryption order: index is the plain letter, the value is
// its cipher letter (as substitution.ts). The page never renders it before a check or the give-up control.
// It is not a secret: the example data ships with the site, so the rule is about the page, not the code.
//
// Three letters (J, X and Z) do not occur in the passage, so no search can recover them. A test checks the
// 23 letters that occur. The search seed below is the one the page uses for the practice source, so a run
// on the practice text is repeatable.
import { encryptSubstitution } from "../../engine/substitution";

export const PRACTICE_KEY = "GYZKTMQWIUVCSRJBAFXNEDOPHL";
export const PRACTICE_SEARCH_SEED = 2026;
export const PRACTICE_LETTERS = 400;

export const PRACTICE_PASSAGE =
  "An invitation to dinner was soon afterwards despatched; and already had Mrs. Bennet planned the courses that were to do credit to her housekeeping, when an answer arrived which deferred it all. Mr. Bingley was obliged to be in town the following day, and consequently unable to accept the honour of their invitation, etc. Mrs. Bennet was quite disconcerted. She could not imagine what business he could have in town so soon after his arrival in Hertfordshire; and she began to fear that he might";

export const PRACTICE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 3, the dinner invitation",
} as const;

// The ciphertext the break works on in the practice source. Built once, because it is pure.
export const PRACTICE_CIPHERTEXT = encryptSubstitution(
  PRACTICE_PASSAGE,
  PRACTICE_KEY,
);
