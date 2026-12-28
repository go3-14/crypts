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
}

// One cell for each value, with no change marks: the picture shows the product, not a step.
function cell(value: number): StateGridCell {
  return { value, changed: false, filler: false };
}

// The key in column-major order, as StateGrid reads it: index is row + size times column.
function keyCells(matrix: HillKey): StateGridCell[] {
  const size = matrix.length;
  const cells: StateGridCell[] = Array.from({ length: size * size }, () =>
    cell(0),
  );
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) {
      cells[r + size * c] = cell(matrix[r]?.[c] ?? 0);
    }
  }
  return cells;
}

export function MatrixSteps({
  matrix,
  block,
  invalid = false,
}: MatrixStepsProps) {
  const size = matrix.length;
  const letters = indexesOf(block);
  // A key with no inverse gives no output, so the result, the steps and the result line are left out.
  const output = invalid ? [] : applyToBlock(matrix, letters);
  const rows = invalid ? [] : outputRows(matrix, letters);
  const blockText = block.toUpperCase();
  const outputText = output.map(letterOf).join("");

  return (
    <div className="hill-steps">
      <div className="hill-steps__grids">
        <div
          className={
            invalid
              ? "hill-steps__frame hill-steps__frame--invalid"
              : "hill-steps__frame"
          }
        >
          <StateGrid
            label={`Key matrix, ${size} by ${size}`}
            cells={keyCells(matrix)}
            rows={size}
            cols={size}
            role="key"
            size={48}
            interactive={false}
            valueFormat="decimal"
            noun="entry"
          />
        </div>
        <div className="hill-steps__column">
          <p className="hill-steps__label">Block</p>
          <StateGrid
            label="Block"
            cells={letters.map(cell)}
            rows={size}
            cols={1}
            role="plain"
            size={48}
            interactive={false}
            valueFormat="letter"
            noun="letter"
          />
        </div>
        {invalid ? null : (
          <div className="hill-steps__column">
            <p className="hill-steps__label">Result</p>
            <StateGrid
              label="Result"
              cells={output.map(cell)}
              rows={size}
              cols={1}
              role="cipher"
              size={48}
              interactive={false}
              valueFormat="letter"
              noun="letter"
            />
          </div>
        )}
      </div>
      <ol className="hill-steps__list">
        {rows.map((row, r) => {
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
      {invalid ? null : (
        <p className="hill-steps__result">{`${blockText} becomes ${outputText}.`}</p>
      )}
    </div>
  );
}
