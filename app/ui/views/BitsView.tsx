import "./bits.css";

// A rows-by-columns grid of single bits, shared by the avalanche view and, later, the AddRoundKey
// bit picture. It knows nothing about the cipher: the caller passes the values and the changed flags.
// It follows the BitsPane shape (rows, cols, order, cells) so a trace pane can be passed straight in.

export interface BitsViewProps {
  rows: number;
  cols: number;
  // How cells maps onto rows and columns, as in BitsPane. "row": index is row * cols + col, so
  // the cells read in bit order. "column": index is row + rows * col, as a cipher state is laid out.
  order?: "row" | "column";
  // rows * cols values. 1 and 0 are shown as text in the large size. null means not yet computed.
  cells: readonly (0 | 1 | null)[];
  // Optional changed flags, one per cell. When absent, a cell counts as changed when it is 1.
  changed?: readonly boolean[];
  // The accessible name of the grid, for example "Changed bits after round 2".
  label: string;
  // Large shows each value as text. Small shows only the fill and the outline, so the value is
  // carried by the numbers printed beside the grid.
  size?: "small" | "large";
}

const NOT_YET = "not yet computed";

// The accessible name of one bit. The index is the cell's position in cells, which is the bit's
// number in a flip. The changed state is named in words, so colour is not the only cue.
export function bitName(
  index: number,
  value: 0 | 1 | null,
  changed: boolean,
): string {
  if (value === null) {
    return `bit ${index}, ${NOT_YET}`;
  }
  return `bit ${index}, value ${value}, ${changed ? "changed" : "unchanged"}`;
}

export function BitsView({
  rows,
  cols,
  order = "row",
  cells,
  changed,
  label,
  size = "large",
}: BitsViewProps) {
  if (cells.length !== rows * cols) {
    throw new RangeError(
      `a ${rows} by ${cols} bit grid needs ${rows * cols} cells, found ${cells.length}`,
    );
  }
  if (changed !== undefined && changed.length !== cells.length) {
    throw new RangeError(
      `changed flags must match the ${cells.length} cells, found ${changed.length}`,
    );
  }

  const rowIndexes = Array.from({ length: rows }, (_, row) => row);
  const colIndexes = Array.from({ length: cols }, (_, col) => col);
  const indexOf = (row: number, col: number): number =>
    order === "row" ? row * cols + col : row + rows * col;

  return (
    <div
      role="grid"
      aria-readonly="true"
      aria-label={label}
      className={`bits-view bits-view--${size}`}
    >
      {rowIndexes.map((row) => (
        <div key={row} role="row" className="bits-view__row">
          {colIndexes.map((col) => {
            const index = indexOf(row, col);
            const value = cells[index];
            if (value === undefined) {
              throw new RangeError(`no bit at row ${row}, column ${col}`);
            }
            const isChanged = changed?.[index] ?? value === 1;
            // Changed bits take the fill. Unchanged bits keep only the dotted outline. A value not
            // yet computed is muted, so it reads as pending.
            const className =
              value === null
                ? "bits-view__cell bits-view__cell--pending"
                : isChanged
                  ? "bits-view__cell bits-view__cell--changed"
                  : "bits-view__cell bits-view__cell--unchanged";
            const text =
              size === "small" ? "" : value === null ? "\u00b7" : String(value);
            return (
              <div
                key={col}
                role="gridcell"
                className={className}
                aria-label={bitName(index, value, isChanged)}
              >
                {text}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
