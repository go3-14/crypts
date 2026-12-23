// The Vigenere page's share link: the page state as a version 1 payload, and the check a
// link passes before the page uses it. The text is sent as typed, in the text format, and
// the key as typed. A text over the schema's length cap is never sent, so a link cannot
// restore a text the page would not accept.
import type { SharePayloadV1 } from "../../share/codec";
import { checkKey } from "../../engine/vigenere";

export type VigenereShareMode = "encrypt" | "decrypt";

// The schema's cap on the text field (codec.ts, field i). A longer text cannot be put in a link, so
// the control says so before it is pressed.
export const VIGENERE_SHARE_TEXT_LIMIT = 2000;

export interface VigenereShareState {
  mode: VigenereShareMode;
  // The step id, for example "encrypt/c3" or "encrypt/start".
  stepId: string;
  text: string;
  key: string;
}

export type VigenereApplyResult =
  | { ok: true; state: VigenereShareState; key: string }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildVigenerePayload(
  state: VigenereShareState,
): SharePayloadV1 {
  return {
    v: 1,
    a: "vig",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.text,
    f: "text",
    k: state.key,
  };
}

// The key is checked the way the page checks a typed key, and the normalised key is the
// one the page uses. A key that does not check is refused, never replaced by the example.
export function applyVigenerePayload(
  payload: SharePayloadV1,
): VigenereApplyResult {
  if (payload.a !== "vig") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const key = checkKey(payload.k);
  if (!key.ok) {
    return { ok: false, reason: "cannot-read" };
  }
  return {
    ok: true,
    state: {
      mode: payload.m === "d" ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: payload.i,
      key: payload.k,
    },
    key: key.key,
  };
}
