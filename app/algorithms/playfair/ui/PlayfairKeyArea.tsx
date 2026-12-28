// The keyword field in the input panel (the key area). It is one text field labelled "Keyword", in mono 16px,
// with a helper line and the copy for an empty or invalid keyword. An invalid keyword is shown as typed; the page
// keeps the last valid keyword for its output.
import { useId } from "react";
import "./PlayfairKeyArea.css";

export const KEYWORD_HELPER_COPY =
  "Letters only. Spaces are dropped. A letter used twice counts once. J is written as I.";
export const KEYWORD_ERROR_COPY = "Use letters only.";
export const KEYWORD_EMPTY_COPY =
  "Enter a keyword to encrypt. The square is made from it.";

// Spaces are word breaks. The engine drops them, so the field drops them too before it checks the keyword (B-03).
export function compactKeyword(raw: string): string {
  return raw.replace(/ /g, "");
}

// A keyword is one or more letters, A to Z in either case, with any spaces dropped.
export function isKeywordValid(raw: string): boolean {
  const compact = compactKeyword(raw);
  return compact.length > 0 && /^[A-Za-z]+$/.test(compact);
}

// The message under the field, or null when the keyword is valid.
export function keywordMessage(raw: string): string | null {
  const compact = compactKeyword(raw);
  if (compact.length === 0) return KEYWORD_EMPTY_COPY;
  if (!/^[A-Za-z]+$/.test(compact)) return KEYWORD_ERROR_COPY;
  return null;
}

type Props = {
  value: string;
  onChange: (value: string) => void;
};

export function PlayfairKeyArea({ value, onChange }: Props) {
  const idBase = useId();
  const inputId = `${idBase}-keyword`;
  const helperId = `${idBase}-helper`;
  const messageId = `${idBase}-message`;
  const message = keywordMessage(value);

  return (
    <div className="playfair-key">
      <label className="playfair-key__label" htmlFor={inputId}>
        Keyword
      </label>
      <input
        id={inputId}
        type="text"
        className={
          message === null
            ? "mono playfair-key__input"
            : "mono playfair-key__input playfair-key__input--invalid"
        }
        value={value}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={message === null ? undefined : true}
        aria-describedby={
          message === null ? helperId : `${helperId} ${messageId}`
        }
        onChange={(event) => onChange(event.target.value)}
      />
      <p id={helperId} className="playfair-key__helper">
        {KEYWORD_HELPER_COPY}
      </p>
      {message === null ? null : (
        <p id={messageId} className="playfair-key__message">
          {message}
        </p>
      )}
    </div>
  );
}
