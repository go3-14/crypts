// The example data of the one-time pad page. The messages were written for this site.
import { applyPad } from "../../engine/onetimepad";
import { seededRandom } from "../../engine/rng";

export const OTP_EXAMPLE = {
  message: "MEET ME AT THE PIER AT NINE",
  // 27 bytes from a random source. It is public here, so it protects nothing.
  padHex:
    "dc 4f ac 66 ed 3a 35 6d d6 35 9e 51 59 4d 46 d9 6e 3f ea b5 db ea 5d 88 08 2b b6",
  // Another message of the same length, which fits the ciphertext just as well.
  otherReading: "DO NOT GO TO THE PIER TODAY",
};

export interface HiddenPair {
  first: string;
  second: string;
  // A word that is in at least one of the messages, to start with.
  crib: string;
}

export const HIDDEN_PAIRS: readonly HiddenPair[] = [
  {
    first: "The train leaves at noon, so be at the station early.",
    second: "Hide the letters under the floor before they arrive. ",
    crib: " the ",
  },
  {
    first: "Send the money to the old address before next Friday.",
    second: "Our friend will meet you at the bridge after sunset. ",
    crib: " the ",
  },
  {
    first: "The boat is ready and the crew will wait for a signal",
    second: "Nobody knows about the plan, so please burn this note",
    crib: " the ",
  },
];

export const FLIP_DEMO = {
  message: "PAY 100 TO ALEX",
  goal: "PAY 900 TO ALEX",
};

// A repeatable pad for the built-in demos, whose pages are pre-rendered. A learner's own pad never comes from here.
export function demoPad(seed: number, length: number): Uint8Array {
  const next = seededRandom(seed);
  return Uint8Array.from({ length }, () => Math.floor(next() * 256));
}

export function encryptText(text: string, pad: Uint8Array): Uint8Array {
  return applyPad(new TextEncoder().encode(text), pad);
}
