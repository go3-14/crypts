import { memo, type ReactNode } from "react";
import { tapeValue } from "../../trace/adapters";
import type { Role, TapePane } from "../../trace/types";
import { tapeCellText } from "../../trace/cellText";
import "../player/player.css";

const MARKER_PATHS: Record<Role, string | null> = {
  plain: null,
  key: "M6 0.5 L11.5 6 L6 11.5 L0.5 6 Z",
  cipher: "M6 1 L11.5 11 L0.5 11 Z",
  state: null,
  recovered:
    "M6 0.5 L7.5 4.3 L11.5 4.5 L8.4 7 L9.4 11.2 L6 8.9 L2.6 11.2 L3.6 7 L0.5 4.5 L4.5 4.3 Z",
};

// Each role has a distinct shape, so no two roles differ by colour alone.
export function Marker({ role }: { role: Role }) {
  const common = {
    viewBox: "0 0 12 12",
    className: "tape__marker",
    "aria-hidden": true,
  };
  if (role === "plain") {
    return (
      <svg {...common}>
        <circle cx="6" cy="6" r="5" fill="currentColor" />
      </svg>
    );
  }
  if (role === "state") {
    return (
      <svg {...common}>
        <rect
          x="1.5"
          y="1.5"
          width="9"
          height="9"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    );
  }
  const path = MARKER_PATHS[role];
  return (
    <svg {...common}>
      <path d={path ?? ""} fill="currentColor" />
    </svg>
  );
}

// Start indexes of key groups: a letter that begins a new group of groupEvery letters.
// Only letters count, so pass-through characters do not move the divider.
export function groupStarts(
  pane: TapePane,
  groupEvery: number | null,
): Set<number> {
  const starts = new Set<number>();
  if (groupEvery === null || groupEvery < 1) {
    return starts;
  }
  let letters = 0;
  for (let index = 0; index < pane.cells.length; index++) {
    const value = tapeValue(pane, index);
    if (value === undefined || value === "") {
      continue;
    }
    if (letters > 0 && letters % groupEvery === 0) {
      starts.add(index);
    }
    letters += 1;
  }
  return starts;
}

export interface TapeRowProps {
  pane: TapePane;
  // Cells start..end-1 of the pane are drawn in this row.
  start: number;
  end: number;
  // The cell the current step writes. Its column is outlined in every row.
  currentCell: number | null;
  groupStarts: ReadonlySet<number>;
  // Draws the accent bar above the current cell. Only the top row of the current column gets it.
  bar: boolean;
  onCellClick?: (index: number) => void;
}

// One row: a label with its marker, then the cells. Used by TapeView and TapeWindow.
function TapeRowView({
  pane,
  start,
  end,
  currentCell,
  groupStarts,
  bar,
  onCellClick,
}: TapeRowProps) {
  const renderCell = (index: number): ReactNode => {
    const value = tapeValue(pane, index);
    const isPending = value === undefined;
    const isUnused = value === "";
    const classes = [
      "tape__cell",
      isPending ? "tape__cell--pending" : "",
      isUnused ? "tape__cell--unused" : "",
      groupStarts.has(index) ? "tape__cell--group" : "",
      index === currentCell ? "tape__cell--current" : "",
      index === currentCell && bar ? "tape__cell--bar" : "",
    ].filter((name) => name !== "");
    let text = "";
    if (isPending) {
      text = "\u00B7";
    } else if (!isUnused && value !== undefined) {
      // The value in the pane's format (FORMAT.md). A string, such as a letter, is shown as it is.
      text = tapeCellText(value, pane.format);
    }
    return (
      // Pointer shortcut only: the tape is one tab stop, so keyboard users move with the arrows.
      // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
      <span
        key={index}
        className={classes.join(" ")}
        data-cell-index={index}
        title={isUnused ? "not used" : undefined}
        onClick={() => onCellClick?.(index)}
      >
        {text}
      </span>
    );
  };
  const cells = Array.from({ length: end - start }, (_, offset) =>
    renderCell(start + offset),
  );
  return (
    <div className={`tape__row tape--${pane.role}`} data-pane-id={pane.id}>
      <div className="tape__label">
        <Marker role={pane.role} />
        <span>{pane.label}</span>
      </div>
      <div className="tape__cells">{cells}</div>
    </div>
  );
}

// The cell of the current step that lies in this row, or null.
function currentInRow(props: TapeRowProps): number | null {
  const cell = props.currentCell;
  return cell !== null && cell >= props.start && cell < props.end ? cell : null;
}

// Two rows that draw the same thing are the same. A row draws its cells in [start, end): their values, their
// group starts and the current cell when it is in the row, plus the bar, the label, the role and the format.
// Panes are new objects on every step, so this compares values, not identity. A move therefore re-renders
// only the rows whose cells or marks changed, and not every line of the tape (F2). The click handler is
// compared by identity, and the player passes a stable one.
function sameRow(prev: TapeRowProps, next: TapeRowProps): boolean {
  if (prev.start !== next.start || prev.end !== next.end) return false;
  if (prev.bar !== next.bar || prev.onCellClick !== next.onCellClick) {
    return false;
  }
  if (
    prev.pane.id !== next.pane.id ||
    prev.pane.label !== next.pane.label ||
    prev.pane.role !== next.pane.role ||
    prev.pane.format !== next.pane.format
  ) {
    return false;
  }
  if (currentInRow(prev) !== currentInRow(next)) return false;
  for (let index = next.start; index < next.end; index++) {
    if (tapeValue(prev.pane, index) !== tapeValue(next.pane, index)) {
      return false;
    }
    if (prev.groupStarts.has(index) !== next.groupStarts.has(index)) {
      return false;
    }
  }
  return true;
}

export const TapeRow = memo(TapeRowView, sameRow);
