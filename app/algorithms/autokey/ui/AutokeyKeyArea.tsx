import { useId } from "react";

// The key area for the Autokey page: one primer field. The copy is passed in, so the page decides which
// message applies (helper, error or empty) and the field only shows it. The field never changes the
// output itself: the page keeps the last valid primer until this one is valid.
export interface AutokeyKeyAreaProps {
  value: string;
  onChange: (value: string) => void;
  // The message under the field, or null to show the helper line.
  message: string | null;
  helper: string;
}

export function AutokeyKeyArea({
  value,
  onChange,
  message,
  helper,
}: AutokeyKeyAreaProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div className="autokey-key">
      <label htmlFor={id} className="field-label">
        Primer
      </label>
      <input
        id={id}
        type="text"
        className="autokey-key__input mono"
        value={value}
        autoComplete="off"
        spellCheck={false}
        aria-describedby={messageId}
        aria-invalid={message !== null}
        onChange={(event) => onChange(event.target.value)}
      />
      <p
        id={messageId}
        className={message === null ? "label-muted" : "autokey-key__error"}
        role={message === null ? undefined : "status"}
      >
        {message ?? helper}
      </p>
    </div>
  );
}
