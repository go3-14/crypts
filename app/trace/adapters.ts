import type {
  Adapters,
  BitsPane,
  CellId,
  CurvePane,
  CurvePoint,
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

// The distinct value of the point at infinity in a curve pane.
export const INFINITY_POINT = "infinity" as const;

// The label of one curve point: "(x,y)" in decimal, or "O" for infinity. Undefined for null,
// so a point not computed yet never shares a label with infinity (D-40). Coordinates are field
// elements, so they are never negative: a negative coordinate throws a RangeError.
export function pointLabel(point: CurvePoint): string | undefined {
  if (point === null) {
    return undefined;
  }
  if (point === INFINITY_POINT) {
    return "O";
  }
  if (point.x < 0n || point.y < 0n) {
    throw new RangeError(
      `a curve point coordinate must not be negative: (${point.x.toString()},${point.y.toString()})`,
    );
  }
  return `(${point.x.toString()},${point.y.toString()})`;
}

// The inverse of pointLabel for a label that pointLabel can produce. A coordinate is canonical
// decimal: "0" or a digit string with no leading zero, and no sign and no spaces. So "(05,3)" is
// refused, and "(0,3)" is accepted. Throws a RangeError for any other text.
export function parsePointLabel(label: string): Exclude<CurvePoint, null> {
  if (label === "O") {
    return INFINITY_POINT;
  }
  const match = /^\((0|[1-9][0-9]*),(0|[1-9][0-9]*)\)$/.exec(label);
  if (match === null || match[1] === undefined || match[2] === undefined) {
    throw new RangeError(`not a point label: ${label}`);
  }
  return { x: BigInt(match[1]), y: BigInt(match[2]) };
}

// The label of a curve cell as the step shows it. Undefined past the last point, and for a point
// not computed yet.
export function curveValue(pane: CurvePane, index: number): string | undefined {
  if (!Number.isInteger(index) || index < 0 || index >= pane.points.length) {
    return undefined;
  }
  const point = pane.points[index];
  return point === undefined ? undefined : pointLabel(point);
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

function curveCells(pane: CurvePane): CellId[] {
  return pane.points.map((_, index) => index);
}

export const adapters: Adapters = {
  tape: {
    cells: tapeCells,
    read: (pane, cell) => tapeValue(pane, cell),
  },
  grid: {
    cells: gridCells,
    read: (pane, cell) =>
      Number.isInteger(cell) && cell >= 0 && cell < pane.cells.length
        ? pane.cells[cell]
        : undefined,
  },
  words: {
    cells: wordsCells,
    read: (pane, cell) => wordValue(pane, cell),
  },
  bits: {
    cells: bitsCells,
    read: (pane, cell) =>
      Number.isInteger(cell) && cell >= 0 && cell < pane.cells.length
        ? pane.cells[cell]
        : undefined,
  },
  curve: {
    cells: curveCells,
    read: (pane, cell) => curveValue(pane, cell),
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
    case "curve":
      return adapters.curve.cells(pane);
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
    case "curve":
      return adapters.curve.read(pane, cell);
  }
}
