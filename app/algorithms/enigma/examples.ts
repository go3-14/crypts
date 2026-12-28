// Example data for the Enigma page. The working example is the opening of Pride and Prejudice (Jane
// Austen, 1813), Project Gutenberg eBook 1342, retrieved 2026-12-24. It is in the public domain in the
// United States. The passage is the first 302 letters, cut at the end of the word that reaches 302.
// The settings are the page's working settings; the page encrypts the text with enigmaEncrypt.
import {
  enigmaEncrypt,
  type EnigmaOrder,
  type EnigmaSettings,
} from "../../engine/enigma";
import type { ExampleSource } from "../caesar/examples";

export const ENIGMA_EXAMPLE_SOURCE: ExampleSource = {
  title: "Pride and Prejudice",
  author: "Jane Austen",
  publisher: "Project Gutenberg, eBook 1342",
  url: "https://www.gutenberg.org/ebooks/1342",
  licence: "Public domain in the United States",
  retrieved: "2026-12-24",
  note: "Chapter 1, opening 302 letters",
};

export const ENIGMA_WORKING_TEXT: string =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters";

// The working settings: rotors I, II and III, window AAA, rings AAA and the plugboard pairs AB and CD.
// The double step example below uses its own window, ADU.
export const ENIGMA_WORKING_SETTINGS: EnigmaSettings = {
  order: ["I", "II", "III"],
  window: "AAA",
  rings: "AAA",
  plugPairs: ["AB", "CD"],
};

// The working text encrypted with the working settings. The page opens with this in Encrypt mode.
export const ENIGMA_WORKING_CIPHERTEXT: string = enigmaEncrypt(
  ENIGMA_WORKING_TEXT,
  ENIGMA_WORKING_SETTINGS,
);

// The double step example (D-06). Rotors I, II and III, window ADU, and three presses of the message AAA.
// The window after each press is the window the rotors reach on that press. The button runs all three
// presses at once, so the table can show every window.
export const ENIGMA_DOUBLE_STEP: {
  order: EnigmaOrder;
  window: string;
  message: string;
  windowsAfter: readonly string[];
} = {
  order: ["I", "II", "III"],
  window: "ADU",
  message: "AAA",
  windowsAfter: ["ADV", "AEW", "BFX"],
};

// The too-short example (Example Select): the first 100 letters of the working passage, with the working
// settings. It adds no new text, and its reliability note reads the file's 100-letter row through the break.
export const ENIGMA_SHORT_LETTERS = 100;

// The text up to and including the count-th letter, keeping the spaces and punctuation before it.
export function prefixOfLetters(text: string, count: number): string {
  let seen = 0;
  let out = "";
  for (const ch of Array.from(text)) {
    if (/[A-Za-z]/.test(ch)) {
      if (seen === count) break;
      seen++;
    }
    out += ch;
  }
  return out.replace(/\s+$/, "");
}

export const ENIGMA_SHORT_TEXT: string = prefixOfLetters(
  ENIGMA_WORKING_TEXT,
  ENIGMA_SHORT_LETTERS,
);

export interface EnigmaExample {
  id: "working" | "short-100";
  label: string;
  plaintext: string;
  settings: EnigmaSettings;
  source: string;
}

export const ENIGMA_EXAMPLES: readonly EnigmaExample[] = [
  {
    id: "working",
    label: "Working example",
    plaintext: ENIGMA_WORKING_TEXT,
    settings: ENIGMA_WORKING_SETTINGS,
    source:
      "Pride and Prejudice, chapter 1, opening 302 letters. Public domain in the United States. Project Gutenberg eBook 1342.",
  },
  {
    id: "short-100",
    label: "Too-short example, 100 letters",
    plaintext: ENIGMA_SHORT_TEXT,
    settings: ENIGMA_WORKING_SETTINGS,
    source:
      "Pride and Prejudice, chapter 1, opening 100 letters. Public domain in the United States. Project Gutenberg eBook 1342.",
  },
];
