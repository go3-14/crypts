import { useLayoutEffect, useRef, type KeyboardEvent } from "react";

// The keyboard model for grids on the site: the AES state grids and the Vigenère tabula recta.
// It follows the UI spec "Grid keyboard behaviour" (D-25, PLAY-04) and the APG grid pattern.
// The hook owns the roving tab stop and the focus. Each component keeps its own markup, so this
// file imports nothing from the algorithms or the engine, and it reads no window or document at
// render time.

export interface RovingGridOptions {
  rows: number;
  cols: number;
  // The current cell. Out-of-range values are clamped, so a bad index never reaches a cell.
  current: { row: number; col: number };
  onCurrentChange: (row: number, col: number) => void;
  // Enter and Space. When this is given, the key is handled and its default is prevented, so
  // Space does not scroll the page. When it is absent, those keys are left alone.
  onActivate?: (row: number, col: number) => void;
  // Escape. Return true when the grid consumed the key (for example to clear a pin). Only then
  // is the event stopped, so a false return lets the event reach the player.
  onEscape?: () => boolean;
}

export interface RovingGridFrameProps {
  role: "grid";
  "aria-readonly": "true";
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

export interface RovingGridCellProps {
  role: "gridcell";
  // 0 for the current cell, -1 for every other cell, so Tab enters the grid once.
  tabIndex: 0 | -1;
  ref: (element: HTMLElement | null) => void;
}

export interface RovingGrid {
  frameProps: RovingGridFrameProps;
  cellProps: (row: number, col: number) => RovingGridCellProps;
}

function clamp(value: number, size: number): number {
  return Math.min(Math.max(value, 0), size - 1);
}

function keyOf(row: number, col: number): string {
  return `${row},${col}`;
}

// The roving grid for one component. It returns the frame's props and a function for each cell's
// props. Moves stop at the edges and never wrap.
export function useRovingGrid(options: RovingGridOptions): RovingGrid {
  const { rows, cols, current, onCurrentChange, onActivate, onEscape } =
    options;
  const row = clamp(current.row, rows);
  const col = clamp(current.col, cols);
  const elements = useRef(new Map<string, HTMLElement>());
  // Set only by a keyboard move. The layout effect then focuses the new current cell and clears
  // the flag, so no focus is taken on first render or when the step changes the current cell.
  const focusPending = useRef(false);

  useLayoutEffect(() => {
    if (!focusPending.current) {
      return;
    }
    focusPending.current = false;
    elements.current.get(keyOf(row, col))?.focus();
  });

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    let target: [number, number];
    switch (event.key) {
      case "ArrowLeft":
        target = [row, clamp(col - 1, cols)];
        break;
      case "ArrowRight":
        target = [row, clamp(col + 1, cols)];
        break;
      case "ArrowUp":
        target = [clamp(row - 1, rows), col];
        break;
      case "ArrowDown":
        target = [clamp(row + 1, rows), col];
        break;
      case "Home":
        target = event.ctrlKey ? [0, 0] : [row, 0];
        break;
      case "End":
        target = event.ctrlKey ? [rows - 1, cols - 1] : [row, cols - 1];
        break;
      case "Enter":
      case " ":
        if (onActivate !== undefined) {
          event.preventDefault();
          onActivate(row, col);
        }
        return;
      case "Escape":
        if (onEscape?.() === true) {
          event.preventDefault();
          event.stopPropagation();
        }
        return;
      default:
        return;
    }
    event.preventDefault();
    if (target[0] !== row || target[1] !== col) {
      focusPending.current = true;
      onCurrentChange(target[0], target[1]);
    }
  }

  function cellProps(cellRow: number, cellCol: number): RovingGridCellProps {
    const key = keyOf(cellRow, cellCol);
    return {
      role: "gridcell",
      tabIndex: cellRow === row && cellCol === col ? 0 : -1,
      ref: (element) => {
        if (element === null) {
          elements.current.delete(key);
        } else {
          elements.current.set(key, element);
        }
      },
    };
  }

  return {
    frameProps: {
      role: "grid",
      "aria-readonly": "true",
      onKeyDown,
    },
    cellProps,
  };
}
