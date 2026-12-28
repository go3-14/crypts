// The Hill page's share link: the page state as a version 1 payload, and the checks a link passes before the
// page uses it. The key is sent as letters in k, one letter per entry in row order, with A equal 0. A 2 by 2
// key is 4 letters and a 3 by 3 key is 9. The break state is never part of the payload.
import type { SharePayloadV1 } from "../../share/codec";
import type { HillKey } from "../../engine/hill";

export type HillShareMode = "encrypt" | "decrypt";

export interface HillShareState {
  mode: HillShareMode;
  // The step id, for example "enc/b1" or "dec/start".
  stepId: string;
  // The text as typed. In Decrypt mode this is the ciphertext.
  text: string;
  key: HillKey;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type HillApplyResult =
  | { ok: true; state: HillShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

const LETTER_A = 65;

// The longest text a share link carries, the same limit as the other pages.
export const HILL_SHARE_TEXT_LIMIT = 2000;

// The key as letters in row order, for example [[3, 3], [2, 5]] gives "DDCF".
export function hillKeyToText(key: HillKey): string {
  let out = "";
  for (const row of key) {
    for (const value of row) {
      out += String.fromCharCode(LETTER_A + value);
    }
  }
  return out;
}

// Reads letters back into a 2 by 2 or 3 by 3 key. Any other length, or a character that is not A to Z,
// gives null, so the page keeps its example rather than guessing.
export function hillKeyFromText(text: string): HillKey | null {
  if (text.length !== 4 && text.length !== 9) return null;
  if (!/^[A-Z]+$/.test(text)) return null;
  const values = Array.from(text, (ch) => ch.charCodeAt(0) - LETTER_A);
  const size = text.length === 4 ? 2 : 3;
  const key: HillKey = [];
  for (let r = 0; r < size; r += 1) {
    key.push(values.slice(r * size, r * size + size));
  }
  return key;
}

export function buildHillPayload(state: HillShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "hill",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: hillKeyToText(state.key),
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks a payload before the page uses it. A payload for another algorithm names that page instead. A
// key that is not 4 or 9 letters is refused, and the page keeps its example.
export function applyHillPayload(payload: SharePayloadV1): HillApplyResult {
  if (payload.a !== "hill") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const key = hillKeyFromText(payload.k);
  if (key === null) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      key,
      sectionId: payload.sec ?? null,
    },
  };
}
