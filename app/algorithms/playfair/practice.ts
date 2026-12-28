// The Playfair practice ciphertext. The passage is from Pride and Prejudice (Jane Austen, 1813), Project
// Gutenberg eBook 1342, retrieved 2026-12-24, public domain in the United States. It is chapter 43, a
// different part of the book from the working example and from every other practice text, so the break
// never reads a passage the learner has already seen. The passage is cut at the end of the word that
// reaches 603 letters. Its typographic apostrophes are written as plain apostrophes.
//
// The keyword is hidden. It is held in the practice record, and the default view leaves it out. The page
// reveals it only after a confirmed match or a confirmed give-up (D-20). The stored ciphertext is the
// engine's encryption of the passage with the hidden keyword, and a test checks that it still is.
import { playfairEncrypt } from "../../engine/playfair";
import { type ExampleSource } from "../caesar/examples";

// The length the break uses, in letters, and the length of the too-short break text.
export const PLAYFAIR_PRACTICE_LETTERS = 603;
export const PLAYFAIR_TOO_SHORT_LETTERS = 100;

// The passage the practice ciphertext was made from. Tests read it. The page never renders it.
export const PLAYFAIR_PRACTICE_PASSAGE =
  "Elizabeth, as they drove along, watched for the first appearance of Pemberley Woods with some perturbation; and when at length they turned in at the lodge, her spirits were in a high flutter. The park was very large, and contained great variety of ground. They entered it in one of its lowest points, and drove for some time through a beautiful wood stretching over a wide extent. Elizabeth's mind was too full for conversation, but she saw and admired every remarkable spot and point of view. They gradually ascended for half a mile, and then found themselves at the top of a considerable eminence, where the wood ceased, and the eye was instantly caught by Pemberley House, situated on the opposite side of the valley, into which the road with some";

// The keyword the practice ciphertext was made with. It is hidden until the learner checks or gives up.
const HIDDEN_KEYWORD = "BRIGHTEN";

export const PLAYFAIR_PRACTICE_SOURCE: ExampleSource = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 43. The keyword is not shown.",
};

export type PlayfairPractice = {
  ciphertext: string;
  letters: number;
  // The keyword the ciphertext was made with. Never placed in a link, the default view or the example text.
  hiddenKeyword: string;
  source: ExampleSource;
};

export type PlayfairPracticeView = {
  ciphertext: string;
  letters: number;
  source: ExampleSource;
};

export const PLAYFAIR_PRACTICE: PlayfairPractice = {
  // The engine's encryption of the passage, stored as a literal.
  ciphertext:
    "AFHXTGNEGCOARCVLBPWTLSQTRYCEMCTFDPBERCKRGPECQWWFEGCATNPDWFDHFEFAZXQVVOPYBNGUUDFWFECOIRCEBQACTKZRNACEFAAICBCBAWCOIETFNKCECBAFVORARCGPQRIGAORFEFNKCGGHRMMSNVENBERCSEIFYEOYFEGSEGRACAMTQTECNKTFHINCDBEGRNAVPDHIPOTKCBAWNAENEFKBNBTQANPDBNYSPVAPEOQBAEYLTKFBVBFPPBUPFCNBFCCBBPSHGCRTCSNBMPFYQVVOOAEFETBGAIVBFEEYBKNWNWENAEAFHXTGNEGUKHTKYEOAQVPDSMMKPBTUTXFEYLNBQTHOAORCYLYETKTLKHEFFTWTGWEFLCIFTGFAUQVDCAFOQBAEPDXBFRCBAWHITLSCKYSGLYTNTKTFDPIBLSLEKHFACAODRCEKPOTKCBCFPADYAPCECBNEPQPDCTQTQGFTGEGDNWCFNKNATNZRFENERCVPVOTNLYTFCAODRCAWFRLYNKOACAADZACSHBDTWSCFRTGFAWBUOUAPBNSCENOVAERCPQQPQGENQGFTPDCBTWLSFAXGAEPVBGMCCBFESTFVBNGUUDNW",
  letters: PLAYFAIR_PRACTICE_LETTERS,
  hiddenKeyword: HIDDEN_KEYWORD,
  source: PLAYFAIR_PRACTICE_SOURCE,
};

// The too-short break text: the first 100 letters of the same passage, encrypted with the same hidden keyword.
// Only its ciphertext is stored, so the practice plaintext is not on the page when the learner picks it.
export const PLAYFAIR_TOO_SHORT_PRACTICE: PlayfairPracticeView = {
  ciphertext:
    "AFHXTGNEGCOARCVLBPWTLSQTRYCEMCTFDPBERCKRGPECQWWFEGCATNPDWFDHFEFAZXQVVOPYBNGUUDFWFECOIRCEBQACTKZRNACEFA",
  letters: PLAYFAIR_TOO_SHORT_LETTERS,
  source: PLAYFAIR_PRACTICE_SOURCE,
};

// The view the page starts from. It has no hidden keyword field, so the keyword cannot reach the page early.
export function playfairDefaultView(
  practice: PlayfairPractice,
): PlayfairPracticeView {
  return {
    ciphertext: practice.ciphertext,
    letters: practice.letters,
    source: practice.source,
  };
}

// The encryption of the passage with a keyword. Used by tests to check the stored ciphertext.
export function encryptPracticePassage(keyword: string): string {
  return playfairEncrypt(PLAYFAIR_PRACTICE_PASSAGE, keyword);
}
