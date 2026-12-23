import { useState } from "react";
import "../player/player.css";
import { useRovingGrid } from "./useRovingGrid";

// One byte of a state grid, as the page computes it from the step's before and after values.
export interface StateGridCell {
  // The byte, 0 to 255, or null when the step has not computed it yet.
  value: number | null;
  // True when this step changed the byte.
  changed: boolean;
  // True for a padding byte that is not part of the state.
  filler: boolean;
}

export interface StateGridProps {
  label: string;
  // Sixteen cells in column-major order: index is row + 4 * column.
  cells: readonly StateGridCell[];
  // The current cell as a flat index (row + 4 * column). When this is absent the grid keeps its
  // own current cell, starting at index 0.
  current?: number;
  onCurrentChange?: (index: number) => void;
  onActivate?: (index: number) => void;
  // Return true to consume Escape. A false return lets the event reach the player.
  onEscape?: () => boolean;
}

const SIDE = 4;
const INDEXES: readonly number[] = [0, 1, 2, 3];

function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

// The accessible name of one cell. Rows, columns and bytes are named by index, with a position
// counter, as D-35 sets ("Byte 0, 1 of 16"). The UI spec names with 1-based numbers, which D-35
// replaces. The parts that do not apply are left out.
export function cellName(
  row: number,
  col: number,
  cell: StateGridCell,
): string {
  const place = `row ${row}, ${row + 1} of ${SIDE}, column ${col}, ${col + 1} of ${SIDE}`;
  if (cell.value === null) {
    return `${place}, not yet computed`;
  }
  const hex = hexByte(cell.value);
  if (cell.filler) {
    return `${place}, filler byte, value ${hex}`;
  }
  const index = row + SIDE * col;
  const changed = cell.changed ? ", changed in this step" : "";
  return `${place}, byte ${index}, ${index + 1} of ${SIDE * SIDE}, value ${hex}${changed}`;
}

// A 4 by 4 grid of bytes on the shared roving-focus model (UI spec, Grid keyboard behaviour).
// The state styles of the tape cells are reused, so this needs no stylesheet of its own.
export function StateGrid({
  label,
  cells,
  current,
  onCurrentChange,
  onActivate,
  onEscape,
}: StateGridProps) {
  const [ownCurrent, setOwnCurrent] = useState(0);
  const flat = current ?? ownCurrent;
  const grid = useRovingGrid({
    rows: SIDE,
    cols: SIDE,
    current: { row: flat % SIDE, col: Math.floor(flat / SIDE) },
    onCurrentChange: (row, col) => {
      const index = row + SIDE * col;
      if (current === undefined) {
        setOwnCurrent(index);
      }
      onCurrentChange?.(index);
    },
    // Always supplied, so Enter and Space are handled here and do not scroll the page.
    onActivate: (row, col) => onActivate?.(row + SIDE * col),
    onEscape,
  });

  if (cells.length !== SIDE * SIDE) {
    throw new RangeError(
      `a state grid needs ${SIDE * SIDE} bytes, found ${cells.length}`,
    );
  }
  return (
    <div {...grid.frameProps} aria-label={label} className="state-grid">
      {INDEXES.map((row) => (
        <div key={row} role="row" className="tape__cells tape--state">
          {INDEXES.map((column) => {
            const cell = cells[row + SIDE * column];
            if (cell === undefined) {
              throw new RangeError(`no byte at row ${row}, column ${column}`);
            }
            return (
              <div
                key={column}
                {...grid.cellProps(row, column)}
                className="tape__cell"
                aria-label={cellName(row, column, cell)}
              >
                {cell.value === null ? "" : hexByte(cell.value)}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
