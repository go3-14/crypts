// The substitution page's share link: the page state as a version 1 payload, and the checks a link passes before
// the page uses it. The text is sent as typed, in the text format. The key is sent in k as the 26 capital letters
// of the cipher alphabet, the last valid key the page holds. The break state (the source, the practice key, the
// hand board guesses and locks, the search and its results, the check, the reveal, the comparison and the replay)
// is never part of the payload, so it is never restored.
import { validateKey } from "../../engine/substitution";
import type { SharePayloadV1 } from "../../share/codec";

export type SubstitutionShareMode = "encrypt" | "decrypt";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so
// the control says so before it is pressed.
export const SUBSTITUTION_SHARE_TEXT_LIMIT = 2000;

export interface SubstitutionShareState {
  mode: SubstitutionShareMode;
  // The step id, for example "enc/c2" or "dec/start".
  stepId: string;
  text: string;
  // A rearrangement of A to Z, as capitals.
  key: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type SubstitutionApplyResult =
  | { ok: true; state: SubstitutionShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildSubstitutionPayload(
  state: SubstitutionShareState,
): SharePayloadV1 {
  return {
    v: 1,
    a: "subst",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: state.key,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A key
// that is not a rearrangement of A to Z is refused, and the page keeps its example. Nothing is repaired.
export function applySubstitutionPayload(
  payload: SharePayloadV1,
): SubstitutionApplyResult {
  if (payload.a !== "subst") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const check = validateKey(payload.k);
  if (!check.valid) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      key: check.key,
      sectionId: payload.sec ?? null,
    },
  };
}
