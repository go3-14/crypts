// The affine page's share link: the page state as a version 1 payload, and the checks a link passes before
// the page uses it. The text is sent as typed, in the text format. The key is sent as "a,b" in k, two
// decimal numbers from 0 to 25 with no sign, no spaces and no leading zero. The break state (the source,
// the practice key, the search and its results, the checks, the reveal and the solved pairs) is never part
// of the payload, so it is never restored.
import type { SharePayloadV1 } from "../../share/codec";

export type AffineShareMode = "encrypt" | "decrypt";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so
// the control says so before it is pressed.
export const AFFINE_SHARE_TEXT_LIMIT = 2000;

export interface AffineShareState {
  mode: AffineShareMode;
  // The step id, for example "enc/c2" or "dec/start".
  stepId: string;
  text: string;
  // The multiplier and shift as typed on the page. A multiplier that is not valid is kept, so the page can
  // show its mapping and its reason, as it does for the learner's own edits.
  a: number;
  b: number;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type AffineApplyResult =
  | { ok: true; state: AffineShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

// One decimal number from 0 to 25: no sign, no spaces and no leading zero. Anything else is refused, so
// the page never clamps or rounds a value from a link.
export function parseKeyNumber(text: string): number | null {
  if (!/^(0|[1-9]\d?)$/.test(text)) return null;
  const value = Number(text);
  return value >= 0 && value <= 25 ? value : null;
}

// The key as the link holds it: "a,b", for example "5,8".
export function keyText(a: number, b: number): string {
  return `${a},${b}`;
}

// Reads "a,b" back into two numbers. Anything that is not exactly two numbers from 0 to 25 gives null.
export function parseKeyText(text: string): { a: number; b: number } | null {
  const parts = text.split(",");
  if (parts.length !== 2) return null;
  const a = parseKeyNumber(parts[0] ?? "");
  const b = parseKeyNumber(parts[1] ?? "");
  if (a === null || b === null) return null;
  return { a, b };
}

export function buildAffinePayload(state: AffineShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "affine",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: keyText(state.a, state.b),
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A
// key outside 0 to 25 is refused, and the page keeps its example.
export function applyAffinePayload(payload: SharePayloadV1): AffineApplyResult {
  if (payload.a !== "affine") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const key = parseKeyText(payload.k);
  if (key === null) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      a: key.a,
      b: key.b,
      sectionId: payload.sec ?? null,
    },
  };
}
