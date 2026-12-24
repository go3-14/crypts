import { useId, useMemo, useState } from "react";
import { solveFromPairs, type AffineKey } from "../../../engine/affine";

// The two-pair solve. The learner types two plaintext letters and the cipher letters they became. The
// engine gives the keys that fit both pairs. Every key here is a candidate, never labelled as the answer,
// and "Use this key" only copies it into the key area.

export interface SolvePanelProps {
  onUseKey: (key: AffineKey) => void;
}

const FIELD_LABELS = [
  "Plaintext letter 1",
  "Ciphertext letter 1",
  "Plaintext letter 2",
  "Ciphertext letter 2",
] as const;

const INCOMPLETE_COPY = "Enter all four letters to solve the pairs.";
const ONE_KEY_COPY = (a: number, b: number) =>
  `One key fits both pairs: a = ${a}, b = ${b}.`;
const SEVERAL_COPY = (n: number) =>
  `${n} keys fit both pairs. Add a third letter pair to choose between them.`;
const NO_KEY_COPY = "No valid key fits both pairs. Check the four letters.";
const REJECTED_COPY = (n: number) =>
  `${n} other solutions use a with a common factor with 26, so they are not keys.`;
const SAME_PAIR_COPY =
  "These two pairs say the same thing, so they give no information. Choose a second plaintext letter.";
const CONFLICT_COPY =
  "One plaintext letter cannot become two ciphertext letters. Check the pairs.";
const FACTOR_NOTE =
  "If the difference shares a factor with 26, the equations have no solution or several. Only solutions with a valid a are keys, so no key, one key or several can remain.";

// The letter a field holds after an edit. The letter that was already in the field is removed once, and the
// letter left over is the one typed. This keeps the new letter when a phone keyboard puts the cursor before
// the old one. A character that is not a letter is refused, and the field keeps its value (null).
function nextLetter(value: string, old: string): string | null {
  if (value === "") return "";
  const typed = old === "" ? value : value.replace(old, "");
  const letter = Array.from(typed).pop() ?? "";
  const upper = letter.toUpperCase();
  return /^[A-Z]$/.test(upper) ? upper : null;
}

function keyText(key: AffineKey): string {
  return `a = ${key.a}, b = ${key.b}`;
}

export function SolvePanel({ onUseKey }: SolvePanelProps) {
  const idBase = useId();
  const [letters, setLetters] = useState<readonly string[]>(["", "", "", ""]);

  const missing = FIELD_LABELS.filter((_, index) => letters[index] === "");
  const complete = missing.length === 0;
  const [p1, c1, p2, c2] = letters;

  const result = useMemo(() => {
    if (
      !complete ||
      p1 === undefined ||
      c1 === undefined ||
      p2 === undefined ||
      c2 === undefined
    ) {
      return null;
    }
    if (p1 === p2 && c1 !== c2) {
      // One plaintext letter cannot become two cipher letters, so the engine's conflict flag is shown.
      return { kind: "conflict" as const };
    }
    if (p1 === p2 && c1 === c2) {
      return { kind: "same" as const };
    }
    const solved = solveFromPairs(p1, c1, p2, c2);
    return { kind: "solved" as const, solved };
  }, [complete, p1, c1, p2, c2]);

  return (
    <div className="affine-solve">
      <h3 className="heading affine-solve__heading">
        Solve from two known letter pairs
      </h3>
      <p className="affine-solve__body">
        If you know two plaintext letters and the cipher letters they became,
        the two pairs give two equations. Solve them for a and b. If the
        difference of the two plaintext letters has no common factor with 26,
        the equations have exactly one solution.
      </p>
      <p className="affine-solve__note">{FACTOR_NOTE}</p>
      <div className="affine-solve__fields">
        {FIELD_LABELS.map((label, index) => {
          const id = `${idBase}-${index}`;
          return (
            <div key={label} className="affine-solve__field">
              <label className="affine-solve__label" htmlFor={id}>
                {label}
              </label>
              <input
                id={id}
                className="affine-solve__input"
                type="text"
                inputMode="text"
                autoComplete="off"
                maxLength={2}
                value={letters[index] ?? ""}
                onChange={(event) => {
                  const next = nextLetter(
                    event.target.value,
                    letters[index] ?? "",
                  );
                  if (next === null) return;
                  setLetters((prev) =>
                    prev.map((old, i) => (i === index ? next : old)),
                  );
                }}
              />
            </div>
          );
        })}
      </div>

      <div className="affine-solve__results" role="status" aria-live="polite">
        {!complete && (
          <p className="affine-solve__message">
            {INCOMPLETE_COPY} Missing: {missing.join(", ")}.
          </p>
        )}
        {result?.kind === "conflict" && (
          <p className="affine-solve__message affine-solve__message--error">
            {CONFLICT_COPY}
          </p>
        )}
        {result?.kind === "same" && (
          <p className="affine-solve__message affine-solve__message--error">
            {SAME_PAIR_COPY}
          </p>
        )}
        {result?.kind === "solved" && (
          <SolvedResult solved={result.solved} onUseKey={onUseKey} />
        )}
      </div>
    </div>
  );
}

type Solved = ReturnType<typeof solveFromPairs>;

function SolvedResult({
  solved,
  onUseKey,
}: {
  solved: Solved;
  onUseKey: (key: AffineKey) => void;
}) {
  const rejected =
    solved.rejectedCount > 0 ? (
      <p className="affine-solve__rejected">
        {REJECTED_COPY(solved.rejectedCount)}
      </p>
    ) : null;

  if (solved.outcome === "zero") {
    return (
      <>
        <p className="affine-solve__message">{NO_KEY_COPY}</p>
        {rejected}
      </>
    );
  }

  if (solved.outcome === "one") {
    const key = solved.keys[0];
    if (key === undefined) return null;
    return (
      <>
        <p className="affine-solve__message">{ONE_KEY_COPY(key.a, key.b)}</p>
        <button
          type="button"
          className="attack-btn attack-btn--secondary affine-solve__use"
          onClick={() => onUseKey(key)}
        >
          Use this key
        </button>
        {rejected}
      </>
    );
  }

  return (
    <>
      <p className="affine-solve__message">
        {SEVERAL_COPY(solved.keys.length)}
      </p>
      <ul className="affine-solve__list">
        {solved.keys.map((key) => (
          <li key={`${key.a}-${key.b}`} className="affine-solve__item">
            <span className="affine-solve__key">{keyText(key)}</span>
            <button
              type="button"
              className="attack-btn attack-btn--secondary affine-solve__use"
              onClick={() => onUseKey(key)}
            >
              Use this key
            </button>
          </li>
        ))}
      </ul>
      {rejected}
    </>
  );
}
