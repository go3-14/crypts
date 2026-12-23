import { useEffect, useState } from "react";
import { Select } from "@base-ui/react/select";
import { NR_BY_KEY_SIZE, type AesKeySize } from "../../../engine/aes";
import { parseBytes, type ByteFormat } from "../../../engine/format";
import { Icon } from "../../../ui/Icon";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import "../../../ui/input/input.css";
import "./aesInput.css";
import {
  AES_DEFAULT_EXAMPLE,
  AES_EXAMPLES,
  type AesExample,
} from "../examples";
import {
  AES_KEY_SIZES,
  AES_SIZE_LABEL,
  changeFormat,
  changeKeySize,
  checkKey,
  checkPlaintext,
  differsFromExample,
  displayBytes,
  exampleById,
  resolveFieldState,
  stateForExample,
  type AesFieldState,
  type AesMode,
  type FieldIssue,
  type FieldName,
  type KeyCheck,
  type PlaintextCheck,
} from "./aesInputState";

// The line under the plaintext field for the example that is loaded. The page computes it, and it
// is never shown for typed input.
export interface AesSourceLine {
  text: string;
  matches: boolean;
}

export interface AesInputPanelProps {
  state: AesFieldState;
  // "encrypt" (default) labels the field Plaintext. "decrypt" labels it Ciphertext.
  mode?: AesMode;
  onChange: (next: AesFieldState) => void;
  onExampleChange: (example: AesExample) => void;
  sourceLine: AesSourceLine | null;
}

// Wording of the confirmation shown before an example replaces the learner's input. It names no
// algorithm, and it matches the Replace input copy of the shared input panel.
const REPLACE_COPY = {
  title: "Replace input",
  body: "Replace your text and key with the example? Your current input will be lost.",
  confirmLabel: "Replace input",
  cancelLabel: "Keep my input",
};

const MODES_NOTE = "Modes of operation are planned (see ECB mode).";
const PLAIN_SUFFIX = "Showing results for the last valid input.";

const SIZE_OPTIONS = AES_KEY_SIZES.map((size) => ({
  value: String(size),
  label: `${AES_SIZE_LABEL[size]}, ${NR_BY_KEY_SIZE[size]} rounds`,
}));

const FORMAT_OPTIONS: readonly { value: ByteFormat; label: string }[] = [
  { value: "text", label: "Text (UTF-8)" },
  { value: "hex", label: "Hex" },
  { value: "binary", label: "Binary" },
  { value: "base64", label: "Base64" },
];

const FORMAT_NAME: Readonly<Record<ByteFormat, string>> = {
  text: "Text",
  hex: "Hex",
  binary: "Binary",
  base64: "Base64",
};

const EXAMPLE_OPTIONS = AES_EXAMPLES.map((example) => ({
  value: example.id,
  label: example.label,
}));

// Shown in the Example select while the input is not one of the examples. Without it the select has
// no item to show, and it would go blank.
const CUSTOM_OPTION = { value: "custom", label: "Custom input" };

type PendingReplace = { example: AesExample };

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function addOrRemove(digits: number): string {
  const remainder = digits % 8;
  return `Add ${plural(8 - remainder, "digit")} or remove ${plural(remainder, "digit")}.`;
}

function keySuffix(state: AesFieldState): string {
  const last = state.lastValid;
  if (last === null) return "";
  const shown = displayBytes(last.keyBytes, state.keyFormat);
  return `Showing results for the last valid key and key size: ${AES_SIZE_LABEL[last.keySize]}, ${shown.text}.`;
}

