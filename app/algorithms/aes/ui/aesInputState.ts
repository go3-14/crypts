// Pure state rules for the AES input panel. The panel calls these functions and shows what they
// return, so every rule can be tested without a browser. No React, no DOM, no storage.
//
// The text and format of each field are the state. The bytes of a field are always
// parseBytes(text, format), so a format switch shows the same bytes and never changes them.
//
// The field holds the plaintext in Encrypt and the ciphertext in Decrypt. The state keeps both in
// the same fields, and the mode decides which example value and which rule applies.

import { keySizeForLength, type AesKeySize } from "../../../engine/aes";
import {
  BLOCK_BYTES,
  fitBlock,
  formatBytes,
  parseBytes,
  type ByteFormat,
  type FormatReason,
  type ParseResult,
} from "../../../engine/format";
import {
  AES_DEFAULT_EXAMPLE,
  AES_EXAMPLES,
  APPENDIX_C_PLAINTEXT_HEX,
  type AesExample,
} from "../examples";

export type AesMode = "encrypt" | "decrypt";

export const AES_KEY_SIZES: readonly AesKeySize[] = [128, 192, 256];

export const AES_SIZE_LABEL: Readonly<Record<AesKeySize, string>> = {
  128: "AES-128",
  192: "AES-192",
  256: "AES-256",
};

// The FIPS 197 Appendix C section that gives the example key and block for each key size.
export const AES_APPENDIX_LABEL: Readonly<Record<AesKeySize, string>> = {
  128: "C.1",
  192: "C.2",
  256: "C.3",
};

const APPENDIX_C_EXAMPLE_ID: Readonly<Record<AesKeySize, string>> = {
  128: "appendix-c1",
  192: "appendix-c2",
  256: "appendix-c3",
};

function hexBytes(hex: string): Uint8Array {
  const parsed = parseBytes(hex, "hex");
  if (!parsed.ok) {
    throw new Error(`Not a hex constant: ${hex}`);
  }
  return parsed.bytes;
}

function requireExample(id: string): AesExample {
  const found = AES_EXAMPLES.find((example) => example.id === id);
  if (found === undefined) {
    throw new Error(`Missing AES example: ${id}`);
  }
  return found;
}

// The FIPS 197 Appendix C keys, one per key size. They are used when a size change loads the
// published key for the new size.
export const AES_APPENDIX_C_KEYS: Readonly<Record<AesKeySize, Uint8Array>> = {
  128: hexBytes("000102030405060708090a0b0c0d0e0f"),
  192: hexBytes("000102030405060708090a0b0c0d0e0f1011121314151617"),
  256: hexBytes(
    "000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f",
  ),
};

const APPENDIX_C_BLOCK = hexBytes(APPENDIX_C_PLAINTEXT_HEX);

// The Appendix C ciphertext for each key size. Decrypt loads it when the example block is replaced.
const APPENDIX_C_CIPHERTEXT: Readonly<Record<AesKeySize, Uint8Array>> = {
  128: hexBytes(requireExample(APPENDIX_C_EXAMPLE_ID[128]).ciphertextHex),
  192: hexBytes(requireExample(APPENDIX_C_EXAMPLE_ID[192]).ciphertextHex),
  256: hexBytes(requireExample(APPENDIX_C_EXAMPLE_ID[256]).ciphertextHex),
};

// The block of an example in the field: the plaintext in Encrypt, the ciphertext in Decrypt.
function exampleFieldHex(example: AesExample, mode: AesMode): string {
  return mode === "decrypt" ? example.ciphertextHex : example.plaintextHex;
}

function appendixFieldBytes(size: AesKeySize, mode: AesMode): Uint8Array {
  return mode === "decrypt" ? APPENDIX_C_CIPHERTEXT[size] : APPENDIX_C_BLOCK;
}

// The last key that was valid, with the key size it was valid for. Results follow this pair
// until the key is valid again, so a size and a key are never mixed.
export interface LastValidKey {
  keySize: AesKeySize;
  keyBytes: Uint8Array;
}

export interface AesFieldState {
  plaintextFormat: ByteFormat;
  plaintextText: string;
  keyFormat: ByteFormat;
  keyText: string;
  keySize: AesKeySize;
  // The example that was loaded last, or null once the learner has typed input.
  exampleId: string | null;
  lastValid: LastValidKey | null;
}

export type FieldName = "plaintext" | "key";

