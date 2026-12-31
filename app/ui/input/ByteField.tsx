// A text field that holds bytes as text, hex, binary or Base64. The page owns the value and the rules. The stream
// cipher pages share it.
import { useState, type ReactNode } from "react";
import { formatBytes, parseBytes, type ByteFormat } from "../../engine/format";
import { Icon } from "../Icon";
import { FORMAT_OPTIONS, PickerSelect } from "./PickerSelect";
import { useSettled } from "./useSettled";
import "./input.css";
import "./byte-field.css";

const REFUSED =
  "These bytes are not valid text, so the field stays as it was. The bytes were not changed.";

export interface ByteFieldProps {
  id: string;
  label: string;
  // The role class of the label, such as "role-key-text".
  roleClass: string;
  text: string;
  format: ByteFormat;
  onTextChange: (text: string) => void;
  // The same bytes in the new format. They are never changed by the switch.
  onFormatChange: (text: string, format: ByteFormat) => void;
  // What is wrong with the field, or null.
  issue: string | null;
  issueTestId?: string;
  // Notes and buttons below the field.
  children?: ReactNode;
}

export function ByteField({
  id,
  label,
  roleClass,
  text,
  format,
  onTextChange,
  onFormatChange,
  issue,
  issueTestId,
  children,
}: ByteFieldProps) {
  const [refused, setRefused] = useState(false);
  const message = refused ? REFUSED : issue;
  // A screen reader hears the problem after a pause, not on every key.
  const announced = useSettled(message ?? "", 300);

  function pickFormat(next: ByteFormat) {
    const parsed = parseBytes(text, format);
    // Text that cannot be read yet is kept, and read in the new format.
    const shown = parsed.ok
      ? formatBytes(parsed.bytes, next)
      : { ok: true as const, text };
    setRefused(!shown.ok);
    if (shown.ok) onFormatChange(shown.text, next);
  }

  return (
    <div className="input-field byte-field">
      <div className="field-head">
        <label htmlFor={id} className={`field-label ${roleClass}`}>
          {label}
        </label>
        <PickerSelect
          name={`${label} format`}
          visibleLabel="Format"
          compact
          value={format}
          options={FORMAT_OPTIONS}
          onValueChange={(value) => {
            const found = FORMAT_OPTIONS.find((item) => item.value === value);
            if (found !== undefined) pickFormat(found.value);
          }}
        />
      </div>
      <textarea
        id={id}
        className={`mono text-field byte-field__text${issue === null ? "" : " byte-field__text--invalid"}`}
        rows={3}
        spellCheck={false}
        autoComplete="off"
        autoCapitalize="off"
        aria-invalid={issue !== null}
        aria-describedby={message === null ? undefined : `${id}-issue`}
        value={text}
        onChange={(event) => {
          setRefused(false);
          onTextChange(event.target.value);
        }}
      />
      {message === null ? null : (
        <p
          id={`${id}-issue`}
          className="field-message field-message--danger"
          data-testid={issueTestId}
        >
          <Icon name="error" size={16} />
          <span>{message}</span>
        </p>
      )}
      <p className="visually-hidden" aria-live="polite">
        {announced}
      </p>
      {children}
    </div>
  );
}
