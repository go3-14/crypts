// The columnar page's share link: the page state as a version 1 payload, and the checks a link passes before
// the page uses it. The text is sent as typed, in the text format. The keyword is sent in k, letters only. The
// column order that the learner moved by hand is never part of the payload, and neither is the break state
// (the practice text, the search and its results, the checks and the reveal), so none of it is restored.
import type { SharePayloadV1 } from "../../share/codec";
import { ColumnarError, columnarOrderFromKeyword } from "../../engine/columnar";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so the
// control says so before it is pressed.
export const COLUMNAR_SHARE_TEXT_LIMIT = 2000;

export interface ColumnarShareState {
  // The step id, for example "enc/w3" or "enc/start".
  stepId: string;
  // The text as typed on the page, which is the plaintext in Encrypt mode.
  text: string;
  // The keyword as typed. It is letters only when the page can encrypt with it.
  keyword: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type ColumnarApplyResult =
  | { ok: true; state: ColumnarShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildColumnarPayload(
  state: ColumnarShareState,
): SharePayloadV1 {
  return {
    v: 1,
    a: "columnar",
    m: "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: state.keyword,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A
// keyword the engine refuses, with a non-letter or a length outside 2 to 12, is refused too, so the page
// keeps its example and never clamps a value from a link.
export function applyColumnarPayload(
  payload: SharePayloadV1,
): ColumnarApplyResult {
  if (payload.a !== "columnar") {
    return { ok: false, reason: "wrong-cipher" };
  }
  try {
    columnarOrderFromKeyword(payload.k);
  } catch (error) {
    if (error instanceof ColumnarError) {
      return { ok: false, reason: "cannot-read" };
    }
    throw error;
  }
  return {
    ok: true,
    state: {
      stepId: payload.s,
      text: payload.i,
      keyword: payload.k,
      sectionId: payload.sec ?? null,
    },
  };
}
