import {
  useId,
  useMemo,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
} from "react";
import { Toggle } from "@base-ui/react/toggle";
import { Icon } from "../../../ui/Icon";
import { checkBoard, checkBoardText } from "../hand/check";
import {
  applyHandBoardAction,
  boardCounts,
  emptyHandBoard,
  guessLetter,
  plaintextSoFar,
  type HandBoardAction,
  type HandBoardRefusal,
  type HandBoardState,
} from "../hand/board";
import {
  ENGLISH_PAIRS_LINE,
  englishRankLine,
  letterRanks,
  pairsSentence,
  topPairs,
} from "../hand/hints";
import "../../../ui/attacks/attacks.css";
import "../page.css";

// The hand board for the simple substitution break (UI-SPEC, "Break it by hand"). One row for each
// ciphertext letter, with a guess field and a lock toggle. Every change goes through the pure reducer in
// hand/board.ts. The board is given the ciphertext to break and nothing else: it never sees the key, and
// its guesses never change the key on the page.

const LETTERS: readonly string[] = Array.from({ length: 26 }, (_, index) =>
  String.fromCharCode(65 + index),
);

// The line under a row when a change is refused. Each text is the UI-SPEC copy.
function refusalText(refusal: HandBoardRefusal): string {
  const row = LETTERS[refusal.cipher] ?? "";
  if (refusal.reason === "locked") {
    return `${row} is locked. Unlock it before changing the guess.`;
  }
  if (refusal.reason === "empty") {
    return `Enter a guess for ${row} before locking it.`;
  }
  const other = LETTERS[refusal.other] ?? "";
  return `${refusal.letter} is already the guess for ${other}. Each plaintext letter can be the guess for one ciphertext letter. Clear that guess first.`;
}

interface RowMessage {
  cipher: number;
  text: string;
}

interface HandBoardProps {
  readonly ciphertext: string;
  // The board's state when the page holds it (plan 03-24 lifts it, so the search reads the locked guesses).
  // Without these props the board keeps its own state, as it did before.
  readonly state?: HandBoardState;
  readonly onStateChange?: (next: HandBoardState) => void;
  // The practice key, in practice mode only. It enables "Check the board", which counts matches and never
  // names a letter. Null hides the check.
  readonly practiceKey?: string | null;
}

