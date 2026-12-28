// The Hill matrix picture: the key in key cells, the block as a column labelled Block, the result as a column
// labelled Result, and one step line with its formula for each output letter (How it works, items 2 to 4).
// The key is a picture, so its cells take no focus. The page sets `invalid` for a key with no inverse, which
// draws the danger border on the frame.
import { Tex } from "../../../ui/Tex";
import { StateGrid, type StateGridCell } from "../../../ui/views/StateGrid";
import "../../aes/ui/aes.css";
import type { HillKey } from "../../../engine/hill";
import {
  MULTIPLY_SIGN,
  applyToBlock,
  indexesOf,
  letterOf,
  outputRows,
} from "./hillMath";
import "./MatrixSteps.css";

export interface MatrixStepsProps {
  // A 2 by 2 or a 3 by 3 key of whole numbers from 0 to 25.
  matrix: HillKey;
  // The block as typed, with as many letters as the key has rows.
  block: string;
  // True when the key has no inverse. The frame then shows the danger border.
  invalid?: boolean;
  // How many letters of the result are written. Absent, the whole result shows (the static picture).
  filled?: number;
  // The row the step computes: its key row, the block and its line of arithmetic are marked. Null at the start,
  // where no row shows. Absent, every row shows (the static picture).
  activeRow?: number | null;
}

// One cell for each value. The flags are set only by the step picture: changed marks the letter just written,
// marked outlines the cells the active row uses.
function cell(value: number, marked = false): StateGridCell {
  return { value, changed: false, filler: false, marked };
}

// The key in column-major order, as StateGrid reads it: index is row + size times column. The cells of the active
// row are marked.
function keyCells(matrix: HillKey, activeRow: number | null): StateGridCell[] {
  const size = matrix.length;
  const cells: StateGridCell[] = Array.from({ length: size * size }, () =>
    cell(0),
  );
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      cells[r + size * c] = cell(matrix[r]?.[c] ?? 0, r === activeRow);
    }
  }
  return cells;
}

// A result cell: written letters show, and the letter written by this step is marked as changed.
function resultCells(
  output: readonly number[],
  filled: number,
  changedIndex: number | null,
): StateGridCell[] {
  // A letter not yet written has no value, so the grid shows a dot until the step writes it.
  return output.map((value, i) => ({
    value: i < filled ? value : null,
    changed: i === changedIndex,
    filler: i >= filled,
  }));
}

export function MatrixSteps({
  matrix,
  block,
  invalid = false,
  filled,
  activeRow,
}: MatrixStepsProps) {
  const size = matrix.length;
  const letters = indexesOf(block);
  // A key with no inverse gives no output, so the result, the steps and the result line are left out.
  const output = invalid ? [] : applyToBlock(matrix, letters);
  const allRows = invalid ? [] : outputRows(matrix, letters);
  // The rows that show: every row for the static picture, the active row for a step, none at the start.
  const rows = allRows
    .map((row, index) => ({ row, index }))
    .filter(({ index }) => activeRow === undefined || index === activeRow);
  const written = filled ?? output.length;
  const complete = written >= output.length;
  const blockText = block.toUpperCase();
  const outputText = output.map(letterOf).join("");
  const changedIndex =
    activeRow === undefined || activeRow === null ? null : written - 1;

  return (
    <div className="hill-steps">
      <div className="hill-steps__grids">
        <div className="hill-steps__column">
          <p className="hill-steps__label">Key</p>
          <div
            className={
              invalid
                ? "hill-steps__frame hill-steps__frame--invalid"
                : "hill-steps__frame"
            }
          >
            <StateGrid
              label={`Key matrix, ${size} by ${size}`}
              cells={keyCells(matrix, activeRow ?? null)}
              rows={size}
              cols={size}
              role="key"
              size={48}
              interactive={false}
              valueFormat="decimal"
              noun="entry"
            />
          </div>
        </div>
        <div className="hill-steps__column">
          <p className="hill-steps__label">Block</p>
          <div className="hill-steps__frame">
            <StateGrid
              label="Block"
              cells={letters.map((value) =>
                cell(value, activeRow !== null && activeRow !== undefined),
              )}
              rows={size}
              cols={1}
              role="plain"
              size={48}
              interactive={false}
              valueFormat="letter"
              noun="letter"
            />
          </div>
        </div>
        {invalid ? null : (
          <div className="hill-steps__column">
            <p className="hill-steps__label">Result</p>
            <div className="hill-steps__frame">
              <StateGrid
                label="Result"
                cells={resultCells(output, written, changedIndex)}
                rows={size}
                cols={1}
                role="cipher"
                size={48}
                interactive={false}
                valueFormat="letter"
                noun="letter"
              />
            </div>
          </div>
        )}
      </div>
      <ol className="hill-steps__list">
        {rows.map(({ row, index: r }) => {
          const terms = row.terms
            .map((t) => `${t.k} ${MULTIPLY_SIGN} ${t.p}`)
            .join(" + ");
          const texTerms = row.terms
            .map((t) => `${t.k} \\times ${t.p}`)
            .join(" + ");
          return (
            <li key={r} className="hill-steps__row">
              <p className="hill-steps__sentence">
                {`Row ${r + 1}: ${terms} = ${row.sum}, and ${row.sum} mod 26 = ${row.value}, which is ${row.letter}.`}
              </p>
              <Tex
                math={`\\mathbf{c}_{${r + 1}} = ${texTerms} = ${row.sum} \\equiv ${row.value} \\pmod{26}`}
              />
            </li>
          );
        })}
      </ol>
      {invalid || !complete ? null : (
        <p className="hill-steps__result">{`${blockText} becomes ${outputText}.`}</p>
      )}
    </div>
  );
}
