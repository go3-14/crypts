import "../player/player.css";

export interface StateGridProps {
  label: string;
  // Sixteen bytes in column-major order: index is row + 4 * column.
  cells: readonly number[];
}

const SIDE = 4;
const INDEXES: readonly number[] = [0, 1, 2, 3];

function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

// A plain 4 by 4 grid of bytes. Rows are drawn in display order, and each cell is named by its
// row, its column and its value. The state styles of the tape cells are reused, so this needs no
// stylesheet of its own. Keyboard movement between cells is added later.
export function StateGrid({ label, cells }: StateGridProps) {
  if (cells.length !== SIDE * SIDE) {
    throw new RangeError(
      `a state grid needs ${SIDE * SIDE} bytes, found ${cells.length}`,
    );
  }
  return (
    <div role="grid" aria-label={label} className="state-grid">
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
                role="gridcell"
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
