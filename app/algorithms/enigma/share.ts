// The Enigma page's share link: the ciphertext in i, and the key in k in the one text form (keyForm.ts). The
// payload carries the ciphertext and the k form only. The break state (the practice source, the hidden
// settings, the search and its results, the checks and the reveal) is never part of a link, so it is never
// restored. The settings travel in the URL fragment, which no server receives.
import type { SharePayloadV1 } from "../../share/codec";
import type { EnigmaSettings } from "../../engine/enigma";
import { formatEnigmaKeyForm, parseEnigmaKeyForm } from "./keyForm";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link.
export const ENIGMA_SHARE_TEXT_LIMIT = 2000;

export interface EnigmaShareState {
  // The ciphertext as the learner has it: letters, spaces and punctuation as typed.
  ciphertext: string;
  settings: EnigmaSettings;
  // The step the learner was on, for example "enc/start".
  stepId: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type EnigmaApplyResult =
  | { ok: true; state: EnigmaShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildEnigmaPayload(state: EnigmaShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "enigma",
    m: "e",
    s: state.stepId,
    i: state.ciphertext,
    f: "text",
    k: formatEnigmaKeyForm(state.settings),
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A
// k value that does not parse is refused, and the page keeps its example.
export function applyEnigmaPayload(payload: SharePayloadV1): EnigmaApplyResult {
  if (payload.a !== "enigma") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const parsed = parseEnigmaKeyForm(payload.k);
  if (!parsed.ok) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      ciphertext: payload.i,
      settings: parsed.settings,
      stepId: payload.s,
      sectionId: payload.sec ?? null,
    },
  };
}