export function HandBoard({
  ciphertext,
  state: lifted,
  onStateChange,
  practiceKey = null,
}: HandBoardProps) {
  const idBase = useId();
  const [ownState, setOwnState] = useState<HandBoardState>(emptyHandBoard);
  const state = lifted ?? ownState;
  const setState = (next: HandBoardState) => {
    if (onStateChange !== undefined) {
      onStateChange(next);
    } else {
      setOwnState(next);
    }
  };
  const [message, setMessage] = useState<RowMessage | null>(null);
  // The result of the last "Check the board" press. Any change to the board clears it, so it never describes
  // guesses the learner has since changed.
  const [checkResult, setCheckResult] = useState<string | null>(null);

  const ranks = useMemo(() => letterRanks(ciphertext), [ciphertext]);
  const pairs = useMemo(() => topPairs(ciphertext), [ciphertext]);
  const cells = useMemo(
    () => plaintextSoFar(ciphertext, state),
    [ciphertext, state],
  );
  const counts = boardCounts(state);

  const apply = (action: HandBoardAction) => {
    const result = applyHandBoardAction(state, action);
    setState(result.state);
    setCheckResult(null);
    if (result.refusal !== null) {
      setMessage({ cipher: action.cipher, text: refusalText(result.refusal) });
    } else {
      setMessage(null);
    }
  };

  // A physical key. A letter replaces the guess, Backspace and Delete clear it, and Enter toggles the
  // lock of a row that has a guess (UI-SPEC C64). Other keys, and Escape, keep their default.
  const onGuessKeyDown = (
    event: KeyboardEvent<HTMLInputElement>,
    cipher: number,
  ) => {
    if (event.key === "Enter") {
      if ((state.guesses[cipher] ?? "") !== "") {
        event.preventDefault();
        apply({ type: "toggleLock", cipher });
      }
      return;
    }
    if (event.key === "Backspace" || event.key === "Delete") {
      event.preventDefault();
      apply({ type: "clearGuess", cipher });
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const letter = guessLetter(event.key);
    if (letter !== null) {
      event.preventDefault();
      apply({ type: "setGuess", cipher, letter });
    }
  };

  // The change path covers input that is not a key press, such as a paste or an on-screen keyboard.
  // The field can hold the old guess and the new letter in either order, because the cursor can be in
  // front of the old guess. The old guess is taken out once, and the last character left is the guess.
  const onGuessChange = (
    event: ChangeEvent<HTMLInputElement>,
    cipher: number,
  ) => {
    const value = event.target.value;
    if (value === "") {
      apply({ type: "clearGuess", cipher });
      return;
    }
    const typed = value.replace(state.guesses[cipher] ?? "", "");
    apply({ type: "setGuess", cipher, letter: Array.from(typed).pop() ?? "" });
  };

  return (
    <div className="hand-board">
      <table className="hand-board__table">
        <caption className="label-muted hand-board__caption">
          One row for each ciphertext letter. Each row has a count, its share of
          the text, its English rank, a guess and a lock.
        </caption>
        <thead>
          <tr>
            <th scope="col">Ciphertext letter</th>
            <th scope="col">Count</th>
            <th scope="col">Share</th>
            <th scope="col">English rank</th>
            <th scope="col">Your guess</th>
            <th scope="col">Lock</th>
          </tr>
        </thead>
        <tbody>
          {ranks.map((row, cipher) => {
            const guess = state.guesses[cipher] ?? "";
            const locked = state.locked[cipher] ?? false;
            const error =
              message !== null && message.cipher === cipher
                ? message.text
                : null;
            const errorId = `${idBase}-error-${cipher}`;
            return (
              <tr key={row.letter} className="hand-board__row">
                <th scope="row" className="hand-board__cipher">
                  <span className="hand-board__letter">
                    <span aria-hidden="true" className="hand-board__marker">
                      ▲
                    </span>
                    {row.letter}
                  </span>
                </th>
                <td data-label="Count">{row.count}</td>
                <td data-label="Share">{row.percent.toFixed(1)}%</td>
                <td data-label="English rank">{englishRankLine(row.rank)}</td>
                <td data-label="Your guess">
                  <input
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    className="mono hand-board__field"
                    aria-label={`Your guess for ${row.letter}`}
                    aria-invalid={error !== null}
                    aria-describedby={error !== null ? errorId : undefined}
                    value={guess}
                    onKeyDown={(event) => onGuessKeyDown(event, cipher)}
                    onChange={(event) => onGuessChange(event, cipher)}
                  />
                  {error !== null ? (
                    <p id={errorId} role="alert" className="hand-board__error">
                      {error}
                    </p>
                  ) : null}
                </td>
                <td data-label="Lock">
                  <Toggle
                    aria-label={`Lock guess for ${row.letter}`}
                    pressed={locked}
                    onPressedChange={() =>
                      apply({ type: "toggleLock", cipher })
                    }
                    className="hand-board__lock"
                  >
                    <Icon name="lock" size={20} />
                    <span>{locked ? "Locked" : "Lock"}</span>
                  </Toggle>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <p className="hand-board__count">
        {counts.filled} of 26 letters guessed. {counts.locked} locked.
      </p>

      <div className="hand-board__hints">
        <p>{pairsSentence(pairs)}</p>
        <p>{ENGLISH_PAIRS_LINE}</p>
      </div>

      {practiceKey !== null ? (
        <div className="hand-board__check">
          <button
            type="button"
            className="attack-btn attack-btn--secondary"
            onClick={() =>
              setCheckResult(
                checkBoardText(checkBoard(state.guesses, practiceKey)),
              )
            }
          >
            Check the board
          </button>
          <output className="hand-board__check-result">
            {checkResult ?? ""}
          </output>
        </div>
      ) : null}

      <section
        className="hand-board__plain-section"
        aria-labelledby={`${idBase}-plain`}
      >
        <h4 id={`${idBase}-plain`} className="hand-board__plain-label">
          Plaintext so far
          {counts.filled > 0 ? (
            <span className="hand-board__tag">Guess</span>
          ) : null}
          {counts.locked > 0 ? (
            <span className="hand-board__tag">Locked</span>
          ) : null}
        </h4>
        <p className="mono hand-board__plain" data-testid="plain-so-far">
          {cells.map((cell, index) =>
            cell.kind === "guess" ? (
              <span key={index} className="hand-board__guessed">
                {cell.char}
              </span>
            ) : (
              <span key={index}>{cell.char}</span>
            ),
          )}
        </p>
      </section>
    </div>
  );
}
