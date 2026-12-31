// The rules of the one-time pad page's input: when a pad is replaced, when it stays, and what is refused.
// The random source is passed in, so every rule can be tested.
import {
  formatBytes,
  parseBytes,
  type ByteFormat,
  type ParseResult,
} from "../../engine/format";
import { PAD_BYTE_LIMIT } from "../../engine/limits";
import { applyPad } from "../../engine/onetimepad";
import { byteIssueCopy, plural } from "../../ui/input/byteIssue";
import { OTP_EXAMPLE } from "./examples";

export type OtpMode = "encrypt" | "decrypt";
export type PadSource = "example" | "random" | "typed" | "link";
export type RandomBytes = (length: number) => Uint8Array;

export interface ByteText {
  text: string;
  format: ByteFormat;
}

export interface OtpInput {
  mode: OtpMode;
  // The message in Encrypt and the ciphertext in Decrypt.
  message: ByteText;
  pad: ByteText;
  padSource: PadSource;
}

export type OtpCheck =
  | { ok: true; message: Uint8Array; pad: Uint8Array; output: Uint8Array }
  // What to show under each field. A field with nothing wrong has null.
  | { ok: false; message: string | null; pad: string | null };

export function exampleInput(): OtpInput {
  return {
    mode: "encrypt",
    message: { text: OTP_EXAMPLE.message, format: "text" },
    pad: { text: OTP_EXAMPLE.padHex, format: "hex" },
    padSource: "example",
  };
}

const parse = ({ text, format }: ByteText): ParseResult =>
  parseBytes(text, format);

// Bytes in a format, or in hex when they are not valid text.
export function showBytes(bytes: Uint8Array, format: ByteFormat): ByteText {
  const shown = formatBytes(bytes, format);
  if (shown.ok) return { text: shown.text, format };
  const hex = formatBytes(bytes, "hex");
  return { text: hex.ok ? hex.text : "", format: "hex" };
}

function limitIssue(length: number): string | null {
  return length > PAD_BYTE_LIMIT
    ? `This is ${length} bytes. The limit is ${PAD_BYTE_LIMIT}. Remove ${plural(length - PAD_BYTE_LIMIT, "byte")}.`
    : null;
}

export function checkInput(input: OtpInput): OtpCheck {
  const message = parse(input.message);
  const pad = parse(input.pad);
  const messageIssue = message.ok
    ? limitIssue(message.bytes.length)
    : byteIssueCopy(message);
  let padIssue = pad.ok ? limitIssue(pad.bytes.length) : byteIssueCopy(pad);
  // The lengths are compared only once both fields can be read.
  if (message.ok && pad.ok && messageIssue === null && padIssue === null) {
    const missing = message.bytes.length - pad.bytes.length;
    if (missing <= 0) {
      return {
        ok: true,
        message: message.bytes,
        pad: pad.bytes,
        output: applyPad(message.bytes, pad.bytes),
      };
    }
    const name = input.mode === "encrypt" ? "message" : "ciphertext";
    padIssue = `The pad has ${plural(pad.bytes.length, "byte")} and the ${name} has ${message.bytes.length}. The pad must be at least as long as the ${name}. Add ${plural(missing, "byte")}.`;
  }
  return { ok: false, message: messageIssue, pad: padIssue };
}

// A fresh random pad for the message in the field. A message that cannot be used keeps the pad it has.
export function newPad(input: OtpInput, random: RandomBytes): OtpInput {
  const message = parse(input.message);
  if (!message.ok || limitIssue(message.bytes.length) !== null) return input;
  // Random bytes are almost never valid text, so a text field moves to hex.
  const format = input.pad.format === "text" ? "hex" : input.pad.format;
  return {
    ...input,
    pad: showBytes(random(message.bytes.length), format),
    padSource: "random",
  };
}

// In Encrypt a changed message gets a new pad, because keeping the old one would use a pad twice. A typed pad is
// the learner's choice and stays. In Decrypt the pad belongs to the ciphertext, so it always stays.
export function editMessage(
  input: OtpInput,
  text: string,
  random: RandomBytes,
): OtpInput {
  const next = { ...input, message: { ...input.message, text } };
  return input.mode === "encrypt" && input.padSource !== "typed"
    ? newPad(next, random)
    : next;
}

export function editPad(input: OtpInput, text: string): OtpInput {
  return { ...input, pad: { ...input.pad, text }, padSource: "typed" };
}

// Shows the same bytes in another format. Bytes that are not valid text cannot be shown as Text, so that is null.
// Text that cannot be read yet is kept and read in the new format.
export function changeFormat(
  field: ByteText,
  format: ByteFormat,
): ByteText | null {
  const parsed = parse(field);
  if (!parsed.ok) return { text: field.text, format };
  const shown = formatBytes(parsed.bytes, format);
  return shown.ok ? { text: shown.text, format } : null;
}

// The output becomes the input, so switching shows the pad undoing itself.
export function switchMode(input: OtpInput, mode: OtpMode): OtpInput {
  if (mode === input.mode) return input;
  const check = checkInput(input);
  if (!check.ok) return { ...input, mode };
  return {
    ...input,
    mode,
    message: showBytes(check.output, mode === "encrypt" ? "text" : "hex"),
  };
}
