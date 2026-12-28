import { useEffect, useState, type ReactNode } from "react";
import { Select } from "@base-ui/react/select";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { ANALYSIS_CHAR_LIMIT, PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { Icon } from "../Icon";
import { ReplaceDialog } from "./ReplaceDialog";
import "./input.css";

export type InputMode = "encrypt" | "decrypt";

// An example as the shell needs it: a stable id and the label shown in the selector.
export type ExampleOption = {
  id: string;
  label: string;
};

// Wording of the confirmation shown before an example replaces the input. It does not name an algorithm.
const REPLACE_COPY = {
  title: "Replace input",
  body: "Replace your text and key with the example? Your current input will be lost.",
  confirmLabel: "Replace input",
  cancelLabel: "Keep my input",
};

export type InputPanelProps = {
  mode: InputMode;
  onModeChange: (mode: InputMode) => void;
  text: string;
  onTextChange: (text: string) => void;
  keyRaw: string;
  onKeyChange: (keyRaw: string) => void;
  // The key error to show under the key field, or null when the key is valid.
  keyMessage: string | null;
  // The number of key letters to quote in the helper line.
  keyLetterCount: number;
  // The number of letters the analysis reads from the text.
  analysedLetters: number;
  // The text-length message, or null when the text is within the player limit.
  limitMessage: string | null;
  examples: readonly ExampleOption[];
  selectedExampleId: string;
  // The source line of the selected example, shown under the text field. Null hides it.
  exampleSourceNote: ReactNode | null;
  onSelectExample: (id: string) => void;
  differsFromExample: boolean;
  onConfirmReset: () => void;
  resetOpen: boolean;
  setResetOpen: (open: boolean) => void;
  acceptedUnverified: boolean;
  // Optional key area that replaces the text key field (Caesar wheel, affine fields, substitution alphabet).
  // Without it the panel renders the text key field exactly as before.
  keyArea?: ReactNode;
  // Off for an algorithm that cannot decrypt yet: the Decrypt choice is then not offered. Default on.
  showDecrypt?: boolean;
  // Optional action row (Open in the lab, Copy link). Renders nothing when not given.
  actions?: ReactNode;
};

// Filled markers, so each role is also told apart by shape and not by colour alone.
export function Marker({
  shape,
}: {
  shape: "circle" | "triangle" | "diamond";
}) {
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
  showDecrypt = true,
  onModeChange,
  text,
  onTextChange,
  keyRaw,
  onKeyChange,
  keyMessage,
  keyLetterCount,
  analysedLetters,
  limitMessage,
  examples,
  selectedExampleId,
  exampleSourceNote,
  onSelectExample,
  differsFromExample,
  onConfirmReset,
  resetOpen,
  setResetOpen,
  acceptedUnverified,
  keyArea,
  actions,
}: InputPanelProps) {
  const hasKeyArea = keyArea !== undefined;
  const hasActions = actions !== undefined && actions !== null;
  // The visible message is immediate. The polite live region is updated only
  // after 300ms without a change, so a screen reader does not announce each keystroke.
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setAnnounced(keyMessage ?? ""), 300);
    return () => window.clearTimeout(timer);
  }, [keyMessage]);

  const characterCount = Array.from(text).length;

  const textIsEncrypt = mode === "encrypt";
  const keyDescribedBy = ["key-helper", keyMessage ? "key-message" : null]
    .filter((id): id is string => id !== null)
    .join(" ");

  return (
    <section className="input-panel" aria-label="Input">
      <div className="input-panel__row">
        {/* One mode is no choice, so with showDecrypt off there is no mode control at all. */}
        {showDecrypt && (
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
        )}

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
          {exampleSourceNote !== null ? (
            <p
              className="label-muted input-source"
              data-testid="example-source"
            >
              {exampleSourceNote}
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
          {hasKeyArea ? (
            <>
              {acceptedUnverified ? (
                <span className="field-tag" data-testid="accepted-unverified">
                  Accepted candidate, not verified
                </span>
              ) : null}
              {keyArea}
            </>
          ) : (
            <>
              <div className="field-head">
                <label
                  htmlFor="key-input"
                  className="field-label role-key-text"
                >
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
            </>
          )}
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

      {hasActions ? (
        <div className="input-panel__actions" data-testid="input-actions">
          {actions}
        </div>
      ) : null}

      <ReplaceDialog
        open={resetOpen}
        title={REPLACE_COPY.title}
        body={REPLACE_COPY.body}
        confirmLabel={REPLACE_COPY.confirmLabel}
        cancelLabel={REPLACE_COPY.cancelLabel}
        onConfirm={() => {
          onConfirmReset();
          setResetOpen(false);
        }}
        onCancel={() => setResetOpen(false)}
      />
    </section>
  );
}
