import { wordValue } from "../../trace/adapters";
import type { WordsPane } from "../../trace/types";
import "./words.css";

// The shared words view. It draws the cells of a WordsPane (for example the AES key schedule) as
// an ordered list, one item per cell. It knows nothing about the cipher: the caller passes the pane
// and, when a subset is in use, the indexes of the highlighted cells.

export interface WordsViewProps {
  pane: WordsPane;
  // Indexes of cells in use now, for example the words of the round key in use. The highlight is
  // carried by an outline and by the text "in use", so colour is not the only cue.
  highlight?: readonly number[];
  // The accessible name of the list, for example "Key schedule words".
  label: string;
  // The word number of the first cell, so a group of words shows its place in the whole list (for
  // example 4 for the words of round key 1). Highlight indexes count cells from 0 in this pane.
  firstIndex?: number;
}

const NOT_YET = "not yet computed";
const IN_USE = "in use";

// A 32-bit word as eight hex digits. Values outside the unsigned 32-bit range are a contract error,
// so they throw rather than show a wrong word.
export function wordHex(value: number): string {
  if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
    throw new RangeError(
      `a word must be an unsigned 32-bit integer, found ${value}`,
    );
  }
  return value.toString(16).padStart(8, "0");
}

export function WordsView({
  pane,
  highlight = [],
  label,
  firstIndex = 0,
}: WordsViewProps) {
  if (pane.format !== "hex") {
    throw new RangeError(
      `the words view shows hex words, found format ${pane.format}`,
    );
  }
  const inUse = new Set(highlight);

  return (
    <ol className="words-view" aria-label={label}>
      {pane.cells.map((_, index) => {
        // The value the step shows: undefined past `filled` (not produced yet), null for a word with
        // no value yet, and the word otherwise. Both undefined and null read as not yet computed.
        const value = wordValue(pane, index);
        const pending = value === null || value === undefined;
        const isInUse = inUse.has(index);
        const itemClass = [
          "words-view__item",
          pending ? "words-view__item--pending" : "",
          isInUse ? "words-view__item--in-use" : "",
        ]
          .filter((name) => name !== "")
          .join(" ");
        return (
          <li key={index} className={itemClass}>
            <span className="words-view__index">{firstIndex + index}</span>
            <span className="words-view__value">
              {value === null || value === undefined ? NOT_YET : wordHex(value)}
            </span>
            {isInUse ? (
              <span className="words-view__mark">{IN_USE}</span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
