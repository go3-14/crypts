// The RC4 page's share link. The key field carries the state size and the key as "size:key", the key in hex. A link
// that does not check is refused whole.
import type { SharePayloadV1 } from "../../share/codec";
import { asHex, forLink } from "../../ui/input/byteFields";
import { checkInput, type Rc4Input } from "./inputState";

export interface Rc4ShareState {
  input: Rc4Input;
  stepId: string;
  sectionId: string | null;
}

export type Rc4ApplyResult =
  | { ok: true; state: Rc4ShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildRc4Payload(state: Rc4ShareState): SharePayloadV1 {
  const { mode, message, key, size } = state.input;
  const sent = forLink(message);
  return {
    v: 1,
    a: "rc4",
    m: mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: sent.text,
    f: sent.format,
    k: `${size}:${asHex(key).text}`,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

export function applyRc4Payload(payload: SharePayloadV1): Rc4ApplyResult {
  if (payload.a !== "rc4") return { ok: false, reason: "wrong-cipher" };
  const [size, key, ...rest] = payload.k.split(":");
  if (
    (size !== "16" && size !== "256") ||
    key === undefined ||
    rest.length > 0
  ) {
    return { ok: false, reason: "cannot-read" };
  }
  const input: Rc4Input = {
    mode: payload.m === "d" ? "decrypt" : "encrypt",
    message: { text: payload.i, format: payload.f },
    key: { text: key, format: "hex" },
    keySource: "link",
    size: size === "16" ? 16 : 256,
  };
  if (!checkInput(input).ok) return { ok: false, reason: "cannot-read" };
  return {
    ok: true,
    state: { input, stepId: payload.s, sectionId: payload.sec ?? null },
  };
}
