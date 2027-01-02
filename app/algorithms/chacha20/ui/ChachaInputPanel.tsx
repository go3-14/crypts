// The input of the ChaCha20 page: the mode, the message, the key, the nonce and the first counter.
import { useState, type ReactNode } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Icon } from "../../../ui/Icon";
import { ByteField } from "../../../ui/input/ByteField";
import type { RandomBytes } from "../../../ui/input/byteFields";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import "../../../ui/input/input.css";
import {
  exampleInput,
  newKey,
  newNonce,
  switchMode,
  type ChachaCheck,
  type ChachaInput,
  type KeySource,
} from "../inputState";

const KEY_NOTE: Record<KeySource, string> = {
  example:
    "This example key is from the published standard, so it is not secret. Press New random key to make your own.",
  random: "This key was made at random in your browser.",
  typed:
    "You typed this key. People do not choose at random, so a real key should come from a random source.",
  link: "This key came from a link. Anyone with the link has it too, so it is not secret.",
};
const NONCE_NOTE =
  "The nonce is not secret, but it must be new for every message under the same key. It stays the same here while you edit, so you can compare results.";
const COUNTER_NOTE = "Each 64-byte block adds 1 to it.";

export interface ChachaInputPanelProps {
  input: ChachaInput;
  check: ChachaCheck;
  random: RandomBytes;
  onChange: (next: ChachaInput) => void;
  onReset: () => void;
  actions: ReactNode;
}

export function ChachaInputPanel({
  input,
  check,
  random,
  onChange,
  onReset,
  actions,
}: ChachaInputPanelProps) {
  const [asking, setAsking] = useState(false);
  const { mode, message, key, nonce, counter } = input;
  const encrypting = mode === "encrypt";
  const issues = check.ok ? null : check;
  const changed = JSON.stringify(input) !== JSON.stringify(exampleInput());
  const counterIssue = issues?.counter ?? null;

  return (
    <section className="input-panel" aria-label="ChaCha20 input">
      <div className="input-panel__row">
        <ToggleGroup
          aria-label="Mode"
          className="control-group"
          value={[mode]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "encrypt" || next === "decrypt") {
              onChange(switchMode(input, next));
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
        <button
          type="button"
          className="control-button"
          onClick={() => (changed ? setAsking(true) : onReset())}
        >
          Reset to example
        </button>
      </div>

      <div className="input-panel__fields chacha-fields">
        <ByteField
          id="text-input"
          label={encrypting ? "Message" : "Ciphertext"}
          roleClass={encrypting ? "role-plain-text" : "role-cipher-text"}
          text={message.text}
          format={message.format}
          onTextChange={(text) =>
            onChange({ ...input, message: { ...message, text } })
          }
          onFormatChange={(text, format) =>
            onChange({ ...input, message: { text, format } })
          }
          issue={issues?.message ?? null}
          issueTestId="message-issue"
        />
        <ByteField
          id="key-input"
          label="Key"
          roleClass="role-key-text"
          text={key.text}
          format={key.format}
          onTextChange={(text) =>
            onChange({ ...input, key: { ...key, text }, keySource: "typed" })
          }
          onFormatChange={(text, format) =>
            onChange({ ...input, key: { text, format } })
          }
          issue={issues?.key ?? null}
          issueTestId="key-issue"
        >
          <p className="label-muted chacha-note" data-testid="key-note">
            {KEY_NOTE[input.keySource]}
          </p>
          <div>
            <button
              type="button"
              className="control-button"
              onClick={() => onChange(newKey(input, random))}
            >
              New random key
            </button>
          </div>
        </ByteField>
        <ByteField
          id="nonce-input"
          label="Nonce"
          roleClass=""
          text={nonce.text}
          format={nonce.format}
          onTextChange={(text) =>
            onChange({ ...input, nonce: { ...nonce, text } })
          }
          onFormatChange={(text, format) =>
            onChange({ ...input, nonce: { text, format } })
          }
          issue={issues?.nonce ?? null}
          issueTestId="nonce-issue"
        >
          <p className="label-muted chacha-note">{NONCE_NOTE}</p>
          <div>
            <button
              type="button"
              className="control-button"
              onClick={() => onChange(newNonce(input, random))}
            >
              New random nonce
            </button>
          </div>
        </ByteField>
        <div className="input-field">
          <label htmlFor="counter-input" className="field-label">
            First counter
          </label>
          <input
            id="counter-input"
            className="text-field mono chacha-counter"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={counter}
            aria-invalid={counterIssue !== null}
            aria-describedby={
              counterIssue === null ? "counter-note" : "counter-issue"
            }
            onChange={(event) =>
              onChange({ ...input, counter: event.target.value })
            }
          />
          {counterIssue === null ? null : (
            <p
              id="counter-issue"
              className="field-message field-message--danger"
              data-testid="counter-issue"
            >
              <Icon name="error" size={16} />
              <span>{counterIssue}</span>
            </p>
          )}
          <p id="counter-note" className="label-muted chacha-note">
            {COUNTER_NOTE}
          </p>
        </div>
      </div>

      <div className="input-panel__actions">{actions}</div>

      <ReplaceDialog
        open={asking}
        title="Replace input"
        body="Replace your message, key and nonce with the example? Your current input will be lost."
        confirmLabel="Replace input"
        cancelLabel="Keep my input"
        onConfirm={() => {
          setAsking(false);
          onReset();
        }}
        onCancel={() => setAsking(false)}
      />
    </section>
  );
}