// Why a field cannot be used. The format reasons come from the codec. "key-length" means the key
// has a different number of bytes from the key size needs. "block-length" means a Decrypt block is
// not exactly 16 bytes, and it is refused, never filled.
export type FieldReason = FormatReason | "key-length" | "block-length";

export interface FieldIssue {
  reason: FieldReason;
  field: FieldName;
  // The format the field is in, which the copy names when the bytes cannot be shown.
  format: ByteFormat;
  // Bytes, digits or characters, depending on the reason.
  count?: number;
  // 0-based position in the raw text, in UTF-16 code units.
  position?: number;
  char?: string;
  // Key bytes that the key size needs.
  required?: number;
}

export type PlaintextCheck =
  | { ok: true; bytes: Uint8Array; block: Uint8Array; filler: number }
  | { ok: false; issue: FieldIssue };

export type KeyCheck =
  { ok: true; bytes: Uint8Array } | { ok: false; issue: FieldIssue };

type ParseFailure = Extract<ParseResult, { ok: false }>;

function issueFromParse(
  field: FieldName,
  format: ByteFormat,
  failure: ParseFailure,
): FieldIssue {
  const issue: FieldIssue = { reason: failure.reason, field, format };
  if (failure.count !== undefined) issue.count = failure.count;
  if (failure.position !== undefined) issue.position = failure.position;
  if (failure.char !== undefined) issue.char = failure.char;
  return issue;
}

function withLastValid(
  state: AesFieldState,
  keySize: AesKeySize,
  keyBytes: Uint8Array,
): AesFieldState {
  return { ...state, lastValid: { keySize, keyBytes } };
}

function bytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  return a.every((value, index) => value === b[index]);
}

// Checks the plaintext field in Encrypt. Empty input is valid and becomes 16 filler bytes. Input
// longer than 16 bytes is rejected, never truncated. In Decrypt the field must be exactly one block:
// anything else is refused, and no filler is added to a ciphertext.
export function checkPlaintext(
  text: string,
  format: ByteFormat,
  mode: AesMode = "encrypt",
): PlaintextCheck {
  const parsed = parseBytes(text, format);
  if (!parsed.ok) {
    return { ok: false, issue: issueFromParse("plaintext", format, parsed) };
  }
  if (mode === "decrypt") {
    if (parsed.bytes.length !== BLOCK_BYTES) {
      return {
        ok: false,
        issue: {
          reason: "block-length",
          field: "plaintext",
          format,
          count: parsed.bytes.length,
        },
      };
    }
    return {
      ok: true,
      bytes: parsed.bytes,
      block: new Uint8Array(parsed.bytes),
      filler: 0,
    };
  }
  const fit = fitBlock(parsed.bytes);
  if (!fit.ok) {
    return {
      ok: false,
      issue: {
        reason: "too-long",
        field: "plaintext",
        format,
        count: fit.count,
      },
    };
  }
  return {
    ok: true,
    bytes: parsed.bytes,
    block: fit.block,
    filler: fit.filler,
  };
}

// Checks the key field against the key size. A key is never padded, so its length must be exactly
// the length the size needs. keySizeForLength decides the size of the typed key.
export function checkKey(
  text: string,
  format: ByteFormat,
  keySize: AesKeySize,
): KeyCheck {
  const parsed = parseBytes(text, format);
  if (!parsed.ok) {
    return { ok: false, issue: issueFromParse("key", format, parsed) };
  }
  if (keySizeForLength(parsed.bytes.length) !== keySize) {
    return {
      ok: false,
      issue: {
        reason: "key-length",
        field: "key",
        format,
        count: parsed.bytes.length,
        required: keySize / 8,
      },
    };
  }
  return { ok: true, bytes: parsed.bytes };
}

// Shows bytes in a format. Text that is not valid UTF-8 cannot show them, so the bytes are shown
// in hex instead. The bytes are the same either way.
export function displayBytes(
  bytes: Uint8Array,
  format: ByteFormat,
): { text: string; format: ByteFormat } {
  const shown = formatBytes(bytes, format);
  if (shown.ok) {
    return { text: shown.text, format };
  }
  // Hex never fails, so the empty string below is unreachable.
  const hex = formatBytes(bytes, "hex");
  return { text: hex.ok ? hex.text : "", format: "hex" };
}

export function exampleById(id: string | null): AesExample | undefined {
  if (id === null) return undefined;
  return AES_EXAMPLES.find((example) => example.id === id);
}

