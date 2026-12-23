// Pure byte codec for the AES input fields. No DOM, no React, no routing, and
// no platform encoder or Base64 global (the engine tsconfig has no DOM lib).
// UTF-8 and Base64 are implemented here so that the bytes are never replaced
// or silently changed.

export type ByteFormat = "text" | "hex" | "binary" | "base64";

export const BLOCK_BYTES = 16;

export type FormatReason =
  | "odd-hex-digits"
  | "invalid-hex-char"
  | "invalid-binary-char"
  | "binary-length"
  | "invalid-base64-char"
  | "base64-undecodable"
  | "too-long"
  | "not-utf8";

// Positions are 0-based indexes into the raw input string, counted in UTF-16
// code units (the same units JavaScript string indexes use). `char` is the
// whole code point that caused the error.
export type ParseResult =
  | { ok: true; bytes: Uint8Array }
  | {
      ok: false;
      reason: FormatReason;
      count?: number;
      position?: number;
      char?: string;
    };

export type FormatResult =
  { ok: true; text: string } | { ok: false; reason: "not-utf8" };

export type FitResult =
  | { ok: true; block: Uint8Array; filler: number }
  | { ok: false; reason: "too-long"; count: number };

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function invalid(
  reason: FormatReason,
  position: number,
  char: string,
): ParseResult {
  return { ok: false, reason, position, char };
}

// Splits a string into code points, keeping the UTF-16 index of each one.
function unitsOf(raw: string): { ch: string; index: number }[] {
  const out: { ch: string; index: number }[] = [];
  let index = 0;
  for (const ch of raw) {
    out.push({ ch, index });
    index += ch.length;
  }
  return out;
}

function hexValue(ch: string): number | null {
  if (ch.length !== 1) return null;
  const c = ch.charCodeAt(0);
  if (c >= 48 && c <= 57) return c - 48;
  if (c >= 97 && c <= 102) return c - 87;
  if (c >= 65 && c <= 70) return c - 55;
  return null;
}

function base64Value(ch: string): number {
  return ch.length === 1 ? B64.indexOf(ch) : -1;
}

// Appends the UTF-8 bytes of one code point. The caller guarantees that the
// code point is not a surrogate.
function pushUtf8(cp: number, out: number[]): void {
  if (cp < 0x80) {
    out.push(cp);
  } else if (cp < 0x800) {
    out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
  } else if (cp < 0x10000) {
    out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  } else {
    out.push(
      0xf0 | (cp >> 18),
      0x80 | ((cp >> 12) & 0x3f),
      0x80 | ((cp >> 6) & 0x3f),
      0x80 | (cp & 0x3f),
    );
  }
}

// Strict UTF-8 decoder. Returns null for overlong forms, surrogate code points,
// code points above U+10FFFF, stray continuation bytes and truncated sequences.
// It never substitutes a replacement character.
function decodeUtf8(bytes: Uint8Array): string | null {
  let out = "";
  let i = 0;
  const n = bytes.length;
  while (i < n) {
    const b0 = bytes[i] ?? 0;
    if (b0 < 0x80) {
      out += String.fromCharCode(b0);
      i += 1;
      continue;
    }
    let len: number;
    let cp: number;
    let min: number;
    if (b0 >= 0xc2 && b0 <= 0xdf) {
      len = 2;
      cp = b0 & 0x1f;
      min = 0x80;
    } else if (b0 >= 0xe0 && b0 <= 0xef) {
      len = 3;
      cp = b0 & 0x0f;
      min = 0x800;
    } else if (b0 >= 0xf0 && b0 <= 0xf4) {
      len = 4;
      cp = b0 & 0x07;
      min = 0x10000;
    } else {
      return null;
    }
    if (i + len > n) return null;
    for (let k = 1; k < len; k += 1) {
      const b = bytes[i + k] ?? 0;
      if ((b & 0xc0) !== 0x80) return null;
      cp = (cp << 6) | (b & 0x3f);
    }
    if (cp < min || cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
      return null;
    }
    out += String.fromCodePoint(cp);
    i += len;
  }
  return out;
}

function parseText(raw: string): ParseResult {
  const out: number[] = [];
  for (const { ch, index } of unitsOf(raw)) {
    const cp = ch.codePointAt(0) ?? 0;
    // A lone surrogate cannot be written as UTF-8. Encoding it would need a
    // replacement character, which would change the bytes, so it is rejected.
    if (cp >= 0xd800 && cp <= 0xdfff) {
      return { ok: false, reason: "not-utf8", position: index, char: ch };
    }
    pushUtf8(cp, out);
  }
  return { ok: true, bytes: Uint8Array.from(out) };
}

function parseHex(raw: string): ParseResult {
  const nibbles: number[] = [];
  for (const { ch, index } of unitsOf(raw)) {
    if (ch === " ") continue;
    const v = hexValue(ch);
    if (v === null) return invalid("invalid-hex-char", index, ch);
    nibbles.push(v);
  }
  if (nibbles.length % 2 !== 0) {
    return { ok: false, reason: "odd-hex-digits", count: nibbles.length };
  }
  const bytes = new Uint8Array(nibbles.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = ((nibbles[2 * i] ?? 0) << 4) | (nibbles[2 * i + 1] ?? 0);
  }
  return { ok: true, bytes };
}

