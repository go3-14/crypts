// The ChaCha20 page's share link. The key field carries the key, nonce and counter as "key:nonce:counter", the
// first two in hex. A link that does not check is refused whole.
import type { SharePayloadV1 } from "../../share/codec";
import { asHex, forLink } from "../../ui/input/byteFields";
import { checkInput, type ChachaInput } from "./inputState";

export interface ChachaShareState {
  input: ChachaInput;
  stepId: string;
  sectionId: string | null;
}

export type ChachaApplyResult =
  | { ok: true; state: ChachaShareState }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function buildChachaPayload(state: ChachaShareState): SharePayloadV1 {
  const { mode, message, key, nonce, counter } = state.input;
  const sent = forLink(message);
  return {
    v: 1,
    a: "chacha",
    m: mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: sent.text,
    f: sent.format,
    k: `${asHex(key).text}:${asHex(nonce).text}:${counter.trim()}`,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

export function applyChachaPayload(payload: SharePayloadV1): ChachaApplyResult {
  if (payload.a !== "chacha") return { ok: false, reason: "wrong-cipher" };
  const [key, nonce, counter, ...rest] = payload.k.split(":");
  if (
    key === undefined ||
    nonce === undefined ||
    counter === undefined ||
    rest.length > 0
  ) {
    return { ok: false, reason: "cannot-read" };
  }
  const input: ChachaInput = {
    mode: payload.m === "d" ? "decrypt" : "encrypt",
    message: { text: payload.i, format: payload.f },
    key: { text: key, format: "hex" },
    nonce: { text: nonce, format: "hex" },
    counter,
    keySource: "link",
  };
  if (!checkInput(input).ok) return { ok: false, reason: "cannot-read" };
  return {
    ok: true,
    state: { input, stepId: payload.s, sectionId: payload.sec ?? null },
  };
}
