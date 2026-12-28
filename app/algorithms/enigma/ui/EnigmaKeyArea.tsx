// The key area in the input panel: the three window letters, one field each. A field takes one letter, and a
// phone may put the cursor before the old letter, so the old letter is removed once and what is left is taken.
import { useId } from "react";

export const WINDOW_HELPER = "The start positions of the rotors. Letters only.";
export const WINDOW_LABELS = [
  "Window, left",
  "Window, middle",
  "Window, right",
] as const;

// The letter a one-letter field keeps after an edit: the old letter is removed once from the raw value, then the
// last capital letter that is left is taken.
export function oneLetter(previous: string, raw: string): string {
  let text = raw;
  if (text.length > 1 && previous.length > 0) {
    text = text.replace(previous, "");
  }
  return text
    .replace(/[^A-Za-z]/g, "")
    .slice(-1)
    .toUpperCase();
}

export interface EnigmaKeyAreaProps {
  window: readonly string[];
  // The message under the fields, or null when the window is valid.
  error: string | null;
  onChange: (index: number, letter: string) => void;
}

export function EnigmaKeyArea({ window, error, onChange }: EnigmaKeyAreaProps) {
  const idBase = useId();
  const helperId = `${idBase}-helper`;
  const errorId = `${idBase}-error`;
  return (
    <div className="enigma-key">
      <div
        className="enigma-key__fields"
        role="group"
        aria-describedby={helperId}
      >
        {WINDOW_LABELS.map((label, index) => {
          const id = `${idBase}-window-${index}`;
          return (
            <div key={label} className="enigma-key__field">
              <label htmlFor={id} className="field-label">
                {label}
              </label>
              <input
                id={id}
                className={`mono enigma-key__input${error !== null ? " enigma-key__input--invalid" : ""}`}
                type="text"
                inputMode="text"
                maxLength={2}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                value={window[index] ?? ""}
                aria-invalid={error !== null}
                aria-describedby={
                  error !== null ? `${helperId} ${errorId}` : helperId
                }
                onChange={(event) =>
                  onChange(
                    index,
                    oneLetter(window[index] ?? "", event.target.value),
                  )
                }
              />
            </div>
          );
        })}
      </div>
      <p id={helperId} className="label-muted enigma-key__helper">
        {WINDOW_HELPER}
      </p>
      {error !== null ? (
        <p id={errorId} className="enigma-key__error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
