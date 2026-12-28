// The Playfair page's share link: the page state as a version 1 payload, and the checks a link passes
// before the page uses it. The text goes in i as typed. The keyword goes in k, letters only, with spaces
// allowed (the engine drops them). The break state (the source, the hidden practice keyword, the search,
// the results, the checks and the reveal) is never part of the payload, so it is never restored.
import { KEY_MAX_LETTERS } from "../../engine/limits";
import type { SharePayloadV1 } from "../../share/codec";

export type PlayfairShareMode = "encrypt" | "decrypt";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link.
export const PLAYFAIR_SHARE_TEXT_LIMIT = 2000;

export interface PlayfairShareState {
  mode: PlayfairShareMode;
  // The step id, for example "enc/p3" or "enc/start".
  stepId: string;
  text: string;
  keyword: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type PlayfairApplyResult =
  | { ok: true; state: PlayfairShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

// Letters and spaces only, with no more than KEY_MAX_LETTERS letters. Anything else is refused.
export function isPlayfairKeywordText(text: string): boolean {
  if (!/^[A-Za-z ]*$/.test(text)) return false;
  return text.replace(/ /g, "").length <= KEY_MAX_LETTERS;
}

export function buildPlayfairPayload(
  state: PlayfairShareState,
): SharePayloadV1 {
  return {
    v: 1,
    a: "playfair",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: state.keyword,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A
// keyword that is not letters is refused, and the page keeps its example.
export function applyPlayfairPayload(
  payload: SharePayloadV1,
): PlayfairApplyResult {
  if (payload.a !== "playfair") {
    return { ok: false, reason: "wrong-cipher" };
  }
  if (!isPlayfairKeywordText(payload.k)) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      keyword: payload.k,
      sectionId: payload.sec ?? null,
    },
  };
}
