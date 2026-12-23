import { useState } from "react";
import "../player/player.css";
import { useRovingGrid } from "./useRovingGrid";

export interface StateGridProps {
  label: string;
  // Sixteen bytes in column-major order: index is row + 4 * column.
  cells: readonly number[];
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

// A 4 by 4 grid of bytes on the shared roving-focus model (UI spec, Grid keyboard behaviour).
// Rows are drawn in display order, and each cell is named by its row, its column and its value.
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
            const value = cells[row + SIDE * column];
            if (value === undefined) {
              throw new RangeError(`no byte at row ${row}, column ${column}`);
            }
            const hex = hexByte(value);
            return (
              <div
                key={column}
                {...grid.cellProps(row, column)}
                className="tape__cell"
                aria-label={`Row ${row}, column ${column}, value ${hex}`}
              >
                {hex}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
