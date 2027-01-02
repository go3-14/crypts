// The example data of the ChaCha20 page. The messages were written for this site.
import { seededRandom } from "../../engine/rng";
import type { HiddenPair } from "../../attacks/reusedPad";

// The key, nonce and counter of RFC 8439, section 2.3.2, so a learner can compare each state with the standard.
export const CHACHA_EXAMPLE = {
  message:
    "The library closes at nine tonight. Please bring back the red book before then.",
  keyHex:
    "00 01 02 03 04 05 06 07 08 09 0a 0b 0c 0d 0e 0f 10 11 12 13 14 15 16 17 18 19 1a 1b 1c 1d 1e 1f",
  nonceHex: "00 00 00 09 00 00 00 4a 00 00 00 00",
  counter: 1,
};

export const CHACHA_PAIRS: readonly HiddenPair[] = [
  {
    first: "Leave the keys with the guard and take the back road.",
    second: "The ship was late, and the captain sold all the cargo",
    crib: " the ",
  },
  {
    first: "My sister has the map and will bring it on Wednesday.",
    second: "Do not open the blue door until the music has stopped",
    crib: " the ",
  },
  {
    first: "The garden gate is broken and the dog ran to the lake",
    second: "Wait for two knocks and then give the man the parcel.",
    crib: " the ",
  },
];

// 1 is 31 and 3 is 33 in ASCII, so one bit separates the two times.
export const CHACHA_FLIP = {
  message: "MEET AT 1 PM",
  goal: "MEET AT 3 PM",
};

// Repeatable bytes for the built-in demos, whose pages are pre-rendered. They are not secret.
export function demoBytes(seed: number, length: number): Uint8Array {
  const next = seededRandom(seed);
  return Uint8Array.from({ length }, () => Math.floor(next() * 256));
}
