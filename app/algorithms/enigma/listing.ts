// Pseudocode for one Enigma letter, as the trace steps through it. Each id is one stage of the signal
// path, in the order the machine applies it. The trace's line ids must come from this list.
import type { EnigmaStage } from "../../engine/enigma";

export const ENIGMA_LISTING_ID = "enigma";

export interface ListingLine {
  id: string;
  code: string;
}

export const ENIGMA_LINES: readonly ListingLine[] = [
  { id: "loop", code: "for each letter p of the message:" },
  { id: "step", code: "  step the rotors: the right rotor always steps" },
  { id: "plug-in", code: "  c ← plugboard(p)" },
  { id: "right-fwd", code: "  c ← right rotor, forward (c)" },
  { id: "middle-fwd", code: "  c ← middle rotor, forward (c)" },
  { id: "left-fwd", code: "  c ← left rotor, forward (c)" },
  { id: "reflector", code: "  c ← reflector B (c)" },
  { id: "left-back", code: "  c ← left rotor, back (c)" },
  { id: "middle-back", code: "  c ← middle rotor, back (c)" },
  { id: "right-back", code: "  c ← right rotor, back (c)" },
  { id: "plug-out", code: "  c ← plugboard(c)" },
  { id: "emit", code: "  output c as a letter" },
];

export const ENIGMA_LINE_IDS: ReadonlySet<string> = new Set(
  ENIGMA_LINES.map((line) => line.id),
);

// The stage names of the engine's signal path, mapped to the listing line that performs them.
export const ENIGMA_STAGE_LINE: Readonly<Record<EnigmaStage, string>> = {
  "plugboard-in": "plug-in",
  "right-forward": "right-fwd",
  "middle-forward": "middle-fwd",
  "left-forward": "left-fwd",
  reflector: "reflector",
  "left-back": "left-back",
  "middle-back": "middle-back",
  "right-back": "right-back",
  "plugboard-out": "plug-out",
};
