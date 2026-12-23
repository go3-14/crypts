import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { StateGrid, type StateGridCell } from "../../../app/ui/views/StateGrid";
import {
  PlayerProvider,
  usePlayer,
} from "../../../app/ui/player/PlayerProvider";

// Sixteen distinct bytes, column-major: index is row + 4 * column.
const CELLS: readonly StateGridCell[] = Array.from({ length: 16 }, (_, i) => ({
  value: i * 17,
  changed: false,
  filler: false,
}));

// The grid cells in document order: row by row, so cell (row, col) is at row * 4 + col.
function gridCells(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[role="gridcell"]'),
  );
}

function cellAt(row: number, col: number): HTMLElement {
  const cell = gridCells()[row * 4 + col];
  if (cell === undefined) {
    throw new Error(`no grid cell at row ${row}, column ${col}`);
  }
  return cell;
}

// Holds the current cell in state, as a page does, so the roving tab stop moves with the keys.
function Harness(props: {
  initial?: number;
  onActivate?: (index: number) => void;
  onEscape?: () => boolean;
  onChange?: (index: number) => void;
}) {
  const [current, setCurrent] = useState(props.initial ?? 0);
  return (
    <StateGrid
      label="Test grid"
      cells={CELLS}
      current={current}
      onCurrentChange={(index) => {
        setCurrent(index);
        props.onChange?.(index);
      }}
      onActivate={props.onActivate}
      onEscape={props.onEscape}
    />
  );
}

// The player's step index and play state, read from its store.
function PlayerState() {
  const index = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  return (
    <p data-testid="player-state">{`index ${index} playing ${playing}`}</p>
  );
}

test("only the current cell is a tab stop", async () => {
  await render(<Harness initial={5} />);
  const stops = gridCells().map((cell) => cell.getAttribute("tabindex"));
  // Flat index 5 is row 1, column 1, which is DOM position 5.
  expect(stops).toEqual([
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
    "0",
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
    "-1",
  ]);
});

test("the frame is a read-only grid and the rows and cells carry their roles", async () => {
  await render(<Harness />);
  const frame = document.querySelector('[role="grid"]');
  expect(frame?.getAttribute("aria-readonly")).toBe("true");
  expect(document.querySelectorAll('[role="row"]')).toHaveLength(4);
  expect(gridCells()).toHaveLength(16);
});

test("no focus is taken on first render", async () => {
  await render(<Harness initial={5} />);
  expect(document.activeElement).not.toBe(cellAt(1, 1));
});

test("ArrowRight moves one column and focus moves with it", async () => {
  await render(<Harness />);
  cellAt(0, 0).focus();
  await userEvent.keyboard("{ArrowRight}");
  // Flat index 4 is row 0, column 1.
  expect(cellAt(0, 1).getAttribute("tabindex")).toBe("0");
  expect(cellAt(0, 0).getAttribute("tabindex")).toBe("-1");
  expect(document.activeElement).toBe(cellAt(0, 1));
});

test("ArrowDown moves one row", async () => {
  await render(<Harness />);
  cellAt(0, 0).focus();
  await userEvent.keyboard("{ArrowDown}");
  expect(document.activeElement).toBe(cellAt(1, 0));
});

test("arrow keys stop at the edges and do not wrap", async () => {
  const onChange = vi.fn();
  // Flat index 12 is row 0, column 3: the top right corner.
  await render(<Harness initial={12} onChange={onChange} />);
  cellAt(0, 3).focus();
  await userEvent.keyboard("{ArrowRight}{ArrowUp}");
  expect(onChange).not.toHaveBeenCalled();
  expect(cellAt(0, 3).getAttribute("tabindex")).toBe("0");
  expect(document.activeElement).toBe(cellAt(0, 3));
});

test("Home and End move to the first and last cell of the row", async () => {
  // Flat index 9 is row 1, column 2.
  await render(<Harness initial={9} />);
  cellAt(1, 2).focus();
  await userEvent.keyboard("{Home}");
  expect(document.activeElement).toBe(cellAt(1, 0));
  await userEvent.keyboard("{End}");
  expect(document.activeElement).toBe(cellAt(1, 3));
});

test("Ctrl+Home and Ctrl+End move to the first and last cell of the grid", async () => {
  await render(<Harness initial={9} />);
  cellAt(1, 2).focus();
  await userEvent.keyboard("{Control>}{Home}{/Control}");
  expect(document.activeElement).toBe(cellAt(0, 0));
  await userEvent.keyboard("{Control>}{End}{/Control}");
  expect(document.activeElement).toBe(cellAt(3, 3));
});

