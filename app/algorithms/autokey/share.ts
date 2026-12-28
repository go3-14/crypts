// The Autokey share payload. The link carries the ciphertext in field i and the primer in field k. The
// primer is the learner's own key and is sent as typed. The hidden practice primer is never part of a
// payload, because the state the builder takes has no field for it.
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