// The error copy of the Copywriting Contract, written for one issue.
export function issueCopy(issue: FieldIssue, state: AesFieldState): string {
  const suffix = issue.field === "plaintext" ? PLAIN_SUFFIX : keySuffix(state);
  const count = issue.count ?? 0;
  const position = issue.position ?? 0;
  const char = issue.char ?? "";

  if (issue.reason === "not-utf8") {
    return `The character at position ${position} is incomplete and cannot be stored as text. Delete it and type it again.`;
  }

  if (issue.reason === "block-length") {
    return `Ciphertext must be exactly 16 bytes. This has ${plural(count, "byte")}. The page never adds filler to ciphertext, so it does not decrypt this. ${suffix}`;
  }

  if (issue.reason === "key-length") {
    const size = AES_SIZE_LABEL[state.keySize];
    const required = issue.required ?? state.keySize / 8;
    if (count === 0) {
      return `Enter a key. An ${size} key is ${plural(required, "byte")}. ${suffix}`;
    }
    const difference = Math.abs(required - count);
    const fix =
      count < required
        ? `Add ${plural(difference, "byte")}.`
        : `Remove ${plural(difference, "byte")}.`;
    return `The ${size} key needs ${plural(required, "byte")}. This key has ${plural(count, "byte")}. Keys are not padded. ${fix} ${suffix}`;
  }

  if (
    issue.field === "key" &&
    (issue.reason === "invalid-hex-char" ||
      issue.reason === "invalid-binary-char" ||
      issue.reason === "invalid-base64-char")
  ) {
    return `Key contains "${char}" at position ${position}. Use the format you chose for the key field. ${suffix}`;
  }

  switch (issue.reason) {
    case "too-long":
      if (issue.format === "text") {
        return `This text is ${count} bytes in UTF-8. One block holds 16 bytes, so the page does not encrypt it. Shorten it to 16 bytes or less. Longer input needs a mode of operation, and modes are planned (see ECB mode). ${suffix}`;
      }
      return `This is ${count} bytes. One block holds 16. Remove ${plural(count - 16, "byte")}. ${MODES_NOTE} ${suffix}`;
    case "odd-hex-digits":
      return `Hex needs two digits for each byte. This has ${plural(count, "digit")}. Add or remove one digit. ${suffix}`;
    case "invalid-hex-char":
      return `Hex uses 0 to 9 and a to f, in either case. Remove "${char}" at position ${position}. ${suffix}`;
    case "invalid-binary-char":
      return `Binary uses 0 and 1 only. Remove "${char}" at position ${position}. ${suffix}`;
    case "binary-length":
      return `Binary needs 8 digits for each byte. This has ${plural(count, "digit")}. ${addOrRemove(count)} ${suffix}`;
    case "invalid-base64-char":
      return `Base64 uses A to Z, a to z, 0 to 9, + and /, with = only at the end. Remove "${char}" at position ${position}. ${suffix}`;
    case "base64-undecodable":
      return `This Base64 does not decode to whole bytes. Check that nothing was cut from the end. ${suffix}`;
  }
}

// The copy for a format switch that the bytes cannot follow.
function refusalCopy(issue: FieldIssue): string {
  return `These bytes are not valid UTF-8, so Text cannot show them. The field stays in ${FORMAT_NAME[issue.format]}. The bytes were not changed.`;
}

function plaintextCountLine(check: PlaintextCheck): string | null {
  if (check.ok) {
    const bytes = check.bytes.length;
    if (bytes === 0) return "Empty input. All 16 bytes are filler.";
    if (check.filler === 0) return `${bytes} of 16 bytes typed. No filler.`;
    return `${bytes} of 16 bytes typed. ${plural(check.filler, "filler byte")} (shown as 00).`;
  }
  if (
    check.issue.reason === "too-long" ||
    check.issue.reason === "block-length"
  ) {
    return `${plural(check.issue.count ?? 0, "byte")} typed. One block holds 16 bytes.`;
  }
  return null;
}

function keyCountLine(state: AesFieldState): string | null {
  const parsed = parseBytes(state.keyText, state.keyFormat);
  if (!parsed.ok) return null;
  return `${plural(parsed.bytes.length, "byte")}. ${AES_SIZE_LABEL[state.keySize]} needs ${state.keySize / 8}.`;
}

function parseFormat(value: string): ByteFormat | null {
  const found = FORMAT_OPTIONS.find((option) => option.value === value);
  return found ? found.value : null;
}

function parseSize(value: string): AesKeySize | null {
  const found = AES_KEY_SIZES.find((size) => String(size) === value);
  return found ?? null;
}

