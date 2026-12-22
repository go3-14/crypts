import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type {
  Example,
  ExampleSource,
} from "../../algorithms/vigenere/examples";
import {
  keyErrorMessage,
  textLimitMessage,
} from "../../algorithms/vigenere/inputRules";
import { ANALYSIS_CHAR_LIMIT, PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { lettersOf, type KeyCheck } from "../../engine/vigenere";
import { Icon } from "../Icon";
import "./input.css";

export type Mode = "encrypt" | "decrypt";

export type InputPanelProps = {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  text: string;
  onTextChange: (text: string) => void;
  keyRaw: string;
  onKeyChange: (keyRaw: string) => void;
  keyCheck: KeyCheck;
  lastValidKey: string;
  examples: readonly Example[];
  selectedExampleId: string;
  // The source of the selected example when it quotes a public text, shown under the text field.
  exampleSource: ExampleSource | null;
  onSelectExample: (id: string) => void;
  differsFromExample: boolean;
  onConfirmReset: () => void;
  resetOpen: boolean;
  setResetOpen: (open: boolean) => void;
  acceptedUnverified: boolean;
};

// Filled markers, so each role is also told apart by shape and not by colour alone.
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

export function InputPanel({
  mode,
  onModeChange,
  text,
  onTextChange,
  keyRaw,
  onKeyChange,
  keyCheck,
  lastValidKey,
  examples,
  selectedExampleId,
  exampleSource,
  onSelectExample,
  differsFromExample,
  onConfirmReset,
  resetOpen,
  setResetOpen,
  acceptedUnverified,
}: InputPanelProps) {
  const keyMessage = keyCheck.ok
    ? null
    : keyErrorMessage(keyCheck.error, lastValidKey);

  // The visible message is immediate. The polite live region is updated only
  // after 300ms without a change, so a screen reader does not announce each keystroke.
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnounced(keyMessage ?? ""), 300);
    return () => window.clearTimeout(timer);
  }, [keyMessage]);

  const characters = Array.from(text);
  const characterCount = characters.length;
  const analysedLetters = lettersOf(
    characters.slice(0, ANALYSIS_CHAR_LIMIT).join(""),
  ).length;
  const limitMessage = textLimitMessage(characterCount);
  const keyLetterCount = keyCheck.ok
    ? keyCheck.key.length
    : lastValidKey.length;

  const textIsEncrypt = mode === "encrypt";
  const keyDescribedBy = ["key-helper", keyMessage ? "key-message" : null]
    .filter((id): id is string => id !== null)
    .join(" ");

  return (
    <section className="input-panel" aria-label="Input">
      <div className="input-panel__row">
        <ToggleGroup
          aria-label="Mode"
          className="control-group"
          value={[mode]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "encrypt" || next === "decrypt") {
              onModeChange(next);
            }
          }}
        >
          <Toggle value="encrypt" className="control-group__item">
            Encrypt
          </Toggle>
          <Toggle value="decrypt" className="control-group__item">
            Decrypt
          </Toggle>
        </ToggleGroup>

        <div className="input-panel__example">
          <Select.Root
            items={examples.map((example) => ({
              value: example.id,
              label: example.label,
            }))}
            value={selectedExampleId}
            onValueChange={(value) => {
              if (typeof value === "string") {
                onSelectExample(value);
              }
            }}
          >
            <Select.Label className="field-label">Example</Select.Label>
            <Select.Trigger className="select-trigger" aria-label="Example">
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
                  {examples.map((example) => (
                    <Select.Item
                      key={example.id}
                      value={example.id}
                      className="select-item"
                    >
                      <Select.ItemText>{example.label}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Popup>
              </Select.Positioner>
            </Select.Portal>
          </Select.Root>

          <button
            type="button"
            className="control-button"
            onClick={() => {
              if (differsFromExample) {
                setResetOpen(true);
              } else {
                onConfirmReset();
              }
            }}
          >
            Reset to example
          </button>
        </div>
      </div>

      <div className="input-panel__fields">
        <div className="input-field input-field--text">
          <label
            htmlFor="text-input"
            className={`field-label ${textIsEncrypt ? "role-plain-text" : "role-cipher-text"}`}
          >
            <Marker shape={textIsEncrypt ? "circle" : "triangle"} />
            {textIsEncrypt ? "Plaintext" : "Ciphertext"}
          </label>
          <textarea
            id="text-input"
            className="mono text-field"
            rows={4}
            spellCheck={false}
            value={text}
            onChange={(event) => onTextChange(event.target.value)}
          />
          <p className="label-muted" data-testid="text-count">
            {characterCount} of {PLAYER_CHAR_LIMIT} characters. Letters
            analysed: {analysedLetters}.
          </p>
          {limitMessage ? (
            <p
              className={
                characterCount > ANALYSIS_CHAR_LIMIT
                  ? "field-message field-message--danger"
                  : "label-muted"
              }
              data-testid="text-limit"
            >
              {limitMessage}
            </p>
          ) : null}
          {exampleSource !== null ? (
            <p
              className="label-muted input-source"
              data-testid="example-source"
            >
              Source: {exampleSource.title} by {exampleSource.author},{" "}
              {exampleSource.publisher}. {exampleSource.note}.{" "}
              {exampleSource.licence}. Retrieved {exampleSource.retrieved}.{" "}
              {exampleSource.url !== null ? (
                <a href={exampleSource.url} rel="noreferrer">
                  Read the source
                </a>
              ) : null}
            </p>
          ) : null}
          {text === "" ? (
            <div className="input-empty" data-testid="input-empty">
              <h3 className="heading">Nothing to analyse yet</h3>
              <p>
                Enter ciphertext or plaintext above. Letters A to Z are
                analysed. Other characters pass through unchanged.
              </p>
            </div>
          ) : null}
        </div>

        <div className="input-field input-field--key">
          <div className="field-head">
            <label htmlFor="key-input" className="field-label role-key-text">
              <Marker shape="diamond" />
              Key
            </label>
            {acceptedUnverified ? (
              <span className="field-tag" data-testid="accepted-unverified">
                Accepted candidate, not verified
              </span>
            ) : null}
          </div>
          <input
            id="key-input"
            type="text"
            className={`mono key-field${keyMessage ? " key-field--invalid" : ""}`}
            value={keyRaw}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={keyMessage !== null}
            aria-describedby={keyDescribedBy}
            onChange={(event) => onKeyChange(event.target.value)}
          />
          <p className="label-muted" id="key-helper">
            Letters A to Z. Key length: {keyLetterCount}.
          </p>
          {keyMessage ? (
            <p
              className="field-message field-message--danger"
              id="key-message"
              data-testid="key-message"
            >
              <Icon name="error" size={16} />
              <span>{keyMessage}</span>
            </p>
          ) : null}
          <p
            className="visually-hidden"
            aria-live="polite"
            data-testid="key-announcement"
          >
            {announced}
          </p>
        </div>
      </div>

      <Dialog.Root open={resetOpen} onOpenChange={(open) => setResetOpen(open)}>
        <Dialog.Portal>
          <Dialog.Backdrop className="dialog-backdrop" />
          <Dialog.Popup className="dialog-popup">
            <Dialog.Title className="heading">Replace input</Dialog.Title>
            <Dialog.Description className="dialog-body">
              Replace your text and key with the example? Your current input
              will be lost.
            </Dialog.Description>
            <div className="dialog-actions">
              <Dialog.Close className="control-button">
                Keep my input
              </Dialog.Close>
              <button
                type="button"
                className="control-button control-button--danger"
                onClick={() => {
                  onConfirmReset();
                  setResetOpen(false);
                }}
              >
                Replace input
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}
