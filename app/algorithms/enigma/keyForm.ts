// The Enigma key in one text form, used by the page and by shared links: rotors, window, rings and the
// plugboard, in four groups separated by " / ". Example: I II III / ADU / AAA / AB CD. The plugboard group
// may be empty. parseEnigmaKeyForm is the only path from text to settings, so a k value from a link is
// checked here before any setting is used. Refused input changes nothing.
import {
  validateEnigmaSettings,
  type EnigmaOrder,
  type EnigmaReason,
  type EnigmaSettings,
} from "../../engine/enigma";

// A link carries the key as untrusted text. The longest valid form is far below this cap.
export const ENIGMA_KEY_FORM_LIMIT = 120;

export const ENIGMA_KEY_FORM_SHAPE_MESSAGE =
  "Enter the key as rotors / window / rings / plugboard, such as I II III / ADU / AAA / AB CD.";

export const ENIGMA_KEY_FORM_TOO_LONG_MESSAGE =
  "This key is too long to read. Check the link.";

export type EnigmaKeyFormReason = EnigmaReason | "shape" | "too-long";

export type EnigmaKeyFormResult =
  | { ok: true; settings: EnigmaSettings }
  | { ok: false; reason: EnigmaKeyFormReason; message: string };

// The canonical text form of a setting. The empty plugboard leaves no trailing space.
export function formatEnigmaKeyForm(settings: EnigmaSettings): string {
  return [
    settings.order.join(" "),
    settings.window,
    settings.rings,
    settings.plugPairs.join(" "),
  ]
    .join(" / ")
    .trimEnd();
}

// Reads the text form back. Each group is checked by validateEnigmaSettings, so a rotor that is not I to V,
// a rotor used twice, a window or ring that is not three letters, a bad pair and more than 10 pairs are all
// refused with the engine's reason and message.
export function parseEnigmaKeyForm(text: string): EnigmaKeyFormResult {
  if (text.length > ENIGMA_KEY_FORM_LIMIT) {
    return {
      ok: false,
      reason: "too-long",
      message: ENIGMA_KEY_FORM_TOO_LONG_MESSAGE,
    };
  }
  const groups = text.split("/").map((group) => group.trim());
  if (groups.length !== 4) {
    return {
      ok: false,
      reason: "shape",
      message: ENIGMA_KEY_FORM_SHAPE_MESSAGE,
    };
  }
  const [rotorGroup = "", windowGroup = "", ringGroup = "", plugGroup = ""] =
    groups;
  // The names are not yet checked, so they are cast to the tuple type here. validateEnigmaSettings checks the
  // count and every name before anything else uses them.
  const rotorNames: string[] = rotorGroup
    .toUpperCase()
    .split(/\s+/)
    .filter((name) => name !== "");
  const settings: EnigmaSettings = {
    order: rotorNames as unknown as EnigmaOrder,
    window: windowGroup.toUpperCase(),
    rings: ringGroup.toUpperCase(),
    plugPairs: plugGroup
      .toUpperCase()
      .split(/\s+/)
      .filter((pair) => pair !== ""),
  };
  const validation = validateEnigmaSettings(settings);
  if (!validation.ok) {
    return {
      ok: false,
      reason: validation.reason,
      message: validation.message,
    };
  }
  return { ok: true, settings };
}
