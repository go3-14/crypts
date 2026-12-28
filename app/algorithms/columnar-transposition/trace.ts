// The columnar encrypt trace on the frozen envelope (app/trace/FORMAT.md). The letters are written into a grid
// row by row under the keyword, one step per letter, and then the columns are read in the keyword's order, one
// step per output letter. The grid is one grid pane with the keyword width as its columns. The output is one
// tape pane whose cells fill in column order, and each output cell links to the grid cell it came from.
//
// Only letters move. Other characters are removed by lettersOf, and no filler letter is added. The trace shows
// at most PLAYER_CHAR_LIMIT letters, as the affine and Caesar traces do.
import {
  columnarEncrypt,
  columnarOrderFromKeyword,
} from "../../engine/columnar";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { lettersOf } from "../../engine/vigenere";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { COLUMNAR_LISTING_ID } from "./listing";

const EMPTY_NOTE =
  "Enter text to make a grid. Only letters are written into the grid, row by row, under the keyword. Other characters are removed.";

// Every listing line a letter-writing step executes, in order.
const WRITE_RAN: readonly string[] = ["loop-write", "write"];
// Every listing line a letter-reading step executes, in order.
const READ_RAN: readonly string[] = ["loop-read", "read", "emit"];

// The grid cell index (row-major, row by row) of each output letter, in the order the output is read.
// Columns come in keyword order, and within a column the rows run from top to bottom.
function readOrder(
  count: number,
  width: number,
  order: readonly number[],
): number[] {
  const indexes: number[] = [];
  for (const column of order) {
    for (let k = column; k < count; k += width) {
      indexes.push(k);
    }
  }
  return indexes;
}

// The encrypt trace for a text and a keyword. Throws a ColumnarError for a keyword the engine refuses, before
// any step is built.
export function buildColumnarTrace(text: string, keyword: string): Trace {
  const order = columnarOrderFromKeyword(keyword);
  const width = order.length;
  const letters = lettersOf(text).slice(0, PLAYER_CHAR_LIMIT);
  const count = letters.length;
  // A trace needs at least one row, so an empty text still has a grid. Its cells are all empty.
  const rows = Math.max(1, Math.ceil(count / width));
  const keywordLetters = lettersOf(keyword).split("");

  const inCells: string[] = letters.split("");
  const reads = readOrder(count, width, order);
  const outCells: string[] = reads.map((k) => letters.charAt(k));

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  if (outCells.join("") !== columnarEncrypt(letters, keyword)) {
    throw new Error("columnar trace diverges from engine");
  }

  const gridCells = (written: number): (string | null)[] =>
    Array.from({ length: rows * width }, (_, k) =>
      k < written ? letters.charAt(k) : null,
    );

  const panes = (written: number, emitted: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: "Plaintext",
      role: "plain",
      format: "char",
      cells: inCells,
    },
    {
      kind: "grid",
      id: "grid",
      label: "Grid, written by rows",
      role: "state",
      format: "char",
      rows,
      cols: width,
      order: "row",
      cells: gridCells(written),
      colLabels: keywordLetters,
    },
    {
      kind: "tape",
      id: "out",
      label: "Ciphertext, read by columns",
      role: "cipher",
      format: "char",
      cells: outCells,
      filled: emitted,
    },
  ];

  const steps: Step[] = [
    {
      id: "enc/start",
      line: { listing: COLUMNAR_LISTING_ID, id: "order" },
      ran: ["order"],
      panes: panes(0, 0),
      marks: [],
      links: [],
      note:
        count === 0
          ? EMPTY_NOTE
          : `Step 0: the keyword ${keywordLetters.join("")} has ${width} letters, so the grid has ${width} columns. The columns are read in the order ${order.map((c) => c + 1).join(", ")}. No letter has been written yet.`,
    },
  ];

  for (let p = 1; p <= count; p += 1) {
    const k = p - 1;
    const row = Math.floor(k / width) + 1;
    const column = (k % width) + 1;
    const letter = letters.charAt(k);
    const inCell: CellRef = { pane: "in", cell: k };
    const gridCell: CellRef = { pane: "grid", cell: k };
    const marks: Mark[] = [
      { ref: inCell, mark: "read" },
      { ref: gridCell, mark: "write" },
    ];
    const links: Link[] = [
      {
        to: gridCell,
        from: [inCell],
        worked: `row ${row}, column ${column}`,
      },
    ];
    steps.push({
      id: `enc/w${p}`,
      line: { listing: COLUMNAR_LISTING_ID, id: "write" },
      ran: WRITE_RAN,
      panes: panes(p, 0),
      marks,
      links,
      note: `${letter} is plaintext letter ${p} of ${count}. It goes into row ${row}, column ${column} of the grid.${p === count ? " Done. Every letter is written, so the columns can be read." : ""}`,
    });
  }

  for (let j = 1; j <= count; j += 1) {
    const k = reads[j - 1] ?? 0;
    const row = Math.floor(k / width) + 1;
    const column = (k % width) + 1;
    const letter = letters.charAt(k);
    const gridCell: CellRef = { pane: "grid", cell: k };
    const outCell: CellRef = { pane: "out", cell: j - 1 };
    const marks: Mark[] = [
      { ref: gridCell, mark: "read" },
      { ref: outCell, mark: "write" },
    ];
    const links: Link[] = [
      {
        to: outCell,
        from: [gridCell],
        worked: `row ${row}, column ${column}`,
      },
    ];
    steps.push({
      id: `enc/o${j}`,
      line: { listing: COLUMNAR_LISTING_ID, id: "emit" },
      ran: READ_RAN,
      panes: panes(count, j),
      marks,
      links,
      note: `Column ${column} was read next in the keyword order. Its letter in row ${row} is ${letter}, which is output letter ${j} of ${count}.${j === count ? " Done. The last letter has been output." : ""}`,
    });
  }

  return arrayTrace(steps, [
    {
      id: "enc",
      title: "Encrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
