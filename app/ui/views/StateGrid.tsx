import {
  useState,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { useRovingGrid } from "./useRovingGrid";

// The data role of a grid (UI spec, Data roles in AES). The role sets the tint, border and marker of
// its cells in aes.css, so no role depends on colour alone. "state" is the intermediate role.
export type StateGridRole = "plain" | "key" | "cipher" | "state" | "recovered";

// The marker shape of each role, as a text glyph, so the role reads without colour.
export const ROLE_MARKER: Readonly<Record<StateGridRole, string>> = {
  plain: "\u25cf",
  key: "\u25c6",
  cipher: "\u25b2",
  state: "\u25a1",
  recovered: "\u2605",
};

// One byte of a state grid, as the page computes it from the step's before and after values.
export interface StateGridCell {
  // The byte, 0 to 255, or null when the step has not computed it yet.
  value: number | null;
  // True when this step changed the byte.
  changed: boolean;
  // True for a padding byte that is not part of the state.
  filler: boolean;
  // Words shown under the value, such as input, result, from, to or wraps. Each one is a text cue.
  tags?: readonly string[];
  // Bold solid outline: the example byte, or the source or target of an operation.
  marked?: boolean;
  // Dashed outline, for a byte that wraps round in ShiftRows.
  wraps?: boolean;
}

// The part of a cell that an operation picture adds to the byte. It is set by the caller and never
// read from the learner's text.
export interface CellNote {
  tags?: readonly string[];
  marked?: boolean;
  wraps?: boolean;
}

// Pointer and focus reports from an interactive grid, for the dependency highlight (PLAY-04). The grid
// reads the cell from its data-index, so the caller gets a flat index and never a DOM node.
export interface GridPointerHandlers {
  // The cell under the pointer, or null when the pointer is over no cell of the grid.
  onHover?: (index: number | null) => void;
  // The cell that now has focus, or null when focus leaves the grid.
  onFocusCell?: (index: number | null) => void;
  // A click on a cell. A tap on touch is a click too.
  onPick?: (index: number) => void;
}

export interface StateGridProps {
  // The accessible name of the grid, for example "State after SubBytes, round 1, 4 by 4".
  label: string;
  // The cells in column-major order: index is row + rows * column. There are rows times cols of them.
  cells: readonly StateGridCell[];
  // Rows and columns of the grid. Both default to 4, the AES state, so the AES callers need no change.
  rows?: number;
  cols?: number;
  // The data role. It sets the tint, border and marker of the cells. Defaults to the intermediate role.
  role?: StateGridRole;
  // Cell side in pixels. The frame is 4 cells, three 4px gaps and 8px padding on each side.
  size?: 48 | 56;
  // Byte mode: the current byte, drawn with a 2px accent outline inside the cell.
  byteOutline?: number | null;
  // Cells that could affect the shown byte (dependency highlight), drawn with a dashed outline.
  couldAffect?: readonly number[];
  // The pinned cell. It has the could-affect outline and the word pinned.
  pinned?: number | null;
  // Show each cell's byte index in small text.
  showIndex?: boolean;
  // Show "Col 0" to "Col 3" above the grid and "Row 0" to "Row 3" beside it.
  axisLabels?: boolean;
  // A grid with keys and focus. Defaults to true. A picture passes false: it then takes no tab stop,
  // handles no keys and shows no pointer cue.
  interactive?: boolean;
  // The current cell as a flat index (row + rows * column). When this is absent the grid keeps its
  // own current cell, starting at index 0. Used only when interactive.
  current?: number;
  onCurrentChange?: (index: number) => void;
  onActivate?: (index: number) => void;
  // Return true to consume Escape. A false return lets the event reach the player.
  onEscape?: () => boolean;
  // Hover, focus and click reports for the dependency highlight. Used only when interactive.
  pointer?: GridPointerHandlers;
  // The accessible name of a cell, for a grid whose cells need their own words (the Playfair square). Absent,
  // cellName applies, so the AES grids are unchanged.
  nameCell?: (
    row: number,
    column: number,
    index: number,
    cell: StateGridCell,
  ) => string;
  // How a value is written in its cell: two hex digits for bytes (the default), or plain decimal for a
  // matrix of whole numbers such as a Hill key.
  valueFormat?: ValueFormat;
  // The word for a cell in its accessible name and in the current-cell cue. "byte" by default.
  noun?: string;
}

// The size of the AES state grid, used when a caller gives no rows or cols.
const DEFAULT_SIZE = 4;

// The indexes 0 up to count minus 1, in order, for drawing each row and column.
function indexesUpTo(count: number): readonly number[] {
  return Array.from({ length: count }, (_, index) => index);
}

// A grid size is a whole number of at least 1.
function isGridSize(value: number): boolean {
  return Number.isInteger(value) && value >= 1;
}

// The flat index of the cell an event came from, or null when it came from outside any cell.
function cellIndexOf(target: EventTarget | null): number | null {
  if (!(target instanceof Element)) {
    return null;
  }
  const cell = target.closest(".state-grid__cell");
  if (cell === null) {
    return null;
  }
  const value = Number(cell.getAttribute("data-index"));
  return Number.isInteger(value) ? value : null;
}

function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

// How a value is written: two hex digits, plain decimal, or a capital letter for 0 to 25 (A equal 0).
export type ValueFormat = "hex" | "decimal" | "letter";

// The text of one value.
function formatValue(value: number, format: ValueFormat): string {
  if (format === "decimal") return String(value);
  if (format === "letter") return String.fromCharCode(65 + value);
  return hexByte(value);
}

// The word and the value format of a grid's cells. The AES grids keep the defaults.
export interface CellText {
  noun: string;
  format: ValueFormat;
}

const BYTE_TEXT: CellText = { noun: "byte", format: "hex" };

// The cues that apply to one cell, for its accessible name.
export interface CellCues {
  byteOutline?: boolean;
  couldAffect?: boolean;
  pinned?: boolean;
}

// The accessible name of one cell. The byte is named by its index, with its row and column, as D-35
// sets. Each cue adds its word, so the state is never shown by colour alone. The parts that do not
// apply are left out. Example: "byte 4, row 0, column 1, value 13, changed in this step".
export function cellName(
  row: number,
  col: number,
  cell: StateGridCell,
  cues: CellCues = {},
  shape: { rows: number; cols: number } = {
    rows: DEFAULT_SIZE,
    cols: DEFAULT_SIZE,
  },
  text: CellText = BYTE_TEXT,
): string {
  const index = row + shape.rows * col;
  const parts = [`${text.noun} ${index}, row ${row}, column ${col}`];
  if (cell.value === null) {
    parts.push("not yet computed");
  } else if (cell.filler) {
    parts.push("filler", `value ${formatValue(cell.value, text.format)}`);
  } else {
    parts.push(`value ${formatValue(cell.value, text.format)}`);
  }
  if (cell.changed) {
    parts.push("changed in this step");
  }
  if (cues.byteOutline === true) {
    parts.push(
      `current ${text.noun}, ${index + 1} of ${shape.rows * shape.cols}`,
    );
  }
  if (cues.couldAffect === true) {
    parts.push("could affect");
  }
  if (cues.pinned === true) {
    parts.push("pinned");
  }
  return parts.join(", ");
}

// The text inside a cell: the value, or a middle dot when the byte is not produced yet.
function valueText(cell: StateGridCell, format: ValueFormat): string {
  return cell.value === null ? "\u00b7" : formatValue(cell.value, format);
}

// A grid of bytes, 4 by 4 unless rows and cols say otherwise. Interactive grids use the shared roving-focus
// model (UI spec, Grid keyboard behaviour): one tab stop, arrow keys, Home and End, and Enter and Space
// through onActivate. A picture that is not interactive is read-only: no cell takes focus and no key is handled.
export function StateGrid({
  label,
  cells,
  rows = DEFAULT_SIZE,
  cols = DEFAULT_SIZE,
  role = "state",
  size = 56,
  byteOutline = null,
  couldAffect = [],
  pinned = null,
  showIndex = false,
  axisLabels = false,
  interactive = true,
  current,
  onCurrentChange,
  onActivate,
  onEscape,
  pointer,
  nameCell,
  valueFormat = "hex",
  noun = "byte",
}: StateGridProps) {
  const [ownCurrent, setOwnCurrent] = useState(0);
  const flat = current ?? ownCurrent;
  const grid = useRovingGrid({
    rows,
    cols,
    current: { row: flat % rows, col: Math.floor(flat / rows) },
    onCurrentChange: (row, col) => {
      const index = row + rows * col;
      if (current === undefined) {
        setOwnCurrent(index);
      }
      onCurrentChange?.(index);
    },
    // Always supplied, so Enter and Space are handled here and do not scroll the page.
    onActivate: (row, col) => onActivate?.(row + rows * col),
    onEscape,
  });

  if (!isGridSize(rows) || !isGridSize(cols)) {
    throw new RangeError(
      `a state grid needs whole rows and columns of at least 1, found ${rows} by ${cols}`,
    );
  }
  if (cells.length !== rows * cols) {
    throw new RangeError(
      `a state grid needs ${rows * cols} bytes, found ${cells.length}`,
    );
  }
  const rowIndexes = indexesUpTo(rows);
  const columnIndexes = indexesUpTo(cols);
  // The AES grids keep their 4 by 4 column template in aes.css. Any other size sets it here, with the
  // axis column first when the axis labels are shown.
  const columnsStyle =
    cols === DEFAULT_SIZE
      ? undefined
      : ({
          "--state-cols": `${axisLabels ? "40px " : ""}repeat(${cols}, var(--state-cell))`,
        } as CSSProperties);

  const frameProps = interactive
    ? grid.frameProps
    : { role: "grid" as const, "aria-readonly": "true" as const };
  // The handlers sit on the grid frame, which already handles keys, so a click or pointer report does
  // not need a second interaction model. Each handler reads the cell from the event target.
  const pointerProps =
    interactive && pointer !== undefined
      ? {
          onPointerOver: (event: PointerEvent<HTMLDivElement>) =>
            pointer.onHover?.(cellIndexOf(event.target)),
          onPointerLeave: () => pointer.onHover?.(null),
          onFocus: (event: FocusEvent<HTMLDivElement>) =>
            pointer.onFocusCell?.(cellIndexOf(event.target)),
          onBlur: (event: FocusEvent<HTMLDivElement>) => {
            if (!event.currentTarget.contains(event.relatedTarget)) {
              pointer.onFocusCell?.(null);
            }
          },
          onClick: (event: MouseEvent<HTMLDivElement>) => {
            const index = cellIndexOf(event.target);
            if (index !== null) {
              pointer.onPick?.(index);
            }
          },
        }
      : {};
  const couldSet = new Set(couldAffect);
  const classes = [
    "state-grid",
    `state-grid--${role}`,
    `state-grid--${size}`,
    interactive ? "state-grid--interactive" : "state-grid--picture",
    axisLabels ? "state-grid--axes" : "",
  ].filter((name) => name !== "");

  return (
    <div
      {...frameProps}
      {...pointerProps}
      aria-label={label}
      className={classes.join(" ")}
      style={columnsStyle}
    >
      {axisLabels ? (
        <div className="state-grid__row state-grid__row--head">
          <span className="state-grid__axis" aria-hidden="true" />
          {columnIndexes.map((column) => (
            <span
              key={column}
              className="state-grid__axis-label"
              aria-hidden="true"
            >
              {`Col ${column}`}
            </span>
          ))}
        </div>
      ) : null}
      {rowIndexes.map((row) => (
        <div key={row} role="row" className="state-grid__row">
          {axisLabels ? (
            <span className="state-grid__axis" aria-hidden="true">
              {`Row ${row}`}
            </span>
          ) : null}
          {columnIndexes.map((column) => {
            const index = row + rows * column;
            const cell = cells[index];
            if (cell === undefined) {
              throw new RangeError(`no byte at row ${row}, column ${column}`);
            }
            const isByteOutline = byteOutline === index;
            const isPinned = pinned === index;
            const isCouldAffect = couldSet.has(index) || isPinned;
            const cellClasses = ["state-grid__cell"];
            if (cell.value === null)
              cellClasses.push("state-grid__cell--pending");
            if (cell.filler) cellClasses.push("state-grid__cell--filler");
            if (cell.changed) cellClasses.push("state-grid__cell--changed");
            if (cell.marked === true)
              cellClasses.push("state-grid__cell--marked");
            if (cell.wraps === true)
              cellClasses.push("state-grid__cell--wraps");
            if (isByteOutline) cellClasses.push("state-grid__cell--byte");
            if (isCouldAffect) cellClasses.push("state-grid__cell--could");
            if (isPinned) cellClasses.push("state-grid__cell--pinned");
            const cellProps = interactive
              ? grid.cellProps(row, column)
              : { role: "gridcell" as const };
            return (
              <div
                key={column}
                {...cellProps}
                className={cellClasses.join(" ")}
                aria-label={
                  nameCell
                    ? nameCell(row, column, index, cell)
                    : cellName(
                        row,
                        column,
                        cell,
                        {
                          byteOutline: isByteOutline,
                          couldAffect: isCouldAffect && !isPinned,
                          pinned: isPinned,
                        },
                        { rows, cols },
                        { noun, format: valueFormat },
                      )
                }
                data-index={index}
                data-changed={cell.changed ? "true" : "false"}
                data-marked={cell.marked === true ? "true" : "false"}
                data-wraps={cell.wraps === true ? "true" : "false"}
                data-byte-outline={isByteOutline ? "true" : "false"}
                data-could-affect={isCouldAffect ? "true" : "false"}
                data-pinned={isPinned ? "true" : "false"}
              >
                {showIndex ? (
                  <span className="state-grid__index" aria-hidden="true">
                    {index}
                  </span>
                ) : null}
                <span className="state-grid__value">
                  {valueText(cell, valueFormat)}
                </span>
                {(cell.tags ?? []).map((tag) => (
                  <span
                    key={tag}
                    className="state-grid__tag"
                    aria-hidden="true"
                  >
                    {tag}
                  </span>
                ))}
                {isPinned ? (
                  <span
                    className="state-grid__tag state-grid__tag--pinned"
                    aria-hidden="true"
                  >
                    pinned
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
