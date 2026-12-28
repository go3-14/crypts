// The Autokey share payload. The link carries the ciphertext in field i and the primer in field k. The
// primer is the learner's own key and is sent as typed. The hidden practice primer is never part of a
// payload, because the state the builder takes has no field for it. In Decrypt mode the ciphertext is
// the text the learner typed; in Encrypt mode it is the output the page made from the typed plaintext.
import { autokeyDecrypt, checkPrimer } from "../../engine/autokey";
import type { SharePayloadV1 } from "../../share/codec";

export type AutokeyShareMode = "encrypt" | "decrypt";

export interface AutokeyShareState {
  mode: AutokeyShareMode;
  // The step id, for example "enc/c2" or "dec/start".
  stepId: string;
  // The ciphertext the page shows. It goes in field i.
  ciphertext: string;
  // The primer as typed, 1 to 12 letters. It goes in field k.
  primer: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export function buildAutokeyPayload(state: AutokeyShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "autokey",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.ciphertext,
    f: "text",
    k: state.primer,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

export interface AutokeyApplied {
  mode: AutokeyShareMode;
  stepId: string;
  // The text the learner typed: the plaintext in Encrypt mode, the ciphertext in Decrypt mode.
  text: string;
  primer: string;
  sectionId: string | null;
}

export type AutokeyApplyResult =
  | { ok: true; state: AutokeyApplied }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

// Reads a payload back into the page state. A link for another cipher is refused with its own reason,
// and a primer the engine refuses is refused as unreadable. An Encrypt link carries the ciphertext, so
// the plaintext the learner typed is recovered from it with the same primer.
export function applyAutokeyPayload(
  payload: SharePayloadV1,
): AutokeyApplyResult {
  if (payload.a !== "autokey") {
    return { ok: false, reason: "wrong-cipher" };
  }
  const check = checkPrimer(payload.k);
  if (!check.ok) {
    return { ok: false, reason: "cannot-read" };
  }
  const decrypt = payload.m === "d";
  return {
    ok: true,
    state: {
      mode: decrypt ? "decrypt" : "encrypt",
      stepId: payload.s,
      text: decrypt ? payload.i : autokeyDecrypt(payload.i, check.primer),
      primer: check.primer,
      sectionId: payload.sec ?? null,
    },
  };
}
