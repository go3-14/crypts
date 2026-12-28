// The Enigma practice ciphertext. The passage is 501 letters from chapter 35 of Pride and Prejudice (Jane
// Austen, 1813), Project Gutenberg eBook 1342, retrieved 2026-12-24, public domain in the United States. It
// starts "Elizabeth awoke the next morning". It is a different passage from the working example, so the break
// never reads a passage the learner has already seen. It is cut at the end of the word that reaches 501
// letters, and its typography is normalised to plain ASCII.
//
// The settings are hidden: rotors II, IV and V, window KEY, rings AAA and four plugboard pairs. The page
// shows them only after a match or a confirmed give-up (D-20). The plaintext is kept for the tests only and is
// never rendered. The ciphertext is stored as a literal, and a test checks it against enigmaEncrypt.
import { enigmaEncrypt, type EnigmaSettings } from "../../engine/enigma";
import { formatEnigmaKeyForm } from "./keyForm";

export const ENIGMA_PRACTICE_LETTERS = 501;

export const ENIGMA_PRACTICE_SOURCE = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 35, the first 501 letters",
} as const;

// The hidden settings the practice ciphertext was made with.
export const ENIGMA_PRACTICE_HIDDEN_SETTINGS: EnigmaSettings = {
  order: ["II", "IV", "V"],
  window: "KEY",
  rings: "AAA",
  plugPairs: ["EZ", "KP", "LM", "BD"],
};

// The passage the ciphertext was made from. Nothing reads it in the app (see hiddenPlaintext).
const PRACTICE_PASSAGE: string =
  "Elizabeth awoke the next morning to the same thoughts and meditations which had at length closed her eyes. She could not yet recover from the surprise of what had happened: it was impossible to think of anything else; and, totally indisposed for employment, she resolved soon after breakfast to indulge herself in air and exercise. She was proceeding directly to her favourite walk, when the recollection of Mr. Darcy's sometimes coming there stopped her, and instead of entering the park, she turned up the lane which led her farther from the turnpike road. The park paling was still the boundary on one side, and she";

export interface EnigmaPractice {
  // The ciphertext the learner breaks. Letters only, 501 of them.
  ciphertext: string;
  letters: number;
  source: typeof ENIGMA_PRACTICE_SOURCE;
  // Hidden until a match or a confirmed give-up. The page never renders them before then.
  hiddenSettings: EnigmaSettings;
  hiddenSettingsForm: string;
  // Kept in the shipped module, and so in the client bundle (review A-02, accepted: a static site, as in phases 2
  // and 3). Nothing in the app reads it; the page renders only the ciphertext.
  hiddenPlaintext: string;
}

export const ENIGMA_PRACTICE: EnigmaPractice = {
  ciphertext:
    "KHLIQYUKCBYTCLKNLPIODWKVWDXDEIMMXHEKIKCXBBXBWVXETUOHAODMJYWXDOWPINIQHYRXJNSJMJZSCZWQDMWTPYIHCXNGYLCNOBPOPVRFZDDQOUKTARPHDFUTXRQXDDWDCRKEALTXGPOVCMBHUETUVATSFJRIKYBNVKRCQMQXCTEPOPBQQVPUEZVWTHRJKZMOMJDAOBLAHCALTQBORWBCRZAAZPWZOXVMTOEZDZBTLDRWMPCKDMUGOVPYPVJARDMWSXAHKYGNMOQPGYAOYOFTSPDNPXZHBKVTMOLYVDMZDFSVIUSFKXGYMEEAVUOHUVKLMODOLVQPSRFCQGBJJINEURICALEVFRFGPRPGDIFSTWGVFVNYSFXBPZFMITREQPPGGVHDEQIZDYGCDBGLFFYNKDLJJVKCNLMGRLOYMODBUUOBYNXWQXHKITYTVDSZOOPANZFVNRUZMNFHHTRYLMQUHEDMIPSWSAIUHRFEEFQVUZKVXTMBZ",
  letters: ENIGMA_PRACTICE_LETTERS,
  source: ENIGMA_PRACTICE_SOURCE,
  hiddenSettings: ENIGMA_PRACTICE_HIDDEN_SETTINGS,
  hiddenSettingsForm: formatEnigmaKeyForm(ENIGMA_PRACTICE_HIDDEN_SETTINGS),
  hiddenPlaintext: PRACTICE_PASSAGE,
};

// The view the page starts from. It holds only what the learner may see before a match or a give-up,
// so it has no hidden settings, no hidden key form and no plaintext.
export interface EnigmaPracticeView {
  ciphertext: string;
  letters: number;
  source: typeof ENIGMA_PRACTICE_SOURCE;
}

export function enigmaPracticeView(
  practice: EnigmaPractice = ENIGMA_PRACTICE,
): EnigmaPracticeView {
  return {
    ciphertext: practice.ciphertext,
    letters: practice.letters,
    source: practice.source,
  };
}
