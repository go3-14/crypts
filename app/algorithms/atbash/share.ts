// The Atbash page's share link: the page state as a version 1 payload, and the checks a link passes before the
// page uses it. Atbash has no key, so the key field carries the fixed rule itself: the reversed alphabet. A link
// whose k is anything else is refused, never silently accepted (MONO-02). The break state is never in the
// payload, because Atbash has no break state to share.
import type { SharePayloadV1 } from "../../share/codec";

export type AtbashShareMode = "encrypt" | "decrypt";

// The reversed alphabet: the key every Atbash link carries. A link with any other k is refused.
export const ATBASH_KEY = "ZYXWVUTSRQPONMLKJIHGFEDCBA";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so the control
// says so before it is pressed. It is the same cap the affine page uses.
export const ATBASH_SHARE_TEXT_LIMIT = 2000;

export interface AtbashShareState {
  mode: AtbashShareMode;
  // The step id, for example "enc/c2" or "dec/start".
  stepId: string;
  text: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type AtbashApplyResult =
  | { ok: true; state: AtbashShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildAtbashPayload(state: AtbashShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "atbash",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: ATBASH_KEY,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A payload
// for Atbash whose k is not the reversed alphabet cannot be read, so the page keeps its example and says why.
export function applyAtbashPayload(payload: SharePayloadV1): AtbashApplyResult {
  if (payload.a !== "atbash") {
    return { ok: false, reason: "wrong-cipher" };
  }
  if (payload.k !== ATBASH_KEY) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      sectionId: payload.sec ?? null,
    },
  };
}
