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
