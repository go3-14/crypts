import type {
  Adapters,
  BitsPane,
  CellId,
  GridPane,
  Pane,
  TapePane,
  Value,
  WordsPane,
} from "./types";

// The value of a tape cell as the step shows it. Undefined when the index is out of
// range, or at or beyond `filled` for an output tape that has not been produced yet.
export function tapeValue(pane: TapePane, index: number): Value | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= pane.cells.length) {
    return undefined;
  }
  if (pane.filled !== undefined && index >= pane.filled) {
    return undefined;
  }
  return pane.cells[index];
}

// The storage index of a grid cell. The order says how rows and columns are laid out
// in `cells`: row-major is row * cols + col, column-major is col * rows + row.
export function gridIndex(pane: GridPane, row: number, col: number): number {
  return pane.order === "row" ? row * pane.cols + col : col * pane.rows + row;
}

// The value of a word cell as the step shows it. Undefined when the index is out of
// range, or at or beyond `filled` for a words pane that has not been produced yet.
// A null cell is returned as null: the word exists but has no value yet.
export function wordValue(
  pane: WordsPane,
  index: number,
): number | null | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= pane.cells.length) {
    return undefined;
  }
  if (pane.filled !== undefined && index >= pane.filled) {
    return undefined;
  }
  return pane.cells[index];
}

function tapeCells(pane: TapePane): CellId[] {
  return pane.cells.map((_, index) => index);
}

function gridCells(pane: GridPane): CellId[] {
  return pane.cells.map((_, index) => index);
}

function wordsCells(pane: WordsPane): CellId[] {
  return pane.cells.map((_, index) => index);
}

function bitsCells(pane: BitsPane): CellId[] {
  return pane.cells.map((_, index) => index);
}

export const adapters: Adapters = {
  tape: {
    cells: tapeCells,
    read: (pane, cell) =>
      typeof cell === "number" ? tapeValue(pane, cell) : undefined,
  },
  grid: {
    cells: gridCells,
    read: (pane, cell) =>
      typeof cell === "number" && cell >= 0 && cell < pane.cells.length
        ? pane.cells[cell]
        : undefined,
  },
  words: {
    cells: wordsCells,
    read: (pane, cell) =>
      typeof cell === "number" ? wordValue(pane, cell) : undefined,
  },
  bits: {
    cells: bitsCells,
    read: (pane, cell) =>
      typeof cell === "number" && cell >= 0 && cell < pane.cells.length
        ? pane.cells[cell]
        : undefined,
  },
};

// Dispatch on the pane kind. The switch is exhaustive, so a new kind without a case
// fails to compile.
export function cellsOf(pane: Pane): CellId[] {
  switch (pane.kind) {
    case "tape":
      return adapters.tape.cells(pane);
    case "grid":
      return adapters.grid.cells(pane);
    case "words":
      return adapters.words.cells(pane);
    case "bits":
      return adapters.bits.cells(pane);
  }
}

export function readCell(pane: Pane, cell: CellId): Value | null | undefined {
  switch (pane.kind) {
    case "tape":
      return adapters.tape.read(pane, cell);
    case "grid":
      return adapters.grid.read(pane, cell);
    case "words":
      return adapters.words.read(pane, cell);
    case "bits":
      return adapters.bits.read(pane, cell);
  }
}