// The state that loads an example. The formats the learner chose are kept, and the bytes are
// shown in them. In Decrypt the field holds the example's published ciphertext.
export function stateForExample(
  example: AesExample,
  formats: { plaintextFormat: ByteFormat; keyFormat: ByteFormat },
  mode: AesMode = "encrypt",
): AesFieldState {
  const field = displayBytes(
    hexBytes(exampleFieldHex(example, mode)),
    formats.plaintextFormat,
  );
  const key = displayBytes(hexBytes(example.keyHex), formats.keyFormat);
  return {
    plaintextFormat: field.format,
    plaintextText: field.text,
    keyFormat: key.format,
    keyText: key.text,
    keySize: example.keySize,
    exampleId: example.id,
    lastValid: {
      keySize: example.keySize,
      keyBytes: hexBytes(example.keyHex),
    },
  };
}

// True when the current input is not the example's bytes and key size. Format choices are not
// compared, because they do not change the bytes.
export function differsFromExample(
  state: AesFieldState,
  example: AesExample,
  mode: AesMode = "encrypt",
): boolean {
  const field = parseBytes(state.plaintextText, state.plaintextFormat);
  const key = parseBytes(state.keyText, state.keyFormat);
  return !(
    field.ok &&
    key.ok &&
    state.keySize === example.keySize &&
    bytesEqual(field.bytes, hexBytes(exampleFieldHex(example, mode))) &&
    bytesEqual(key.bytes, hexBytes(example.keyHex))
  );
}

export interface FieldChange {
  state: AesFieldState;
  // A plaintext result carries the block and filler, and a key result carries the key bytes.
  result: PlaintextCheck | KeyCheck;
}

// Applies a text change to one field and checks it. A valid key becomes the last valid key. An
// invalid key leaves the last valid key as it was.
export function resolveFieldState(
  state: AesFieldState,
  field: FieldName,
  nextText: string,
  nextFormat: ByteFormat,
  mode: AesMode = "encrypt",
): FieldChange {
  if (field === "plaintext") {
    return {
      state: {
        ...state,
        plaintextText: nextText,
        plaintextFormat: nextFormat,
      },
      result: checkPlaintext(nextText, nextFormat, mode),
    };
  }
  const result = checkKey(nextText, nextFormat, state.keySize);
  const next: AesFieldState = {
    ...state,
    keyText: nextText,
    keyFormat: nextFormat,
  };
  return {
    state: result.ok ? withLastValid(next, state.keySize, result.bytes) : next,
    result,
  };
}

export interface FormatChange {
  state: AesFieldState;
  // Set when the bytes cannot be shown in the new format. The field then keeps its old format and
  // text, so no byte is lost, and the panel shows the copy for this issue.
  refusal: FieldIssue | null;
}

// Switches the format of one field. The bytes are converted for display and never change. When the
// current text has no valid bytes yet, the text is kept as typed and read in the new format.
export function changeFormat(
  state: AesFieldState,
  field: FieldName,
  nextFormat: ByteFormat,
): FormatChange {
  const text = field === "plaintext" ? state.plaintextText : state.keyText;
  const format =
    field === "plaintext" ? state.plaintextFormat : state.keyFormat;
  if (nextFormat === format) {
    return { state, refusal: null };
  }
  const parsed = parseBytes(text, format);
  if (!parsed.ok) {
    return {
      state: resolveFieldState(state, field, text, nextFormat).state,
      refusal: null,
    };
  }
  const shown = formatBytes(parsed.bytes, nextFormat);
  if (!shown.ok) {
    return {
      state,
      refusal: { reason: "not-utf8", field, format },
    };
  }
  return {
    state: resolveFieldState(state, field, shown.text, nextFormat).state,
    refusal: null,
  };
}

export interface KeyForSizeChange {
  keyText: string;
  keyFormat: ByteFormat;
  exampleId: string | null;
  // True when the key was the example key for the old size and was replaced.
  replaced: boolean;
}

