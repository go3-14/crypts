import type { AlgorithmManifest } from "../types";
import { ENIGMA_ATTACK_ROWS } from "./attack-rows";

// The Enigma page's manifest: the summary, the facts table, the two notes and the attack map rows.
// The catalogue entry is not changed here (its availability flag stays false until the page ships).
export const ENIGMA_MANIFEST: AlgorithmManifest = {
  slug: "enigma",
  summary: [
    "The Enigma machine passed each letter through a plugboard, three rotors and a reflector. The rotors step before each letter, so the same letter usually gets a new output as the rotors move.",
    "A letter never encrypts to itself. This page shows the path, the stepping, and two attacks with their limits.",
  ],
  facts: {
    // The formula is a sentence in body text, not KaTeX: a long line in a fact column ran out of its box.
    formulaGeneral:
      "Each letter passes the plugboard, the right, middle and left rotors, the reflector, and then back through the same rotors and the plugboard.",
    formulaDecrypt:
      "Decryption is the same operation from the same start window.",
    keyRule:
      "Three rotors chosen from I to V, each used once (60 orders), a window and rings of three letters each (17,576 of each), and up to 10 plugboard pairs. Reflector B is fixed.",
    blockSize: "None: letter by letter",
    alphabet: "26 capital letters",
    inputRule: "Spaces and punctuation are removed and do not step the rotors",
    securityStatus: "broken",
    quantum: "Not applicable",
  },
  notes: [
    {
      title: "Why no letter maps to itself",
      body: "The reflector pairs each letter with a different letter, so it has no fixed point. The rotors and the plugboard only relabel the letters on the way in and out. The whole path is that fixed-point-free reflector seen through a relabelling, so the letter that comes out is never the letter that went in.",
    },
    {
      title: "Why the rotors step",
      body: "The right rotor steps on every letter. When it reaches its notch, the middle rotor steps too. When the middle rotor is at its notch, it steps again and carries the left rotor with it. That is the double step, and a simple counter could not do it.",
    },
  ],
  attacks: ENIGMA_ATTACK_ROWS,
};
