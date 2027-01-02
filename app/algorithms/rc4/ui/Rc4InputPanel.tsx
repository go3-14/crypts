// The input of the RC4 page: the mode, the message and the key.
import { useState, type ReactNode } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { ByteField } from "../../../ui/input/ByteField";
import type { RandomBytes } from "../../../ui/input/byteFields";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import "../../../ui/input/input.css";
import {
  exampleInput,
  newKey,
  switchMode,
  type KeySource,
  type Rc4Check,
  type Rc4Input,
} from "../inputState";

const KEY_NOTE: Record<KeySource, string> = {
  example:
    "This example key is from a published list of test values, so it is not secret. Press New random key to make your own.",
  random: "This key was made at random in your browser.",
  typed:
    "You typed this key. People do not choose at random, so a real key should come from a random source.",
  link: "This key came from a link. Anyone with the link has it too, so it is not secret.",
};

export interface Rc4InputPanelProps {
  input: Rc4Input;
  check: Rc4Check;
  random: RandomBytes;
  onChange: (next: Rc4Input) => void;
  onReset: () => void;
  actions: ReactNode;
}

export function Rc4InputPanel({
  input,
  check,
  random,
  onChange,
  onReset,
  actions,
}: Rc4InputPanelProps) {
  const [asking, setAsking] = useState(false);
  const { mode, message, key } = input;
  const encrypting = mode === "encrypt";
  const issues = check.ok ? null : check;
  const changed = JSON.stringify(input) !== JSON.stringify(exampleInput());

  return (
    <section className="input-panel" aria-label="RC4 input">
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

      <div className="input-panel__fields rc4-fields">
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
          <p className="label-muted rc4-text" data-testid="key-note">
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
      </div>

      <div className="input-panel__actions">{actions}</div>

      <ReplaceDialog
        open={asking}
        title="Replace input"
        body="Replace your message and key with the example? Your current input will be lost."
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
