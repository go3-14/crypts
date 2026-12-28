// The Enigma page's settings, from the typed fields to the engine's settings, with the copy of each refusal.
// Pure functions: no DOM and no React. The engine's own check runs last, so a setting it refuses is never used.
import {
  validateEnigmaSettings,
  type EnigmaOrder,
  type EnigmaSettings,
  type RotorName,
} from "../../engine/enigma";

export const WINDOW_ERROR = "Enter one letter for each window position.";
export const WINDOW_EMPTY = "Enter three window letters to encrypt.";
export const PLUG_PAIR_ERROR =
  "Enter pairs of two different letters, such as AB CD.";
export const PLUG_MAX_PAIRS = 10;

export interface PageSettingsFields {
  // Left, middle and right rotor.
  rotors: readonly RotorName[];
  // Window letters, left to right, as typed (one letter each, or blank).
  window: readonly string[];
  // Ring letters, left to right.
  rings: readonly string[];
  // The plugboard as typed, such as "AB CD".
  plugboard: string;
}

export interface PageSettingsErrors {
  window?: string;
  rotors?: string;
  plugboard?: string;
}

export type PageSettingsResult =
  | { ok: true; settings: EnigmaSettings; errors: Record<string, never> }
  | { ok: false; errors: PageSettingsErrors };

// The plugboard as pairs: each token is two different letters, no letter in two pairs, at most 10 pairs.
export function plugboardPairs(
  text: string,
): { pairs: string[] } | { error: string } {
  const tokens = text
    .toUpperCase()
    .split(/\s+/)
    .filter((token) => token.length > 0);
  const used = new Map<string, number>();
  for (const token of tokens) {
    if (!/^[A-Z]{2}$/.test(token) || token[0] === token[1]) {
      return { error: PLUG_PAIR_ERROR };
    }
    for (const letter of token) {
      used.set(letter, (used.get(letter) ?? 0) + 1);
    }
  }
  for (const [letter, count] of used) {
    if (count > 1) {
      return { error: `A letter is in two pairs: ${letter}.` };
    }
  }
  if (tokens.length > PLUG_MAX_PAIRS) {
    return {
      error: `Up to ${PLUG_MAX_PAIRS} pairs. This plugboard has ${tokens.length}.`,
    };
  }
  return { pairs: tokens };
}

// The window as one string, or the copy that says why it is not one.
export function windowText(
  window: readonly string[],
): { letters: string } | { error: string } {
  const filled = window.filter((letter) => letter.length > 0);
  if (filled.length === 0) return { error: WINDOW_EMPTY };
  if (window.length !== 3 || window.some((letter) => !/^[A-Z]$/.test(letter))) {
    return { error: WINDOW_ERROR };
  }
  return { letters: window.join("") };
}

// The rotors used twice, reported with the second rotor's name.
export function rotorRepeat(rotors: readonly RotorName[]): RotorName | null {
  const seen = new Set<RotorName>();
  for (const rotor of rotors) {
    if (seen.has(rotor)) return rotor;
    seen.add(rotor);
  }
  return null;
}

export function rotorRepeatText(rotor: RotorName): string {
  return `Each rotor can be used once. Rotor ${rotor} is used twice.`;
}

export function buildPageSettings(
  fields: PageSettingsFields,
): PageSettingsResult {
  const errors: PageSettingsErrors = {};
  const windowResult = windowText(
    fields.window.map((letter) => letter.toUpperCase()),
  );
  if ("error" in windowResult) errors.window = windowResult.error;

  const repeated = rotorRepeat(fields.rotors);
  if (repeated !== null) errors.rotors = rotorRepeatText(repeated);

  const plugResult = plugboardPairs(fields.plugboard);
  if ("error" in plugResult) errors.plugboard = plugResult.error;

  if (
    Object.keys(errors).length > 0 ||
    "error" in windowResult ||
    "error" in plugResult
  ) {
    return { ok: false, errors };
  }
  const settings: EnigmaSettings = {
    order: [...fields.rotors] as unknown as EnigmaOrder,
    window: windowResult.letters,
    rings: fields.rings.join(""),
    plugPairs: plugResult.pairs,
  };
  const check = validateEnigmaSettings(settings);
  if (!check.ok) {
    return { ok: false, errors: { plugboard: check.message } };
  }
  return { ok: true, settings, errors: {} };
}

// The fields that give the given settings, for the share and the double step example.
export function fieldsOf(settings: EnigmaSettings): PageSettingsFields {
  return {
    rotors: [...settings.order],
    window: Array.from(settings.window),
    rings: Array.from(settings.rings),
    plugboard: settings.plugPairs.join(" "),
  };
}
