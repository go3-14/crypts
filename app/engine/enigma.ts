// Enigma I machine core: rotors I to V, reflector B, ring settings, double stepping and a plugboard.
// Pure TypeScript. No DOM, no React, no routing imports (enforced by the engine tsconfig).
// Letters are 0 to 25 (A to Z). A window or ring value is three letters, read left, middle, right.
// The order of the rotors is [left, middle, right]. A letter passes the plugboard, the right, middle
// and left rotors, the reflector, the left, middle and right rotors again, and the plugboard.

const SIZE = 26;
const A_CODE = 65;

export type RotorName = "I" | "II" | "III" | "IV" | "V";

export const ROTOR_NAMES: readonly RotorName[] = ["I", "II", "III", "IV", "V"];

// The wiring of each rotor: input letter A to Z maps to the letter at the same index.
export const ROTOR_WIRINGS: Readonly<Record<RotorName, string>> = {
  I: "EKMFLGDQVZNTOWYHXUSPAIBRCJ",
  II: "AJDKSIRUXBLHWTMCQGZNPYFVOE",
  III: "BDFHJLCPRTXVZNYEIWGAKMUSQO",
  IV: "ESOVPZJAYQUIRHXLNFTGKDCMWB",
  V: "VZBRGITYUPSDNHLXAWMJQOFECK",
};

// The letter on the window at which the rotor makes its carry (its turnover notch).
export const ROTOR_NOTCHES: Readonly<Record<RotorName, string>> = {
  I: "Q",
  II: "E",
  III: "V",
  IV: "J",
  V: "Z",
};

export const REFLECTOR_B = "YRUHQSLDPXNGOKMIEBFZCWVJAT";

export type EnigmaOrder = readonly [RotorName, RotorName, RotorName];

export interface EnigmaSettings {
  // Left, middle and right rotor.
  order: EnigmaOrder;
  // Three window letters, left to right.
  window: string;
  // Three ring letters, left to right. The ring shifts the wiring against the window.
  rings: string;
  // Plugboard pairs such as ["AB", "CD"]. Each pair swaps its two letters.
  plugPairs: readonly string[];
}

// The named stages a letter passes through, in order, for the signal path picture.
export type EnigmaStage =
  | "plugboard-in"
  | "right-forward"
  | "middle-forward"
  | "left-forward"
  | "reflector"
  | "left-back"
  | "middle-back"
  | "right-back"
  | "plugboard-out";

export interface EnigmaStep {
  stage: EnigmaStage;
  letter: string;
}

export interface EnigmaPress {
  // The one enciphered letter.
  output: string;
  // The window after the rotors stepped for this press.
  windowAfter: string;
  // Whether the left, middle and right rotors stepped for this press.
  stepped: readonly [boolean, boolean, boolean];
  // The letter after each stage of the signal path.
  steps: readonly EnigmaStep[];
}

interface Wiring {
  forward: readonly number[];
  backward: readonly number[];
}

function mod(value: number): number {
  return ((value % SIZE) + SIZE) % SIZE;
}

function at(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new RangeError(`index ${index} is outside the alphabet`);
  }
  return value;
}

function codeOf(letter: string): number {
  return letter.charCodeAt(0) - A_CODE;
}

function letterOf(code: number): string {
  return String.fromCharCode(A_CODE + mod(code));
}

function indicesOf(letters: string): number[] {
  return Array.from(letters, codeOf);
}

// The backward table is the inverse of the forward table, so a signal can run back through the rotor.
function wiringOf(letters: string): Wiring {
  const forward = indicesOf(letters);
  const backward = new Array<number>(SIZE).fill(0);
  forward.forEach((out, input) => {
    backward[out] = input;
  });
  return { forward, backward };
}

const WIRINGS: Readonly<Record<RotorName, Wiring>> = {
  I: wiringOf(ROTOR_WIRINGS.I),
  II: wiringOf(ROTOR_WIRINGS.II),
  III: wiringOf(ROTOR_WIRINGS.III),
  IV: wiringOf(ROTOR_WIRINGS.IV),
  V: wiringOf(ROTOR_WIRINGS.V),
};

const REFLECTOR = indicesOf(REFLECTOR_B);

// Positions are codes 0 to 25, in the order [left, middle, right].
type Positions = readonly [number, number, number];

// The part of the machine fixed by the settings: wirings, ring offsets and the plugboard.
interface Machine {
  wirings: readonly [Wiring, Wiring, Wiring];
  notches: readonly [number, number, number];
  rings: Positions;
  plug: readonly number[];
}

function plugboardOf(pairs: readonly string[]): number[] {
  const plug = Array.from({ length: SIZE }, (_, code) => code);
  for (const pair of pairs) {
    const a = codeOf(pair.charAt(0));
    const b = codeOf(pair.charAt(1));
    plug[a] = b;
    plug[b] = a;
  }
  return plug;
}

function positionsOf(letters: string): Positions {
  return [codeOf(letters.charAt(0)), codeOf(letters.charAt(1)), codeOf(letters.charAt(2))];
}

function machineOf(settings: EnigmaSettings): Machine {
  const [left, middle, right] = settings.order;
  return {
    wirings: [WIRINGS[left], WIRINGS[middle], WIRINGS[right]],
    notches: [
      codeOf(ROTOR_NOTCHES[left]),
      codeOf(ROTOR_NOTCHES[middle]),
      codeOf(ROTOR_NOTCHES[right]),
    ],
    rings: positionsOf(settings.rings),
    plug: plugboardOf(settings.plugPairs),
  };
}

