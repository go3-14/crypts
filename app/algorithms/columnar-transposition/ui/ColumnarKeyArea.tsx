// The keyword field of the columnar key area. Its copy is UI-SPEC section 6 (columnar page). An empty keyword and an
// invalid one have their own sentences, and the page keeps its last valid output for the invalid one.
import "./ColumnarKeyArea.css";

export const KEYWORD_LABEL = "Keyword";
export const KEYWORD_HELPER =
  "Letters only, 2 to 12 letters. Its length sets the width. Repeated letters order the columns from left to right.";
export const KEYWORD_ERROR = "Use 2 to 12 letters, and letters only.";
export const KEYWORD_EMPTY =
  "Enter a keyword to encrypt. Its length sets the width.";

export type KeywordProblem = "empty" | "invalid" | null;

export interface ColumnarKeyAreaProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  problem: KeywordProblem;
}

export function ColumnarKeyArea({
  id,
  value,
  onChange,
  problem,
}: ColumnarKeyAreaProps) {
  const messageId = `${id}-message`;
  const message =
    problem === "empty"
      ? KEYWORD_EMPTY
      : problem === "invalid"
        ? KEYWORD_ERROR
        : null;
  return (
    <div className="columnar-key">
      <label className="columnar-key__label" htmlFor={id}>
        {KEYWORD_LABEL}
      </label>
      <input
        id={id}
        className="columnar-key__input"
        type="text"
        value={value}
        autoComplete="off"
        spellCheck={false}
        aria-invalid={problem === "invalid" ? true : undefined}
        aria-describedby={messageId}
        onChange={(event) => onChange(event.target.value)}
      />
      <p
        id={messageId}
        className={
          problem === "invalid"
            ? "columnar-key__message columnar-key__message--error"
            : "columnar-key__message"
        }
        role={problem === "invalid" ? "alert" : undefined}
      >
        {message ?? KEYWORD_HELPER}
      </p>
    </div>
  );
}
