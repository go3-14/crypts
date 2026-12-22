import { useId, useState, type KeyboardEvent } from "react";
import { tapeValue } from "../../../trace/adapters";
import type { Pane, Step, TapePane } from "../../../trace/types";
import "./views.css";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

// The values of one letter step, read from its tapes. In encrypt mode the input is plaintext and
// the output is ciphertext; in decrypt mode the input is ciphertext and the output is plaintext.
export interface LetterReading {
  encrypting: boolean;
  keyLetter: string;
  // Key letter number, 0 to 25.
  keyValue: number;
  // Input letter number, 0 to 25 (plaintext in encrypt, ciphertext in decrypt).
  inValue: number;
  // Output letter number, 0 to 25 (ciphertext in encrypt, plaintext in decrypt).
  outValue: number;
  plainValue: number;
  cipherValue: number;
}

function tapeOf(step: Step, id: string): TapePane | undefined {
  return step.panes.find(
    (pane: Pane): pane is TapePane => pane.kind === "tape" && pane.id === id,
  );
}

// Letter number of an ASCII letter (0 to 25), or -1.
function letterNumber(text: unknown): number {
  if (typeof text !== "string" || text.length !== 1) {
    return -1;
  }
  return text.toUpperCase().charCodeAt(0) - 65;
}

// The reading for a letter step, or null for no step or a step with no letter.
export function readLetter(source: Step | null): LetterReading | null {
  if (source === null) {
    return null;
  }
  const mark = source.marks.find((m) => m.mark === "write");
  if (mark === undefined || typeof mark.ref.cell !== "number") {
    return null;
  }
  const cell = mark.ref.cell;
  const inPane = tapeOf(source, "in");
  const keyPane = tapeOf(source, "key");
  const outPane = tapeOf(source, "out");
  if (inPane === undefined || keyPane === undefined || outPane === undefined) {
    return null;
  }
  const keyValue = letterNumber(tapeValue(keyPane, cell));
  const inValue = letterNumber(tapeValue(inPane, cell));
  const outValue = letterNumber(tapeValue(outPane, cell));
  if (keyValue < 0 || inValue < 0 || outValue < 0) {
    return null;
  }
  const encrypting = inPane.role === "plain";
  return {
    encrypting,
    keyLetter: LETTERS.charAt(keyValue),
    keyValue,
    inValue,
    outValue,
    plainValue: encrypting ? inValue : outValue,
    cipherValue: encrypting ? outValue : inValue,
  };
}

// The cell value for a row (key letter) and a column (input letter). Encrypt adds the key,
// decrypt subtracts it from the ciphertext column.
export function tabulaValue(
  row: number,
  col: number,
  encrypting: boolean,
): number {
  return encrypting ? (col + row) % 26 : (col - row + 26) % 26;
}

const CELLS = Array.from({ length: 26 }, (_, i) => i);

// The readout for a focused cell, in the order the trace names the letters.
export function tooltipFor(
  row: number,
  col: number,
  encrypting: boolean,
): string {
  const out = tabulaValue(row, col, encrypting);
  const key = `Key ${LETTERS.charAt(row)} (${row})`;
  const inLetter = `${encrypting ? "plaintext" : "ciphertext"} ${LETTERS.charAt(col)} (${col})`;
  const outLetter = `${encrypting ? "ciphertext" : "plaintext"} ${LETTERS.charAt(out)} (${out})`;
  return `${key}, ${inLetter}, ${outLetter}`;
}

export interface TabulaRectaProps {
  // The current step and the latest letter step at or before it.
  step: Step;
  letterStep: Step | null;
}

// The 26 by 26 Vigenère table. The row band is the key letter, the column band is the input letter,
// and the intersection shows the output letter. One tab stop; arrow keys move a local focus cell.
export function TabulaRecta({ step, letterStep }: TabulaRectaProps) {
  const reading = readLetter(letterStep);
  const idBase = useId();
  // The focused cell belongs to the step it was set on. Any step change returns the table to following
  // the step, so the readout never describes a cell the step does not use.
  const [focusState, setFocusState] = useState<{
    row: number;
    col: number;
    step: Step;
  } | null>(null);
  const focus =
    focusState !== null && focusState.step === step ? focusState : null;
  const shown =
    focus ??
    (reading === null ? null : { row: reading.keyValue, col: reading.inValue });
  const encrypting = reading?.encrypting ?? true;
  // A passed-through step shows the latest letter's values, and says so below.
  const showingLast = step !== letterStep && letterStep !== null;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    const move = moves[event.key];
    if (move === undefined) {
      return;
    }
    event.preventDefault();
    const start = shown ?? { row: 0, col: 0 };
    const row = Math.min(25, Math.max(0, start.row + move[0]));
    const col = Math.min(25, Math.max(0, start.col + move[1]));
    setFocusState({ row, col, step });
  }

  const activeId =
    shown === null ? undefined : `${idBase}-r${shown.row}-c${shown.col}`;
  const readout =
    shown === null
      ? "No letter processed yet."
      : tooltipFor(shown.row, shown.col, encrypting);

  return (
    <section className="tabula" aria-label="Tabula recta">
      <table
        // A grid role on a table: arrow keys move one cell through aria-activedescendant.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-to-interactive-role
        role="grid"
        aria-label="Tabula recta"
        aria-describedby={`${idBase}-readout`}
        aria-activedescendant={activeId}
        tabIndex={0}
        className="tabula__grid"
        onKeyDown={onKeyDown}
      >
        <thead>
          <tr>
            <td className="tabula__cell tabula__corner" aria-hidden="true" />
            {CELLS.map((col) => (
              <th
                key={`head-${col}`}
                scope="col"
                className={
                  shown !== null && shown.col === col
                    ? "tabula__cell tabula__head tabula__head--band-plain"
                    : "tabula__cell tabula__head"
                }
              >
                {LETTERS.charAt(col)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {CELLS.map((row) => (
            <tr key={`row-${row}`}>
              <th
                scope="row"
                className={
                  shown !== null && shown.row === row
                    ? "tabula__cell tabula__head tabula__head--band-key"
                    : "tabula__cell tabula__head"
                }
              >
                {LETTERS.charAt(row)}
              </th>
              {CELLS.map((col) => {
                const current =
                  shown !== null && shown.row === row && shown.col === col;
                const inBand =
                  shown !== null && (shown.row === row || shown.col === col);
                const classes = ["tabula__cell"];
                if (current) {
                  classes.push("tabula__cell--current");
                } else if (inBand) {
                  classes.push(
                    shown !== null && shown.row === row
                      ? "tabula__cell--band-key"
                      : "tabula__cell--band-plain",
                  );
                }
                return (
                  <td
                    key={`cell-${row}-${col}`}
                    id={`${idBase}-r${row}-c${col}`}
                    className={classes.join(" ")}
                    title={tooltipFor(row, col, encrypting)}
                  >
                    {LETTERS.charAt(tabulaValue(row, col, encrypting))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p id={`${idBase}-readout`} className="tabula__readout mono">
        {readout}
      </p>
      {showingLast ? (
        <p className="tabula__note label-muted">
          The table shows the last letter processed.
        </p>
      ) : null}
    </section>
  );
}
