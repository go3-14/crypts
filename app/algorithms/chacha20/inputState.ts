// The rules of the ChaCha20 page's input. The random source is passed in, so every rule can be tested.
import {
  CHACHA_BLOCK_BYTES,
  CHACHA_COUNTER_MAX,
  CHACHA_KEY_BYTES,
  CHACHA_NONCE_BYTES,
  chacha20Xor,
} from "../../engine/chacha20";
import { parseBytes } from "../../engine/format";
import {
  limitIssue,
  showBytes,
  type ByteText,
  type RandomBytes,
} from "../../ui/input/byteFields";
import { byteIssueCopy, plural } from "../../ui/input/byteIssue";
import { CHACHA_EXAMPLE } from "./examples";

export type ChachaMode = "encrypt" | "decrypt";
export type KeySource = "example" | "random" | "typed" | "link";

export interface ChachaInput {
  mode: ChachaMode;
  // The message in Encrypt and the ciphertext in Decrypt.
  message: ByteText;
  key: ByteText;
  nonce: ByteText;
  // The counter of the first block, as typed.
  counter: string;
  keySource: KeySource;
}

export interface ChachaValues {
  message: Uint8Array;
  key: Uint8Array;
  nonce: Uint8Array;
  counter: number;
  output: Uint8Array;
}

export interface ChachaIssues {
  message: string | null;
  key: string | null;
  nonce: string | null;
  counter: string | null;
}

export type ChachaCheck =
  ({ ok: true } & ChachaValues) | ({ ok: false } & ChachaIssues);

export function exampleInput(): ChachaInput {
  return {
    mode: "encrypt",
    message: { text: CHACHA_EXAMPLE.message, format: "text" },
    key: { text: CHACHA_EXAMPLE.keyHex, format: "hex" },
    nonce: { text: CHACHA_EXAMPLE.nonceHex, format: "hex" },
    counter: String(CHACHA_EXAMPLE.counter),
    keySource: "example",
  };
}

// An empty message still shows its first block.
export function blockCount(bytes: number): number {
  return Math.max(1, Math.ceil(bytes / CHACHA_BLOCK_BYTES));
}

function exactLength(name: string, found: number, needed: number) {
  if (found === needed) return null;
  const change = found < needed ? "Add" : "Remove";
  return `The ${name} has ${plural(found, "byte")}. It must have exactly ${needed}. ${change} ${plural(Math.abs(needed - found), "byte")}.`;
}

function counterIssue(text: string, blocks: number): string | null {
  const value = Number(text);
  if (!/^\d{1,10}$/.test(text.trim()) || value > CHACHA_COUNTER_MAX) {
    return `The counter must be a whole number from 0 to ${CHACHA_COUNTER_MAX}.`;
  }
  return value + blocks - 1 > CHACHA_COUNTER_MAX
    ? `This message needs ${plural(blocks, "block")}, so the counter would pass its limit of ${CHACHA_COUNTER_MAX} and repeat a keystream. Use a smaller counter.`
    : null;
}

export function checkInput(input: ChachaInput): ChachaCheck {
  const message = parseBytes(input.message.text, input.message.format);
  const key = parseBytes(input.key.text, input.key.format);
  const nonce = parseBytes(input.nonce.text, input.nonce.format);
  const issues: ChachaIssues = {
    message: message.ok
      ? limitIssue(message.bytes.length)
      : byteIssueCopy(message),
    key: key.ok
      ? exactLength("key", key.bytes.length, CHACHA_KEY_BYTES)
      : byteIssueCopy(key),
    nonce: nonce.ok
      ? exactLength("nonce", nonce.bytes.length, CHACHA_NONCE_BYTES)
      : byteIssueCopy(nonce),
    counter: counterIssue(
      input.counter,
      message.ok ? blockCount(message.bytes.length) : 1,
    ),
  };
  if (
    !message.ok ||
    !key.ok ||
    !nonce.ok ||
    Object.values(issues).some((issue) => issue !== null)
  ) {
    return { ok: false, ...issues };
  }
  const counter = Number(input.counter);
  return {
    ok: true,
    message: message.bytes,
    key: key.bytes,
    nonce: nonce.bytes,
    counter,
    output: chacha20Xor(key.bytes, counter, nonce.bytes, message.bytes),
  };
}

// Random bytes are almost never valid text, so a text field moves to hex.
const randomField = (field: ByteText, bytes: Uint8Array): ByteText =>
  showBytes(bytes, field.format === "text" ? "hex" : field.format);

export function newKey(input: ChachaInput, random: RandomBytes): ChachaInput {
  return {
    ...input,
    key: randomField(input.key, random(CHACHA_KEY_BYTES)),
    keySource: "random",
  };
}

export function newNonce(input: ChachaInput, random: RandomBytes): ChachaInput {
  return {
    ...input,
    nonce: randomField(input.nonce, random(CHACHA_NONCE_BYTES)),
  };
}

// The output becomes the input, so switching shows the keystream undoing itself.
export function switchMode(input: ChachaInput, mode: ChachaMode): ChachaInput {
  if (mode === input.mode) return input;
  const check = checkInput(input);
  if (!check.ok) return { ...input, mode };
  return {
    ...input,
    mode,
    message: showBytes(check.output, mode === "encrypt" ? "text" : "hex"),
  };
}