// The key for a key size change. The key is replaced only when it is still the example key of the
// old size: the key bytes equal the loaded example's key, and that example uses the old size. A
// typed key is returned unchanged.
export function keyForSizeChange(
  current: {
    keyText: string;
    keyFormat: ByteFormat;
    exampleId: string | null;
    oldSize: AesKeySize;
  },
  newSize: AesKeySize,
): KeyForSizeChange {
  const example = exampleById(current.exampleId);
  const typed = parseBytes(current.keyText, current.keyFormat);
  const stillExample =
    example !== undefined &&
    example.keySize === current.oldSize &&
    typed.ok &&
    bytesEqual(typed.bytes, hexBytes(example.keyHex));
  if (!stillExample) {
    return {
      keyText: current.keyText,
      keyFormat: current.keyFormat,
      exampleId: current.exampleId,
      replaced: false,
    };
  }
  // The Appendix C keys are the bytes 00 to 1f, which are valid UTF-8, so Text always shows them.
  const shown = displayBytes(AES_APPENDIX_C_KEYS[newSize], current.keyFormat);
  return {
    keyText: shown.text,
    keyFormat: shown.format,
    exampleId: APPENDIX_C_EXAMPLE_ID[newSize],
    replaced: true,
  };
}

export interface KeySizeChange {
  state: AesFieldState;
  // The polite announcement of the switch. An example load names the Appendix. A typed key names
  // the key size and the length the key needs, and the second sentence is left out when the typed
  // key already fits.
  announcement: string;
}

// The announcement for a typed key after a size change.
function typedKeyAnnouncement(
  keyText: string,
  keyFormat: ByteFormat,
  newSize: AesKeySize,
): string {
  const first = `Key size is now ${AES_SIZE_LABEL[newSize]}.`;
  const needed = newSize / 8;
  const parsed = parseBytes(keyText, keyFormat);
  if (!parsed.ok) {
    return `${first} The key needs ${needed} bytes, and yours cannot be read yet.`;
  }
  if (parsed.bytes.length === needed) {
    return first;
  }
  return `${first} The key needs ${needed} bytes, and yours has ${parsed.bytes.length}.`;
}

// Applies a key size change. An example key is replaced by the Appendix C key of the new size, and
// an example block is replaced by the Appendix C block (the ciphertext in Decrypt). A typed key
// stays, and it is valid only when its length matches the new size.
export function changeKeySize(
  state: AesFieldState,
  newSize: AesKeySize,
  mode: AesMode = "encrypt",
): KeySizeChange {
  const keyChange = keyForSizeChange(
    {
      keyText: state.keyText,
      keyFormat: state.keyFormat,
      exampleId: state.exampleId,
      oldSize: state.keySize,
    },
    newSize,
  );
  const base: AesFieldState = {
    ...state,
    keySize: newSize,
    keyText: keyChange.keyText,
    keyFormat: keyChange.keyFormat,
    exampleId: keyChange.exampleId,
  };

  if (!keyChange.replaced) {
    const check = checkKey(state.keyText, state.keyFormat, newSize);
    return {
      state: check.ok ? withLastValid(base, newSize, check.bytes) : base,
      announcement: typedKeyAnnouncement(
        state.keyText,
        state.keyFormat,
        newSize,
      ),
    };
  }

  // The block follows only when it is still the block of the example that was loaded.
  const example = exampleById(state.exampleId);
  const field = parseBytes(state.plaintextText, state.plaintextFormat);
  const blockReplaced =
    example !== undefined &&
    field.ok &&
    bytesEqual(field.bytes, hexBytes(exampleFieldHex(example, mode)));
  let next = base;
  if (blockReplaced) {
    const shown = displayBytes(
      appendixFieldBytes(newSize, mode),
      state.plaintextFormat,
    );
    next = {
      ...next,
      plaintextText: shown.text,
      plaintextFormat: shown.format,
    };
  }
  next = withLastValid(next, newSize, AES_APPENDIX_C_KEYS[newSize]);

  const appendix = AES_APPENDIX_LABEL[newSize];
  const blockSentence = blockReplaced
    ? `The block is the Appendix ${appendix} block.`
    : "Your block is unchanged.";
  return {
    state: next,
    announcement: `Loaded the FIPS 197 Appendix ${appendix} key for ${AES_SIZE_LABEL[newSize]}. ${blockSentence}`,
  };
}

// The state after the Reset to example action: Appendix B with AES-128.
export function resetState(
  state: AesFieldState,
  mode: AesMode = "encrypt",
): AesFieldState {
  return stateForExample(
    AES_DEFAULT_EXAMPLE,
    {
      plaintextFormat: state.plaintextFormat,
      keyFormat: state.keyFormat,
    },
    mode,
  );
}
