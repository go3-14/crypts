// The Autokey practice ciphertext. The passage is the first 200 letters of chapter 59 of Pride and
// Prejudice (Jane Austen, 1813), Project Gutenberg eBook 1342, public domain in the United States. It
// is a different part of the book from the working example, so the break never reads text the learner
// has already seen. The primer SISTER is hidden.
//
// The ciphertext is stored as a literal. It was made with autokeyEncrypt from app/engine/autokey.ts,
// and tests/engine/autokey-foundation.test.ts checks that the two still agree. The page never computes
// it at run time.
//
// The page reads the hidden primer only after a confirmed match or a confirmed give-up (D-20). The
// default view comes from autokeyPracticeView, which leaves the primer and the passage out.
import type { ExampleSource } from "../caesar/examples";

export interface AutokeyPractice {
  // The passage as it appears in the book, with its punctuation. It is never shown before the reveal.
  readonly passage: string;
  // The ciphertext of the passage with the hidden primer.
  readonly ciphertext: string;
  // The primer the learner must find. It is never shown before a match or a give-up.
  readonly hiddenPrimer: string;
  // The number of letters the engine encrypts from the passage.
  readonly letters: number;
  readonly source: ExampleSource;
}

export const AUTOKEY_PRACTICE: AutokeyPractice = {
  passage:
    'My dear Lizzy, where can you have been walking to?" was a question which Elizabeth received from Jane as soon as she entered the room, and from all the others when they sat down to table. She had only to say in reply, that they had wandered about till she',
  ciphertext:
    "EGVXEIXGCDYNSMQDAWUCFYJAICPYLNREMOMACTZGIFGJIASLIEHAZBKVRHPHCIIEPQEDIBCVHHVWHNDSVOEBOBRAKKVSRNLWYIHGAIISRFHRUTFAMNOQKVQOESXYWKALRKZAFWNMKSUFTHWOXYXGAEILHGUPFTRGNJGGFWPJGGYEIEFXFHTWDELKEUADNESLXWIMZMAX",
  hiddenPrimer: "SISTER",
  letters: 200,
  source: {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    publisher: "Project Gutenberg, eBook 1342",
    url: "https://www.gutenberg.org/ebooks/1342",
    licence: "Public domain in the United States",
    retrieved: "2026-12-24",
    note: "Chapter 59, the first 200 letters. The primer is not shown.",
  },
};

// What the page may hold before the reveal. It has no primer and no passage.
export interface AutokeyPracticeView {
  readonly ciphertext: string;
  readonly letters: number;
  readonly source: ExampleSource;
}

// The default view of the practice text. Built field by field, so the hidden primer cannot be copied
// in by a spread of the practice object.
export function autokeyPracticeView(
  practice: AutokeyPractice = AUTOKEY_PRACTICE,
): AutokeyPracticeView {
  return {
    ciphertext: practice.ciphertext,
    letters: practice.letters,
    source: practice.source,
  };
}
