// The "Change one letter" picture for What it leaks. A block and its output, with one button that adds 13 to the
// first letter. The output letters that moved carry the changed cue and the word changed. The caption is computed
// from the key: an output letter moves only when its key entry for that letter, times the change, is not 0 mod 26.
import { useState } from "react";
import { StateGrid, type StateGridCell } from "../../../ui/views/StateGrid";
import "../../aes/ui/aes.css";
import type { HillKey } from "../../../engine/hill";
import { applyToBlock, indexesOf, letterOf, mod26 } from "./hillMath";
import "./ChangeOneLetter.css";

export interface ChangeOneLetterProps {
  // A 2 by 2 or 3 by 3 key of whole numbers from 0 to 25.
  matrix: HillKey;
  // The block as typed, with as many letters as the key has rows.
  block: string;
}

// The change the button makes: 13 added to the first letter of the block.
const CHANGE = 13;

export function ChangeOneLetter({ matrix, block }: ChangeOneLetterProps) {
  const [changed, setChanged] = useState(false);
  const size = matrix.length;
  const before = indexesOf(block);
  const after = changed
    ? before.map((value, i) => (i === 0 ? mod26(value + CHANGE) : value))
    : before;
  const outBefore = applyToBlock(matrix, before);
  const outAfter = applyToBlock(matrix, after);
  const moved = outBefore.map((value, i) => value !== outAfter[i]);

  // The caption describes the change itself, so it reads the same whether or not the button is pressed.
  const outChanged = applyToBlock(
    matrix,
    before.map((value, i) => (i === 0 ? mod26(value + CHANGE) : value)),
  );
  const movesInChange = outBefore.map((value, i) => value !== outChanged[i]);

  const blockCells: StateGridCell[] = after.map((value) => ({
    value,
    changed: false,
    filler: false,
  }));
  const resultCells: StateGridCell[] = outAfter.map((value, i) => ({
    value,
    changed: moved[i] === true,
    filler: false,
  }));

  // The computed caption. It names the first two output letters, and the reason when the second stays.
  const secondKey = matrix[1]?.[0] ?? 0;
  const firstWord =
    movesInChange[0] === true
      ? `moves from ${letterOf(outBefore[0] ?? 0)} to ${letterOf(outChanged[0] ?? 0)}`
      : `stays ${letterOf(outBefore[0] ?? 0)}`;
  const secondWord =
    movesInChange[1] === true
      ? `moves from ${letterOf(outBefore[1] ?? 0)} to ${letterOf(outChanged[1] ?? 0)}`
      : `stays ${letterOf(outBefore[1] ?? 0)}`;
  const reason =
    movesInChange[1] === true
      ? ""
      : `, because ${secondKey} times ${CHANGE} is ${secondKey * CHANGE}, which is 0 mod 26`;
  // The picture always uses the 2 by 2 working key, so its caption names two output letters. It says so.
  const caption = `Change one letter of the block. An output letter moves only if its key entry for that letter, times the change, is not 0 mod 26. In this example the first output letter ${firstWord}, and the second ${secondWord}${reason}. This picture uses the 2 by 2 working key.`;

  return (
    <section className="hill-change">
      <p className="hill-change__label">Change one letter</p>
      <div className="hill-change__grids">
        <div className="hill-change__column">
          <p className="hill-change__caption-label">Block</p>
          <StateGrid
            label="Block"
            cells={blockCells}
            rows={size}
            cols={1}
            role="plain"
            size={48}
            interactive={false}
            valueFormat="letter"
            noun="letter"
          />
        </div>
        <div className="hill-change__column">
          <p className="hill-change__caption-label">Result</p>
          <StateGrid
            label="Result"
            cells={resultCells}
            rows={size}
            cols={1}
            role="cipher"
            size={48}
            interactive={false}
            valueFormat="letter"
            noun="letter"
          />
        </div>
        <div className="hill-change__marks">
          {outAfter.map((_, i) => (
            <span key={i} className="hill-change__mark">
              {moved[i] === true ? "changed" : ""}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="hill-change__button"
        aria-pressed={changed}
        onClick={() => setChanged((value) => !value)}
      >
        Add 13 to the first letter
      </button>
      <p className="hill-change__caption">{caption}</p>
      <p className="hill-change__limits">
        This picture uses one key. Entries that are 0 mod 26 leave some output
        letters unchanged. The picture shows the spread, not the key.
      </p>
    </section>
  );
}
