// The rules of the RC4 page's input. The random source is passed in, so every rule can be tested.
import { parseBytes } from "../../engine/format";
import {
  fromDigits,
  RC4_TEACHING_SIZE,
  rc4Xor,
  toDigits,
  type Rc4Size,
} from "../../engine/rc4";
import {
  limitIssue,
  showBytes,
  type ByteText,
  type RandomBytes,
} from "../../ui/input/byteFields";
import { byteIssueCopy } from "../../ui/input/byteIssue";
import { RC4_EXAMPLE, RC4_KEY_BYTES } from "./examples";

export type Rc4Mode = "encrypt" | "decrypt";
export type KeySource = "example" | "random" | "typed" | "link";

export interface Rc4Input {
  mode: Rc4Mode;
  // The message in Encrypt and the ciphertext in Decrypt.
  message: ByteText;
  key: ByteText;
  keySource: KeySource;
  size: Rc4Size;
}

export type Rc4Check =
  | { ok: true; message: Uint8Array; key: Uint8Array; output: Uint8Array }
  | { ok: false; message: string | null; key: string | null };

export function exampleInput(): Rc4Input {
  return {
    mode: "encrypt",
    message: { text: RC4_EXAMPLE.message, format: "text" },
    key: { text: RC4_EXAMPLE.keyHex, format: "hex" },
    keySource: "example",
    size: RC4_TEACHING_SIZE,
  };
}

// The values the cipher of a size works on. The teaching size reads hex digits, and a key can have at most one
// digit for each of its 16 values.
export function valuesFor(
  size: Rc4Size,
  key: Uint8Array,
  data: Uint8Array,
): { key: Uint8Array; data: Uint8Array } {
  return size === RC4_TEACHING_SIZE
    ? { key: toDigits(key).slice(0, size), data: toDigits(data) }
    : { key, data };
}

export function applyCipher(
  size: Rc4Size,
  key: Uint8Array,
  data: Uint8Array,
): Uint8Array {
  const values = valuesFor(size, key, data);
  const output = rc4Xor(values.key, values.data, size);
  return size === RC4_TEACHING_SIZE ? fromDigits(output) : output;
}

export function checkInput(input: Rc4Input): Rc4Check {
  const message = parseBytes(input.message.text, input.message.format);
  const key = parseBytes(input.key.text, input.key.format);
  const messageIssue = message.ok
    ? limitIssue(message.bytes.length)
    : byteIssueCopy(message);
  const keyIssue = !key.ok
    ? byteIssueCopy(key)
    : key.bytes.length === 0
      ? "Type a key of at least 1 byte."
      : limitIssue(key.bytes.length);
  if (!message.ok || !key.ok || messageIssue !== null || keyIssue !== null) {
    return { ok: false, message: messageIssue, key: keyIssue };
  }
  return {
    ok: true,
    message: message.bytes,
    key: key.bytes,
    output: applyCipher(input.size, key.bytes, message.bytes),
  };
}

export function newKey(input: Rc4Input, random: RandomBytes): Rc4Input {
  // Random bytes are almost never valid text, so a text field moves to hex.
  const format = input.key.format === "text" ? "hex" : input.key.format;
  return {
    ...input,
    key: showBytes(random(RC4_KEY_BYTES), format),
    keySource: "random",
  };
}

// The output becomes the input, so switching shows the keystream undoing itself.
export function switchMode(input: Rc4Input, mode: Rc4Mode): Rc4Input {
  if (mode === input.mode) return input;
  const check = checkInput(input);
  if (!check.ok) return { ...input, mode };
  return {
    ...input,
    mode,
    message: showBytes(check.output, mode === "encrypt" ? "text" : "hex"),
  };
}

// The two sizes give different ciphertexts. In Decrypt the ciphertext is made again for the new size, so it still
// decrypts to the same message.
export function switchSize(input: Rc4Input, size: Rc4Size): Rc4Input {
  const check = checkInput(input);
  if (size === input.size || input.mode === "encrypt" || !check.ok) {
    return { ...input, size };
  }
  return {
    ...input,
    size,
    message: showBytes(
      applyCipher(size, check.key, check.output),
      input.message.format,
    ),
  };
}