// One key press moves the rotors before the letter is enciphered. The middle rotor is read before
// anything moves. If it is at its notch, the left and middle rotors both step (the double step).
// If the right rotor is at its notch, the middle rotor steps. The right rotor always steps.
function stepPositions(
  machine: Machine,
  positions: Positions,
): { next: Positions; stepped: readonly [boolean, boolean, boolean] } {
  const [left, middle, right] = positions;
  const middleAtNotch = middle === machine.notches[1];
  const rightAtNotch = right === machine.notches[2];
  const stepLeft = middleAtNotch;
  const stepMiddle = middleAtNotch || rightAtNotch;
  const next: Positions = [
    mod(left + (stepLeft ? 1 : 0)),
    mod(middle + (stepMiddle ? 1 : 0)),
    mod(right + 1),
  ];
  return { next, stepped: [stepLeft, stepMiddle, true] };
}

// The offset of a rotor is its window position minus its ring setting, so the same wiring can
// start anywhere on the alphabet.
function offsetOf(position: number, ring: number): number {
  return mod(position - ring);
}

// A signal through one rotor. Forward uses the wiring, backward uses its inverse.
function throughRotor(
  wiring: Wiring,
  offset: number,
  code: number,
  forward: boolean,
): number {
  const contact = mod(code + offset);
  const out = forward
    ? at(wiring.forward, contact)
    : at(wiring.backward, contact);
  return mod(out - offset);
}

// Enciphers one letter with the rotors already in their stepped positions.
function signalThrough(
  machine: Machine,
  positions: Positions,
  code: number,
): { output: number; steps: EnigmaStep[] } {
  const steps: EnigmaStep[] = [];
  const record = (stage: EnigmaStage, value: number): number => {
    steps.push({ stage, letter: letterOf(value) });
    return value;
  };
  const [wLeft, wMiddle, wRight] = machine.wirings;
  const [pLeft, pMiddle, pRight] = positions;
  const [rLeft, rMiddle, rRight] = machine.rings;
  const offLeft = offsetOf(pLeft, rLeft);
  const offMiddle = offsetOf(pMiddle, rMiddle);
  const offRight = offsetOf(pRight, rRight);

  let x = record("plugboard-in", at(machine.plug, code));
  x = record("right-forward", throughRotor(wRight, offRight, x, true));
  x = record("middle-forward", throughRotor(wMiddle, offMiddle, x, true));
  x = record("left-forward", throughRotor(wLeft, offLeft, x, true));
  x = record("reflector", at(REFLECTOR, x));
  x = record("left-back", throughRotor(wLeft, offLeft, x, false));
  x = record("middle-back", throughRotor(wMiddle, offMiddle, x, false));
  x = record("right-back", throughRotor(wRight, offRight, x, false));
  x = record("plugboard-out", at(machine.plug, x));
  return { output: x, steps };
}

// Keeps the letters A to Z and nothing else. Spaces and punctuation are removed and do not step
// the rotors. Lower case becomes capitals.
export function enigmaLetters(text: string): string {
  let out = "";
  for (const ch of text) {
    const upper = ch.toUpperCase();
    if (upper.length === 1 && upper >= "A" && upper <= "Z") {
      out += upper;
    }
  }
  return out;
}

// The window after one key press. Ring settings do not change when the rotors step, because the
// notch is read from the window letter.
export function enigmaStepWindow(window: string, order: EnigmaOrder): string {
  const machine = machineOf({
    order,
    window,
    rings: "AAA",
    plugPairs: [],
  });
  const { next } = stepPositions(machine, positionsOf(window));
  return next.map(letterOf).join("");
}

// One key press: step the rotors, then encipher one letter. The settings give the window before the
// press. The caller checks the settings first (validateEnigmaSettings).
export function enigmaPressKey(
  settings: EnigmaSettings,
  letter: string,
): EnigmaPress {
  if (!/^[A-Z]$/.test(letter)) {
    throw new RangeError(`enigmaPressKey takes one letter from A to Z, found "${letter}"`);
  }
  const machine = machineOf(settings);
  const { next, stepped } = stepPositions(machine, positionsOf(settings.window));
  const { output, steps } = signalThrough(machine, next, codeOf(letter));
  return {
    output: letterOf(output),
    windowAfter: next.map(letterOf).join(""),
    stepped,
    steps,
  };
}

// Runs the machine over the letters of the text from the start window. The rotors step once for each
// letter, so the machine state carries from one letter to the next.
function runMachine(text: string, settings: EnigmaSettings): string {
  const machine = machineOf(settings);
  let positions = positionsOf(settings.window);
  let out = "";
  for (const letter of enigmaLetters(text)) {
    positions = stepPositions(machine, positions).next;
    out += letterOf(signalThrough(machine, positions, codeOf(letter)).output);
  }
  return out;
}

export function enigmaEncrypt(text: string, settings: EnigmaSettings): string {
  return runMachine(text, settings);
}

// The Enigma is its own inverse. Decryption is the same operation from the same start window.
export function enigmaDecrypt(text: string, settings: EnigmaSettings): string {
  return runMachine(text, settings);
}
