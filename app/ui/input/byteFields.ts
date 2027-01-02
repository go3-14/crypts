// The value of a byte field, and what every page does with one.
import { formatBytes, parseBytes, type ByteFormat } from "../../engine/format";
import { PAD_BYTE_LIMIT } from "../../engine/limits";
import { plural } from "./byteIssue";

export interface ByteText {
  text: string;
  format: ByteFormat;
}

export type RandomBytes = (length: number) => Uint8Array;

// Bytes in a format, or in hex when they are not valid text.
export function showBytes(bytes: Uint8Array, format: ByteFormat): ByteText {
  const shown = formatBytes(bytes, format);
  if (shown.ok) return { text: shown.text, format };
  const hex = formatBytes(bytes, "hex");
  return { text: hex.ok ? hex.text : "", format: "hex" };
}

// The same bytes in hex. Text that cannot be read stays as it is.
export function asHex(field: ByteText): ByteText {
  const parsed = parseBytes(field.text, field.format);
  return parsed.ok ? showBytes(parsed.bytes, "hex") : field;
}

export function limitIssue(length: number): string | null {
  return length > PAD_BYTE_LIMIT
    ? `This is ${length} bytes. The limit is ${PAD_BYTE_LIMIT}. Remove ${plural(length - PAD_BYTE_LIMIT, "byte")}.`
    : null;
}

// The longest field a link takes (app/share/codec.ts).
const LINK_FIELD_LIMIT = 2000;

// A long message in binary is over the link's field limit, so the link carries the same bytes in hex.
export function forLink(field: ByteText): ByteText {
  return field.text.length > LINK_FIELD_LIMIT ? asHex(field) : field;
}
