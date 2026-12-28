// The rail fence page's share link: the page state as a version 1 payload, and the checks a link passes
// before the page uses it. The text is sent as typed, in the text format, and the rail count is sent as a
// digit string in k. The practice rail count is never part of the payload, so a link cannot carry it: the
// break state (the source, the ranking, the checks and the reveal) is never restored either.
import type { SharePayloadV1 } from "../../share/codec";
import { RAIL_MAX, RAIL_MIN } from "../../engine/railfence";

export type RailShareMode = "encrypt" | "decrypt";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so the
// control says so before it is pressed.
export const RAIL_SHARE_TEXT_LIMIT = 2000;

export interface RailShareState {
  mode: RailShareMode;
  // The step id, for example "enc/z3" or "enc/start".
  stepId: string;
  text: string;
  // The rail count, a whole number from RAIL_MIN to RAIL_MAX. The page does not offer a link for another count.
  rails: number;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type RailApplyResult =
  | { ok: true; state: RailShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

// One decimal number: no sign, no spaces and no leading zero. Anything else is refused.
function parseRailCount(text: string): number | null {
  if (!/^(0|[1-9]\d?)$/.test(text)) return null;
  const value = Number(text);
  return value >= RAIL_MIN && value <= RAIL_MAX ? value : null;
}

export function buildRailPayload(state: RailShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "rail",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: String(state.rails),
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A
// rail count outside 2 to 10 is refused, and the page keeps its example.
export function applyRailPayload(payload: SharePayloadV1): RailApplyResult {
  if (payload.a !== "rail") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const rails = parseRailCount(payload.k);
  if (rails === null) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      rails,
      sectionId: payload.sec ?? null,
    },
  };
}
