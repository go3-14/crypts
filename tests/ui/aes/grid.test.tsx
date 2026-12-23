import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import "../../../app/algorithms/aes/ui/aes.css";
import { useState } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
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

test("cell names give the byte index, row, column and value, with the changed, filler and pending forms", async () => {
  const cells: StateGridCell[] = CELLS.map((cell) => ({ ...cell }));
  // Flat index 4 is row 0, column 1: a changed byte with value 0x13 (19).
  cells[4] = { value: 0x13, changed: true, filler: false };
  // Flat index 3 is row 3, column 0: a filler byte.
  cells[3] = { value: 0, changed: false, filler: true };
  // Flat index 15 is row 3, column 3: not computed yet.
  cells[15] = { value: null, changed: false, filler: false };
  await render(<StateGrid label="Names" cells={cells} />);
  expect(cellAt(0, 1).getAttribute("aria-label")).toBe(
    "byte 4, row 0, column 1, value 13, changed in this step",
  );
  expect(cellAt(3, 0).getAttribute("aria-label")).toBe(
    "byte 3, row 3, column 0, filler, value 00",
  );
  expect(cellAt(3, 3).getAttribute("aria-label")).toBe(
    "byte 15, row 3, column 3, not yet computed",
  );
  expect(cellAt(0, 0).getAttribute("aria-label")).toBe(
    "byte 0, row 0, column 0, value 00",
  );
});

test("the byte outline, could-affect and pinned cues carry their words in the name", async () => {
  await render(
    <StateGrid
      label="Cues"
      cells={CELLS}
      byteOutline={5}
      couldAffect={[6]}
      pinned={7}
    />,
  );
  // Index 5 is row 1, column 1: the current byte, with its position counter.
  expect(cellAt(1, 1).getAttribute("aria-label")).toContain(
    "current byte, 6 of 16",
  );
  expect(cellAt(1, 1).getAttribute("data-byte-outline")).toBe("true");
  // Index 6 is row 2, column 1: could affect, with the dashed cue class.
  expect(cellAt(2, 1).getAttribute("aria-label")).toContain("could affect");
  expect(cellAt(2, 1).classList.contains("state-grid__cell--could")).toBe(true);
  // Index 7 is row 3, column 1: pinned, which also has the could-affect outline and the word pinned.
  expect(cellAt(3, 1).getAttribute("aria-label")).toContain("pinned");
  expect(cellAt(3, 1).classList.contains("state-grid__cell--pinned")).toBe(
    true,
  );
  expect(cellAt(3, 1).classList.contains("state-grid__cell--could")).toBe(true);
  expect(cellAt(3, 1).textContent).toContain("pinned");
});

test("changed, marked, wraps, filler and pending cells carry their cue classes", async () => {
  const cells: StateGridCell[] = CELLS.map((cell) => ({ ...cell }));
  cells[4] = { value: 0x13, changed: true, filler: false, marked: true };
  cells[5] = {
    value: 0x21,
    changed: false,
    filler: false,
    wraps: true,
    tags: ["wraps"],
  };
  cells[3] = { value: 0, changed: false, filler: true };
  cells[15] = { value: null, changed: false, filler: false };
  await render(<StateGrid label="Classes" cells={cells} />);
  expect(cellAt(0, 1).classList.contains("state-grid__cell--changed")).toBe(
    true,
  );
  expect(cellAt(0, 1).classList.contains("state-grid__cell--marked")).toBe(
    true,
  );
  expect(cellAt(1, 1).classList.contains("state-grid__cell--wraps")).toBe(true);
  expect(cellAt(1, 1).textContent).toContain("wraps");
  expect(cellAt(3, 0).classList.contains("state-grid__cell--filler")).toBe(
    true,
  );
  expect(cellAt(3, 3).classList.contains("state-grid__cell--pending")).toBe(
    true,
  );
  expect(cellAt(3, 3).textContent).toBe("\u00b7");
});

test("each data role has its own border style, so no role depends on colour alone", async () => {
  const expected = [
    ["plain", "solid"],
    ["key", "dashed"],
    ["cipher", "double"],
    ["state", "solid"],
    ["recovered", "solid"],
  ] as const;
  for (const [role, style] of expected) {
    const screen = await render(
      <StateGrid label={`Role ${role}`} cells={CELLS} role={role} />,
    );
    const frame = document.querySelector<HTMLElement>(
      `[aria-label="Role ${role}"]`,
    );
    expect(frame?.classList.contains(`state-grid--${role}`)).toBe(true);
    const cell = cellAt(0, 0);
    expect(getComputedStyle(cell).borderTopStyle).toBe(style);
    await screen.unmount();
  }
});

test("a picture grid takes no tab stop and shows its index and axis labels", async () => {
  await render(
    <StateGrid
      label="Picture"
      cells={CELLS}
      interactive={false}
      showIndex
      axisLabels
    />,
  );
  const frame = document.querySelector<HTMLElement>('[aria-label="Picture"]');
  expect(frame?.getAttribute("role")).toBe("grid");
  expect(frame?.getAttribute("aria-readonly")).toBe("true");
  // No cell carries a tab index, so the picture adds no tab stop.
  expect(gridCells().every((cell) => !cell.hasAttribute("tabindex"))).toBe(
    true,
  );
  expect(document.querySelectorAll(".state-grid__index")).toHaveLength(16);
  expect(
    Array.from(document.querySelectorAll(".state-grid__axis"))
      .map((label) => label.textContent)
      .filter((text) => text !== ""),
  ).toEqual(["Row 0", "Row 1", "Row 2", "Row 3"]);
  expect(
    Array.from(document.querySelectorAll(".state-grid__axis-label")).map(
      (label) => label.textContent,
    ),
  ).toEqual(["Col 0", "Col 1", "Col 2", "Col 3"]);
  // The picture has no pointer cue: its cells keep the default cursor.
  expect(getComputedStyle(cellAt(0, 0)).cursor).toBe("default");
});

// The pinned word sits inside its cell, clear of the 2px outline on each side, at 320 px.
test("the pinned tag fits inside its cell, clear of the outline, at 320 px", async () => {
  await page.viewport(320, 900);
  const screen = await render(
    <StateGrid
      label="Pinned fit"
      cells={CELLS}
      role="state"
      size={48}
      pinned={5}
      showIndex
      axisLabels
      interactive={false}
    />,
  );
  const cell = document.querySelector<HTMLElement>(
    '[aria-label="Pinned fit"] [data-pinned="true"]',
  );
  const tag = cell?.querySelector<HTMLElement>(".state-grid__tag");
  expect(cell).not.toBeNull();
  expect(tag?.textContent).toBe("pinned");
  const cellBox = (cell as HTMLElement).getBoundingClientRect();
  const tagBox = (tag as HTMLElement).getBoundingClientRect();
  expect(tagBox.left).toBeGreaterThanOrEqual(cellBox.left + 2);
  expect(tagBox.right).toBeLessThanOrEqual(cellBox.right - 2);
  await screen.unmount();
  await page.viewport(1280, 900);
});