// The polite region waits 300ms after the last change, so a screen reader does not announce each
// keystroke. The visible message is always immediate.
function useSettled(value: string, delay: number): string {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function Marker({ shape }: { shape: "circle" | "triangle" | "diamond" }) {
  return (
    <svg
      className="input-marker"
      viewBox="0 0 12 12"
      width="12"
      height="12"
      aria-hidden="true"
      focusable="false"
    >
      {shape === "circle" ? (
        <circle cx="6" cy="6" r="5" fill="currentColor" />
      ) : shape === "triangle" ? (
        <polygon points="6,1 11,11 1,11" fill="currentColor" />
      ) : (
        <polygon points="6,0.5 11.5,6 6,11.5 0.5,6" fill="currentColor" />
      )}
    </svg>
  );
}

interface PickerOption {
  value: string;
  label: string;
}

// A Base UI select with an accessible name of its own, and a visible label that is only text.
function PickerSelect({
  name,
  visibleLabel,
  value,
  options,
  onValueChange,
  compact = false,
}: {
  name: string;
  visibleLabel: string;
  value: string | null;
  options: readonly PickerOption[];
  onValueChange: (value: string) => void;
  compact?: boolean;
}) {
  return (
    <div className={compact ? "aes-picker aes-picker--compact" : "aes-picker"}>
      <span className="field-label">{visibleLabel}</span>
      <Select.Root
        items={options.map((option) => ({
          value: option.value,
          label: option.label,
        }))}
        value={value}
        onValueChange={(next) => {
          if (typeof next === "string") {
            onValueChange(next);
          }
        }}
      >
        <Select.Trigger className="select-trigger" aria-label={name}>
          <span className="select-trigger__value">
            <Select.Value />
          </span>
          <svg
            className="select-trigger__chevron"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            aria-hidden="true"
            focusable="false"
          >
            <path
              d="M7 10l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner className="select-positioner" sideOffset={4}>
            <Select.Popup className="select-popup">
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="select-item"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
    </div>
  );
}

export function AesInputPanel({
  state,
  mode = "encrypt",
  onChange,
  onExampleChange,
  sourceLine,
}: AesInputPanelProps) {
  const [pending, setPending] = useState<PendingReplace | null>(null);
  const [refusal, setRefusal] = useState<FieldIssue | null>(null);
  const [sizeNotice, setSizeNotice] = useState("");

  const isDecrypt = mode === "decrypt";
  const fieldName = isDecrypt ? "Ciphertext" : "Plaintext";
  const fieldRole = isDecrypt ? "role-cipher-text" : "role-plain-text";

  const plain: PlaintextCheck = checkPlaintext(
    state.plaintextText,
    state.plaintextFormat,
    mode,
  );
  const key: KeyCheck = checkKey(state.keyText, state.keyFormat, state.keySize);

  const plainMessage =
    refusal?.field === "plaintext"
      ? refusalCopy(refusal)
      : plain.ok
        ? null
        : issueCopy(plain.issue, state);
  const keyMessage =
    refusal?.field === "key"
      ? refusalCopy(refusal)
      : key.ok
        ? null
        : issueCopy(key.issue, state);
  const errorText = [plainMessage, keyMessage]
    .filter((message): message is string => message !== null)
    .join(" ");
  const settledErrors = useSettled(errorText, 300);

  const showBanner = !key.ok && state.lastValid !== null;
  const bannerText =
    state.lastValid === null
      ? ""
      : `Showing results for ${AES_SIZE_LABEL[state.lastValid.keySize]} with the last valid key: ${displayBytes(state.lastValid.keyBytes, state.keyFormat).text}.`;

  const setPlaintextText = (text: string) => {
    setRefusal(null);
    onChange(
      resolveFieldState(state, "plaintext", text, state.plaintextFormat, mode)
        .state,
    );
  };

  const setKeyText = (text: string) => {
    setRefusal(null);
    onChange(resolveFieldState(state, "key", text, state.keyFormat).state);
  };

  const pickFormat = (field: FieldName, format: ByteFormat) => {
    const change = changeFormat(state, field, format);
    setRefusal(change.refusal);
    if (change.refusal === null) {
      onChange(change.state);
    }
  };

  const pickKeySize = (size: AesKeySize) => {
    const change = changeKeySize(state, size, mode);
    setRefusal(null);
    setSizeNotice(change.announcement);
    onChange(change.state);
  };

  const loadExample = (example: AesExample) => {
    setRefusal(null);
    setSizeNotice("");
    onChange(
      stateForExample(
        example,
        {
          plaintextFormat: state.plaintextFormat,
          keyFormat: state.keyFormat,
        },
        mode,
      ),
    );
    onExampleChange(example);
  };

  // Choosing an example, or Reset to example, asks first when the input differs.
  const requestExample = (example: AesExample) => {
    if (differsFromExample(state, example, mode)) {
      setPending({ example });
    } else {
      loadExample(example);
    }
  };

  // The example the input is compared with. Once the input differs from it, the select shows Custom
  // input, and the source line is hidden, because the published result no longer applies.
  const example = exampleById(state.exampleId);
  const differs =
    example === undefined || differsFromExample(state, example, mode);
  const exampleOptions = differs
    ? [CUSTOM_OPTION, ...EXAMPLE_OPTIONS]
    : EXAMPLE_OPTIONS;
  const exampleValue = differs ? CUSTOM_OPTION.value : state.exampleId;
  const showSource = sourceLine !== null && plain.ok && key.ok && !differs;

  const plainCount = plaintextCountLine(plain);
  const keyCount = keyCountLine(state);

  return (
    <section className="input-panel aes-input" aria-label="AES input">
      {showBanner ? (
        <output className="aes-input__banner" data-testid="key-banner">
          {bannerText}
        </output>
      ) : null}

      <div className="input-panel__row">
        <div className="input-panel__example aes-input__controls">
          <PickerSelect
            name="Key size"
            visibleLabel="Key size"
            value={String(state.keySize)}
            options={SIZE_OPTIONS}
            onValueChange={(value) => {
              const size = parseSize(value);
              if (size !== null) pickKeySize(size);
            }}
          />
          <PickerSelect
            name="Example"
            visibleLabel="Example"
            value={exampleValue}
            options={exampleOptions}
            onValueChange={(id) => {
              const chosen = AES_EXAMPLES.find((item) => item.id === id);
              if (chosen) requestExample(chosen);
            }}
          />
          <button
            type="button"
            className="control-button"
            onClick={() => requestExample(AES_DEFAULT_EXAMPLE)}
          >
            Reset to example
          </button>
        </div>
      </div>

      <div className="input-panel__fields">
        <div className="input-field input-field--text">
          <div className="field-head">
            <label
              htmlFor="aes-plaintext"
              className={`field-label ${fieldRole}`}
            >
              <Marker shape={isDecrypt ? "triangle" : "circle"} />
              {fieldName}
            </label>
            <PickerSelect
              name={`${fieldName} format`}
              visibleLabel="Format"
              compact
              value={state.plaintextFormat}
              options={FORMAT_OPTIONS}
              onValueChange={(value) => {
                const format = parseFormat(value);
                if (format !== null) pickFormat("plaintext", format);
              }}
            />
          </div>
          <textarea
            id="aes-plaintext"
            className={`mono text-field${plain.ok ? "" : " text-field--invalid"}`}
            rows={2}
            spellCheck={false}
            aria-invalid={!plain.ok}
            aria-describedby={
              plainMessage ? "aes-plaintext-message" : undefined
            }
            value={state.plaintextText}
            onChange={(event) => setPlaintextText(event.target.value)}
          />
          {plainCount !== null ? (
            <p className="label-muted" data-testid="plaintext-count">
              {plainCount}
            </p>
          ) : null}
          {showSource && sourceLine !== null ? (
            <p className="label-muted input-source" data-testid="aes-source">
              {sourceLine.text}
              {sourceLine.matches ? " Matches the published result." : ""}
            </p>
          ) : null}
          {plainMessage ? (
            <p
              id="aes-plaintext-message"
              className="field-message field-message--danger"
              data-testid="plaintext-message"
            >
              <Icon name="error" size={16} />
              <span>{plainMessage}</span>
            </p>
          ) : null}
        </div>

        <div className="input-field input-field--key">
          <div className="field-head">
            <label htmlFor="aes-key" className="field-label role-key-text">
              <Marker shape="diamond" />
              Key
            </label>
            <PickerSelect
              name="Key format"
              visibleLabel="Format"
              compact
              value={state.keyFormat}
              options={FORMAT_OPTIONS}
              onValueChange={(value) => {
                const format = parseFormat(value);
                if (format !== null) pickFormat("key", format);
              }}
            />
          </div>
          <input
            id="aes-key"
            type="text"
            className={`mono key-field${key.ok ? "" : " key-field--invalid"}`}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={!key.ok}
            aria-describedby={keyMessage ? "aes-key-message" : undefined}
            value={state.keyText}
            onChange={(event) => setKeyText(event.target.value)}
          />
          {keyCount !== null ? (
            <p className="label-muted" data-testid="key-count">
              {keyCount}
            </p>
          ) : null}
          {keyMessage ? (
            <p
              id="aes-key-message"
              className="field-message field-message--danger"
              data-testid="key-message"
            >
              <Icon name="error" size={16} />
              <span>{keyMessage}</span>
            </p>
          ) : null}
        </div>
      </div>

      <p
        className="visually-hidden"
        aria-live="polite"
        data-testid="error-announcement"
      >
        {settledErrors}
      </p>
      <p
        className="visually-hidden"
        aria-live="polite"
        data-testid="size-announcement"
      >
        {sizeNotice}
      </p>

      <ReplaceDialog
        open={pending !== null}
        title={REPLACE_COPY.title}
        body={REPLACE_COPY.body}
        confirmLabel={REPLACE_COPY.confirmLabel}
        cancelLabel={REPLACE_COPY.cancelLabel}
        onConfirm={() => {
          if (pending) loadExample(pending.example);
          setPending(null);
        }}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