function parseBinary(raw: string): ParseResult {
  const bits: number[] = [];
  for (const { ch, index } of unitsOf(raw)) {
    if (ch === " ") continue;
    if (ch !== "0" && ch !== "1") {
      return invalid("invalid-binary-char", index, ch);
    }
    bits.push(ch === "1" ? 1 : 0);
  }
  if (bits.length % 8 !== 0) {
    return { ok: false, reason: "binary-length", count: bits.length };
  }
  const bytes = new Uint8Array(bits.length / 8);
  for (let i = 0; i < bytes.length; i += 1) {
    let value = 0;
    for (let k = 0; k < 8; k += 1) {
      value = (value << 1) | (bits[8 * i + k] ?? 0);
    }
    bytes[i] = value;
  }
  return { ok: true, bytes };
}

function parseBase64(raw: string): ParseResult {
  const values: number[] = [];
  let padStart = -1;
  let padCount = 0;
  for (const { ch, index } of unitsOf(raw)) {
    if (ch === "=") {
      if (padStart === -1) padStart = index;
      padCount += 1;
      continue;
    }
    // Any character after padding has started means the first "=" is outside
    // the trailing padding, so that "=" is the offending character.
    if (padStart !== -1) {
      return invalid("invalid-base64-char", padStart, "=");
    }
    const v = base64Value(ch);
    if (v === -1) return invalid("invalid-base64-char", index, ch);
    values.push(v);
  }
  if (padCount > 2) return { ok: false, reason: "base64-undecodable" };
  if ((values.length + padCount) % 4 !== 0) {
    return { ok: false, reason: "base64-undecodable" };
  }

  const out: number[] = [];
  let i = 0;
  while (i < values.length) {
    const remaining = values.length - i;
    const a = values[i] ?? 0;
    const b = values[i + 1] ?? 0;
    if (remaining >= 4) {
      const c = values[i + 2] ?? 0;
      const d = values[i + 3] ?? 0;
      out.push(
        ((a << 2) | (b >> 4)) & 0xff,
        (((b & 0x0f) << 4) | (c >> 2)) & 0xff,
        (((c & 0x03) << 6) | d) & 0xff,
      );
      i += 4;
    } else if (remaining === 3) {
      const c = values[i + 2] ?? 0;
      // Unused low bits of the last character must be zero (RFC 4648 section
      // 3.5), so each byte string has exactly one Base64 spelling.
      if ((c & 0x03) !== 0) return { ok: false, reason: "base64-undecodable" };
      out.push(
        ((a << 2) | (b >> 4)) & 0xff,
        (((b & 0x0f) << 4) | (c >> 2)) & 0xff,
      );
      i += 3;
    } else if (remaining === 2) {
      if ((b & 0x0f) !== 0) return { ok: false, reason: "base64-undecodable" };
      out.push(((a << 2) | (b >> 4)) & 0xff);
      i += 2;
    } else {
      return { ok: false, reason: "base64-undecodable" };
    }
  }
  return { ok: true, bytes: Uint8Array.from(out) };
}

export function parseBytes(raw: string, format: ByteFormat): ParseResult {
  switch (format) {
    case "text":
      return parseText(raw);
    case "hex":
      return parseHex(raw);
    case "binary":
      return parseBinary(raw);
    case "base64":
      return parseBase64(raw);
  }
}

function hexOf(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(" ");
}

function binaryOf(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join(" ");
}

function base64Of(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const has1 = i + 1 < bytes.length;
    const has2 = i + 2 < bytes.length;
    const b0 = bytes[i] ?? 0;
    const b1 = has1 ? (bytes[i + 1] ?? 0) : 0;
    const b2 = has2 ? (bytes[i + 2] ?? 0) : 0;
    const n = (b0 << 16) | (b1 << 8) | b2;
    out +=
      B64.charAt((n >> 18) & 0x3f) +
      B64.charAt((n >> 12) & 0x3f) +
      (has1 ? B64.charAt((n >> 6) & 0x3f) : "=") +
      (has2 ? B64.charAt(n & 0x3f) : "=");
  }
  return out;
}

export function formatBytes(
  bytes: Uint8Array,
  format: ByteFormat,
): FormatResult {
  switch (format) {
    case "text": {
      const text = decodeUtf8(bytes);
      return text === null
        ? { ok: false, reason: "not-utf8" }
        : { ok: true, text };
    }
    case "hex":
      return { ok: true, text: hexOf(bytes) };
    case "binary":
      return { ok: true, text: binaryOf(bytes) };
    case "base64":
      return { ok: true, text: base64Of(bytes) };
  }
}

// Fits input into one 16-byte block. Input is checked by length first, so an
// oversized input is rejected without copying it. Nothing is truncated.
export function fitBlock(bytes: Uint8Array): FitResult {
  if (bytes.length > BLOCK_BYTES) {
    return { ok: false, reason: "too-long", count: bytes.length };
  }
  const block = new Uint8Array(BLOCK_BYTES);
  block.set(bytes);
  return { ok: true, block, filler: BLOCK_BYTES - bytes.length };
}
