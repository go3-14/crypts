// The AES page's share link: the page state as a version 1 payload, and the checks a
// link passes before the page uses it (D-17, D-28). The key travels as hex in k, whatever
// format the page shows it in, and it is never padded. The wrong-algorithm and
// cannot-be-read results are the two the page shows as banners.
import type { AesKeySize } from "../../engine/aes";
import type { ByteFormat } from "../../engine/format";
import type { SharePayloadV1 } from "../../share/codec";
import type { AesGranularity } from "./trace";
import { checkKey, checkPlaintext, type AesMode } from "./ui/aesInputState";

export interface AesShareState {
  mode: AesMode;
  // The step id, for example "encrypt/r1/sub" or "encrypt/r1/sub/b5".
  stepId: string;
  // The plaintext or ciphertext field as typed, in its format.
  inputText: string;
  inputFormat: ByteFormat;
  keySize: AesKeySize;
  // The key as lowercase hex, whatever format the page shows.
  keyHex: string;
  // The section the learner was in when the link was copied, or null.
  sectionId: string | null;
}

export type AesApplyResult =
  | {
      ok: true;
      state: AesShareState;
      // The checked block the trace is built from (padded in Encrypt, exact in Decrypt).
      block: Uint8Array;
      keyBytes: Uint8Array;
    }
  | { ok: false; reason: "wrong-cipher" | "cannot-read" };

export function hexOf(bytes: Uint8Array): string {
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join(
    "",
  );
}

// A step id with a /b{k} or /c{j} suffix is a byte-granularity step (trace.ts).
export function granularityOf(stepId: string): AesGranularity {
  return /\/[bc]\d+$/.test(stepId) ? "byte" : "operation";
}

export function buildAesPayload(state: AesShareState): SharePayloadV1 {
  return {
    v: 1,
    a: "aes",
    m: state.mode === "decrypt" ? "d" : "e",
    s: state.stepId,
    i: state.inputText,
    f: state.inputFormat,
    k: state.keyHex,
    n: state.keySize,
    ...(state.sectionId === null ? {} : { sec: state.sectionId }),
  };
}

// Checks the payload before the page uses any of it. A payload for another algorithm is
// refused as the wrong cipher. A payload without a key size, with a key whose length does
// not match the size (or the size's 16, 24 or 32 bytes), or with an input that does not
// check in its format and mode, is refused as unreadable. Nothing is padded or repaired.
export function applyAesPayload(payload: SharePayloadV1): AesApplyResult {
  if (payload.a !== "aes") {
    return { ok: false, reason: "wrong-cipher" };
  }
  if (payload.n === undefined) {
    return { ok: false, reason: "cannot-read" };
  }
  const mode: AesMode = payload.m === "d" ? "decrypt" : "encrypt";

  const key = checkKey(payload.k, "hex", payload.n);
  if (!key.ok) {
    return { ok: false, reason: "cannot-read" };
  }
  const plain = checkPlaintext(payload.i, payload.f, mode);
  if (!plain.ok) {
    return { ok: false, reason: "cannot-read" };
  }

  return {
    ok: true,
    state: {
      mode,
      stepId: payload.s,
      inputText: payload.i,
      inputFormat: payload.f,
      keySize: payload.n,
      keyHex: hexOf(key.bytes),
      sectionId: payload.sec ?? null,
    },
    block: plain.block,
    keyBytes: key.bytes,
  };
}
