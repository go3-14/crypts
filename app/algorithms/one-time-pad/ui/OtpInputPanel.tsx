// The input of the one-time pad page: the mode, the message, the pad and where the pad came from.
import { useState, type ReactNode } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { ByteField } from "../../../ui/input/ByteField";
import { ReplaceDialog } from "../../../ui/input/ReplaceDialog";
import "../../../ui/input/input.css";
import {
  editMessage,
  editPad,
  exampleInput,
  newPad,
  switchMode,
  type OtpCheck,
  type OtpInput,
  type PadSource,
  type RandomBytes,
} from "../inputState";

const PAD_NOTE: Record<PadSource, string> = {
  example:
    "This example pad is part of the page, so it is not secret. Press New random pad to make your own.",
  random:
    "This pad is random and as long as the message. It changes whenever the message does, because a pad may be used only once.",
  typed:
    "You typed this pad, so this is no longer a true one-time pad. People do not choose at random, and the proof needs every pad to be equally likely.",
  link: "This pad came from a link. Anyone with the link has it too, so it is not secret.",
};
const DECRYPT_NOTE =
  "Decryption needs the same pad that made the ciphertext. Another pad gives another message.";

export interface OtpInputPanelProps {
  input: OtpInput;
  check: OtpCheck;
  random: RandomBytes;
  onChange: (next: OtpInput) => void;
  onReset: () => void;
  actions: ReactNode;
}

export function OtpInputPanel({
  input,
  check,
  random,
  onChange,
  onReset,
  actions,
}: OtpInputPanelProps) {
  const [asking, setAsking] = useState(false);
  const { mode, message, pad, padSource } = input;
  const encrypting = mode === "encrypt";
  const example = exampleInput();
  const changed =
    mode !== example.mode ||
    padSource !== example.padSource ||
    message.text !== example.message.text;
  const note =
    !encrypting && (padSource === "example" || padSource === "random")
      ? DECRYPT_NOTE
      : PAD_NOTE[padSource];

  return (
    <section className="input-panel" aria-label="One-time pad input">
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

      <div className="input-panel__fields otp-fields">
        <ByteField
          id="text-input"
          label={encrypting ? "Message" : "Ciphertext"}
          roleClass={encrypting ? "role-plain-text" : "role-cipher-text"}
          text={message.text}
          format={message.format}
          onTextChange={(text) => onChange(editMessage(input, text, random))}
          onFormatChange={(text, format) =>
            onChange({ ...input, message: { text, format } })
          }
          issue={check.ok ? null : check.message}
          issueTestId="message-issue"
        />
        <ByteField
          id="key-input"
          label="Pad"
          roleClass="role-key-text"
          text={pad.text}
          format={pad.format}
          onTextChange={(text) => onChange(editPad(input, text))}
          onFormatChange={(text, format) =>
            onChange({ ...input, pad: { text, format } })
          }
          issue={check.ok ? null : check.pad}
          issueTestId="pad-issue"
        >
          <p className="label-muted otp-note" data-testid="pad-note">
            {note}
          </p>
          {encrypting ? (
            <div>
              <button
                type="button"
                className="control-button"
                onClick={() => onChange(newPad(input, random))}
              >
                New random pad
              </button>
            </div>
          ) : null}
        </ByteField>
      </div>

      <div className="input-panel__actions">{actions}</div>

      <ReplaceDialog
        open={asking}
        title="Replace input"
        body="Replace your message and pad with the example? Your current input will be lost."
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