test("Enter calls onActivate with the current flat index", async () => {
  const onActivate = vi.fn();
  await render(<Harness onActivate={onActivate} />);
  cellAt(0, 0).focus();
  await userEvent.keyboard("{Enter}");
  expect(onActivate).toHaveBeenLastCalledWith(0);
});

test("Space calls onActivate for the focused cell and is prevented, so the page does not scroll", async () => {
  const onActivate = vi.fn();
  await render(<Harness onActivate={onActivate} />);
  cellAt(0, 0).focus();
  await userEvent.keyboard("{ArrowRight}");
  // Watch the event at document level, after the grid has handled it.
  let prevented = false;
  const watch = (event: KeyboardEvent) => {
    prevented = event.defaultPrevented;
  };
  document.addEventListener("keydown", watch);
  try {
    await userEvent.keyboard(" ");
  } finally {
    document.removeEventListener("keydown", watch);
  }
  expect(onActivate).toHaveBeenLastCalledWith(4);
  expect(prevented).toBe(true);
});

test("Escape reaches outer listeners when onEscape returns false", async () => {
  const outer = vi.fn();
  const onEscape = vi.fn(() => false);
  const watch = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      outer();
    }
  };
  document.addEventListener("keydown", watch);
  try {
    await render(<Harness onEscape={onEscape} />);
    cellAt(0, 0).focus();
    await userEvent.keyboard("{Escape}");
  } finally {
    document.removeEventListener("keydown", watch);
  }
  expect(onEscape).toHaveBeenCalledTimes(1);
  expect(outer).toHaveBeenCalledTimes(1);
});

test("Escape is stopped when onEscape consumes it", async () => {
  const outer = vi.fn();
  const onEscape = vi.fn(() => true);
  const watch = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      outer();
    }
  };
  document.addEventListener("keydown", watch);
  try {
    await render(<Harness onEscape={onEscape} />);
    cellAt(0, 0).focus();
    await userEvent.keyboard("{Escape}");
  } finally {
    document.removeEventListener("keydown", watch);
  }
  expect(onEscape).toHaveBeenCalledTimes(1);
  expect(outer).not.toHaveBeenCalled();
});

test("PLAY-04: Space and arrow keys inside a grid do not change the player", async () => {
  await render(
    <PlayerProvider lastIndex={5}>
      <PlayerState />
      <Harness />
      <div data-testid="outside" tabIndex={0}>
        outside the grid
      </div>
    </PlayerProvider>,
  );
  const readout = () =>
    document.querySelector('[data-testid="player-state"]')?.textContent;
  expect(readout()).toBe("index 0 playing false");

  cellAt(0, 0).focus();
  await userEvent.keyboard(" ");
  await userEvent.keyboard("{ArrowRight}");
  // The grid took both keys: the play state and the step index did not move.
  expect(readout()).toBe("index 0 playing false");
  expect(document.activeElement).toBe(cellAt(0, 1));

  // Control: the same arrow key outside the grid does move the player, so the check above is real.
  const outside = document.querySelector<HTMLElement>(
    '[data-testid="outside"]',
  );
  outside?.focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(readout()).toBe("index 1 playing false");
});

test("cell names follow D-35: index and position counter, with the changed, filler and pending forms", async () => {
  const cells: StateGridCell[] = CELLS.map((cell) => ({ ...cell }));
  // Flat index 4 is row 0, column 1: a changed byte with value 0x13 (19).
  cells[4] = { value: 0x13, changed: true, filler: false };
  // Flat index 3 is row 3, column 0: a filler byte.
  cells[3] = { value: 0, changed: false, filler: true };
  // Flat index 15 is row 3, column 3: not computed yet.
  cells[15] = { value: null, changed: false, filler: false };
  await render(<StateGrid label="Names" cells={cells} />);
  expect(cellAt(0, 1).getAttribute("aria-label")).toBe(
    "row 0, 1 of 4, column 1, 2 of 4, byte 4, 5 of 16, value 13, changed in this step",
  );
  expect(cellAt(3, 0).getAttribute("aria-label")).toBe(
    "row 3, 4 of 4, column 0, 1 of 4, filler byte, value 00",
  );
  expect(cellAt(3, 3).getAttribute("aria-label")).toBe(
    "row 3, 4 of 4, column 3, 4 of 4, not yet computed",
  );
  expect(cellAt(0, 0).getAttribute("aria-label")).toBe(
    "row 0, 1 of 4, column 0, 1 of 4, byte 0, 1 of 16, value 00",
  );
});
