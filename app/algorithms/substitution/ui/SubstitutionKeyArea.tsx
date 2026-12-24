import { useId } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Marker } from "../../../ui/input/InputPanel";
import type { InvalidKeyCheck } from "../../../engine/substitution";
import "../page.css";

// The substitution key: one 26 letter mono field, labelled Cipher alphabet for A to Z (UI-SPEC, Input
// panel). The page passes it to the input panel's key area slot. The field does not cut the text
// short, so a key of the wrong length can be typed and is reported as an error. The page keeps its
// last valid key for the output, and the key error is shown by the input panel under this area.

// How a character that is not a letter is named in the error. White space is named, because it is
// invisible on screen.
function characterName(char: string): string {
  if (char === " ") return "the space";
  if (/^\s$/.test(char)) return "the white space";
  return `"${char}"`;
}

// The UI-SPEC key error copy for a key that is not a rearrangement. The copy always ends with the
// sentence that says which key the results use.
export function substitutionKeyErrorText(check: InvalidKeyCheck): string {
  const tail = "Showing results for the last valid key.";
  if (check.reason === "not-letter") {
    return `Use letters A to Z only. Remove ${characterName(check.char)}. ${tail}`;
  }
  if (check.reason === "length") {
    return `The key needs 26 letters. This key has ${check.length}. ${tail}`;
  }
  const repeated = check.repeated
    .map((item) => `${item.letter} appears ${item.count} times`)
    .join(", ");
  const missing =
    check.missing.length === 1
      ? `${check.missing[0] ?? ""} is missing`
      : `${check.missing.join(", ")} are missing`;
  const detail = repeated === "" ? missing : `${repeated} and ${missing}`;
  return `The key must use each letter once. ${detail}. ${tail}`;
}

export function SubstitutionKeyArea({
  value,
  onChange,
  invalid,
  inverse,
}: {
  value: string;
  onChange: (raw: string) => void;
  // True when the typed key is not a rearrangement. The error copy is shown by the input panel
  // under the area, and the field points at it.
  invalid: boolean;
  // The inverse of the last valid key, the one the results use. It is shown on request below the field.
  inverse: string;
}) {
  const helperId = useId();
  const inputId = useId();

  return (
    <div className="substitution-key">
      <label htmlFor={inputId} className="field-label role-key-text">
        <Marker shape="diamond" />
        Cipher alphabet for A to Z
      </label>
      {/* A textarea, not an input, because an input cannot wrap its text. The key wraps onto a second line
          at 320 pixels. Enter is refused, so the key stays one line of letters. */}
      <textarea
        id={inputId}
        rows={2}
        className="mono key-field substitution-key__field"
        value={value}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${helperId} key-message` : helperId}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        onChange={(event) => onChange(event.target.value)}
      />
      <p className="label-muted substitution-key__helper" id={helperId}>
        The cipher letter for A, then B, and so on. Each letter once.
      </p>
      <Collapsible.Root className="note substitution-key__inverse">
        <Collapsible.Trigger className="note__trigger">
          Show the inverse key
        </Collapsible.Trigger>
        <Collapsible.Panel className="note__body">
          <p className="field-label">
            Inverse key (cipher letter to plaintext letter)
          </p>
          <p className="mono substitution-key__inverse-row">
            {Array.from(inverse).join(" ")}
          </p>
        </Collapsible.Panel>
      </Collapsible.Root>
    </div>
  );
}
