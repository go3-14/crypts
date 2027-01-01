// The one-time pad page's share link. The pad travels as hex. A link that does not check is refused whole.
import { parseBytes } from "../../engine/format";
import type { SharePayloadV1 } from "../../share/codec";
import {
  checkInput,
  showBytes,
  type ByteText,
  type OtpInput,
} from "./inputState";

export interface OtpShareState {
  input: OtpInput;
  stepId: string;
  sectionId: string | null;
}

export type OtpApplyResult =
  | { ok: true; state: OtpShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

// The longest field the link format takes (codec.ts).
const FIELD_LIMIT = 2000;

function asHex(field: ByteText): ByteText {
  const parsed = parseBytes(field.text, field.format);
  return parsed.ok ? showBytes(parsed.bytes, "hex") : field;
}

export function buildOtpPayload(state: OtpShareState): SharePayloadV1 {
  const { mode, message, pad } = state.input;
  // A long message in binary is over the field limit, so the link carries the same bytes in hex.
  const sent = message.text.length > FIELD_LIMIT ? asHex(message) : message;
  return {
    v: 1,
    a: "otp",
    m: mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: sent.text,
    f: sent.format,
    k: asHex(pad).text,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

export function applyOtpPayload(payload: SharePayloadV1): OtpApplyResult {
  if (payload.a !== "otp") return { ok: false, reason: "wrong-cipher" };
  const input: OtpInput = {
    mode: payload.m === "d" ? "decrypt" : "encrypt",
    message: { text: payload.i, format: payload.f },
    pad: { text: payload.k, format: "hex" },
    padSource: "link",
  };
  if (!checkInput(input).ok) return { ok: false, reason: "cannot-read" };
  return {
    ok: true,
    state: { input, stepId: payload.s, sectionId: payload.sec ?? null },
  };
}
