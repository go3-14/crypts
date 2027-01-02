import { deflateSync, inflateSync } from "fflate";
import * as v from "valibot";
import { base64urlDecode, base64urlEncode } from "./base64url";

// Version 1 fragment: "v1." followed by base64url(raw DEFLATE(JSON)).
// Published links must keep opening, so version 1 is permanent (D-17).
export const SHARE_PREFIX = "v1.";
export const MAX_LINK_FRAGMENT_CHARS = 2000;
export const MAX_INFLATED_BYTES = 16384;

// The algorithm values a link may carry. aes and vig are the Phase 2 values and stay
// unchanged. The four classical values were added in Phase 3 as an additive change,
// so version 1 links from before still decode.
export const SHARE_ALGORITHMS = [
  "aes",
  "vig",
  "caesar",
  "atbash",
  "affine",
  "subst",
  "autokey",
  "enigma",
  "playfair",
  "hill",
  "rail",
  "columnar",
  "otp",
  "chacha",
  "rc4",
] as const;

export const SharePayloadSchema = v.strictObject({
  v: v.literal(1),
  a: v.picklist(SHARE_ALGORITHMS),
  m: v.picklist(["e", "d"]),
  s: v.pipe(v.string(), v.maxLength(40)),
  i: v.pipe(v.string(), v.maxLength(2000)),
  k: v.pipe(v.string(), v.maxLength(2000)),
  f: v.picklist(["text", "hex", "binary", "base64"]),
  n: v.optional(v.picklist([128, 192, 256])),
  sec: v.optional(v.pipe(v.string(), v.maxLength(40))),
});

export type SharePayloadV1 = v.InferOutput<typeof SharePayloadSchema>;

export type ShareDecodeReason =
  | "too-long"
  | "unknown-version"
  | "bad-prefix"
  | "bad-charset"
  | "bad-deflate"
  | "too-large"
  | "bad-utf8"
  | "bad-json"
  | "bad-schema";

export type ShareDecodeResult =
  | { ok: true; payload: SharePayloadV1 }
  | { ok: false; reason: ShareDecodeReason };

export type ShareEncodeResult =
  | { ok: true; fragment: string }
  | { ok: false; reason: "too-long"; length: number }
  | { ok: false; reason: "invalid-payload" };

// The engine config has no DOM lib, so the UTF-8 codec is declared here and read
// from globalThis. Both constructors exist in every supported runtime.
type Utf8Encoder = { encode(input: string): Uint8Array };
type Utf8Decoder = { decode(input: Uint8Array): string };
type Utf8DecoderConstructor = new (
  label: string,
  options: { fatal: boolean },
) => Utf8Decoder;
type Utf8EncoderConstructor = new () => Utf8Encoder;

const host = globalThis as unknown as {
  TextEncoder: Utf8EncoderConstructor;
  TextDecoder: Utf8DecoderConstructor;
};

export function encodeShare(
  payload: v.InferInput<typeof SharePayloadSchema>,
): ShareEncodeResult {
  const parsed = v.safeParse(SharePayloadSchema, payload);
  if (!parsed.success) return { ok: false, reason: "invalid-payload" };

  const json = JSON.stringify(parsed.output);
  const bytes = new host.TextEncoder().encode(json);
  const fragment = SHARE_PREFIX + base64urlEncode(deflateSync(bytes));

  if (fragment.length > MAX_LINK_FRAGMENT_CHARS) {
    return { ok: false, reason: "too-long", length: fragment.length };
  }
  return { ok: true, fragment };
}

// Checks run in a fixed order and stop at the first failure. The reasons never
// include the fragment or the decoded text.
export function decodeShare(fragment: string): ShareDecodeResult {
  if (fragment.length > MAX_LINK_FRAGMENT_CHARS) {
    return { ok: false, reason: "too-long" };
  }

  const versionMatch = /^v(\d+)\./.exec(fragment);
  if (versionMatch && Number(versionMatch[1]) !== 1) {
    return { ok: false, reason: "unknown-version" };
  }
  if (!fragment.startsWith(SHARE_PREFIX)) {
    return { ok: false, reason: "bad-prefix" };
  }

  const bytes = base64urlDecode(fragment.slice(SHARE_PREFIX.length));
  if (bytes === null) return { ok: false, reason: "bad-charset" };

  // fflate does not throw when a fixed output buffer fills. It stops decoding and returns the bytes
  // it wrote, so a bomb costs about the cap to inflate, not its full size. The buffer is one byte over
  // the cap, so a result of that length is the signal that the payload is over the cap, and the length
  // check below turns it into too-large.
  let inflated: Uint8Array;
  try {
    inflated = inflateSync(bytes, {
      out: new Uint8Array(MAX_INFLATED_BYTES + 1),
    });
  } catch {
    return { ok: false, reason: "bad-deflate" };
  }
  if (inflated.length > MAX_INFLATED_BYTES) {
    return { ok: false, reason: "too-large" };
  }

  let text: string;
  try {
    text = new host.TextDecoder("utf-8", { fatal: true }).decode(inflated);
  } catch {
    return { ok: false, reason: "bad-utf8" };
  }

  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: "bad-json" };
  }

  const checked = v.safeParse(SharePayloadSchema, value);
  if (!checked.success) return { ok: false, reason: "bad-schema" };
  return { ok: true, payload: checked.output };
}
