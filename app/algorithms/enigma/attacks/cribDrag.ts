// Crib dragging for the Enigma. A crib is a word the learner expects in the message. It is slid along the
// ciphertext, and a position is ruled out when a crib letter equals the ciphertext letter above it. The rule
// comes from the machine: a letter never encrypts to itself, so the message letter at a clashing position
// cannot be the crib letter. The check reads only the ciphertext and the crib, never the settings. It has no
// registry key and runs on the main thread.
import { enigmaLetters } from "../../../engine/enigma";

export const CRIB_MIN = 2;
export const CRIB_MAX = 26;

export const CRIB_LENGTH_MESSAGE = "Enter a crib of 2 to 26 letters.";

export interface CribEliminated {
  // The first ciphertext letter the crib starts at.
  position: number;
  // The first crib letter that clashes, as an index into the crib.
  conflictIndex: number;
  // How many crib letters clash at this position.
  clashes: number;
}

export type CribPositions =
  | {
      status: "ok";
      // The crib as letters, after the letters-only rule.
      crib: string;
      length: number;
      // Positions where no crib letter clashes, in order.
      allowed: number[];
      eliminated: CribEliminated[];
    }
  | {
      status: "refused";
      reason: "crib-length";
      message: string;
    };

// The crib indexes j where crib letter j equals ciphertext letter position + j. The inputs are capital letters
// (enigmaLetters). A position past the end of the ciphertext has no clash and is not checked here.
export function clashIndexes(
  ciphertext: string,
  crib: string,
  position: number,
): number[] {
  const clashes: number[] = [];
  for (let j = 0; j < crib.length; j++) {
    if (crib.charAt(j) === ciphertext.charAt(position + j)) {
      clashes.push(j);
    }
  }
  return clashes;
}

// Every position the crib can start at, and the positions it is ruled out at. A crib of fewer than 2 or more
// than 26 letters is refused. A crib longer than the ciphertext has no positions, so both lists are empty.
export function cribPositions(
  ciphertext: string,
  cribText: string,
): CribPositions {
  const crib = enigmaLetters(cribText);
  if (crib.length < CRIB_MIN || crib.length > CRIB_MAX) {
    return {
      status: "refused",
      reason: "crib-length",
      message: CRIB_LENGTH_MESSAGE,
    };
  }
  const text = enigmaLetters(ciphertext);
  const allowed: number[] = [];
  const eliminated: CribEliminated[] = [];
  for (let position = 0; position + crib.length <= text.length; position++) {
    const clashes = clashIndexes(text, crib, position);
    const first = clashes[0];
    if (first === undefined) {
      allowed.push(position);
    } else {
      eliminated.push({
        position,
        conflictIndex: first,
        clashes: clashes.length,
      });
    }
  }
  return { status: "ok", crib, length: crib.length, allowed, eliminated };
}
