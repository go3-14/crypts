// The Caesar page's share link: the page state as a version 1 payload, and the checks a link passes
// before the page uses it. The text is sent as typed, in the text format, and the shift as a decimal
// string in k. The break state (the source, the practice shift, the slider pick, the ranking and any
// reveal) is never part of the payload, so it is never restored.
import type { SharePayloadV1 } from "../../share/codec";

export type CaesarShareMode = "encrypt" | "decrypt";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so
// the control says so before it is pressed.
export const CAESAR_SHARE_TEXT_LIMIT = 2000;

export interface CaesarShareState {
  mode: CaesarShareMode;
  // The step id, for example "enc/c2" or "dec/start".
  stepId: string;
  text: string;
  // One shift from 0 to 25.
  shift: number;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type CaesarApplyResult =
  | { ok: true; state: CaesarShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

// The shift as the link holds it: a decimal number from 0 to 25 with no sign, no spaces and no
// leading zero. Anything else is refused, so the page never clamps or rounds a shift from a link.
export function parseShiftText(text: string): number | null {
  if (!/^(0|[1-9]\d?)$/.test(text)) return null;
  const shift = Number(text);
  return shift >= 0 && shift <= 25 ? shift : null;
}

export function buildCaesarPayload(state: CaesarShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "caesar",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: String(state.shift),
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead.
// A shift outside 0 to 25 is refused, and the page keeps its example.
export function applyCaesarPayload(payload: SharePayloadV1): CaesarApplyResult {
  if (payload.a !== "caesar") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const shift = parseShiftText(payload.k);
  if (shift === null) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      shift,
      sectionId: payload.sec ?? null,
    },
  };
}
