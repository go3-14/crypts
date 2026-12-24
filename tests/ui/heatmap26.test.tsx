import { expect, test } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  Heatmap26,
  HEATMAP_GAP,
  HEATMAP_LABEL_WIDTH,
  type HeatmapCell,
} from "../../app/ui/analysis/Heatmap26";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const PITCH = 24;

function zeroGrid(): number[][] {
  return Array.from({ length: 26 }, () => Array.from({ length: 26 }, () => 0));
}

function cells(root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[role="gridcell"]'));
}

function cellAt(row: number, col: number): HTMLElement {
  const found = cells()[row * 26 + col];
  if (!found) {
    throw new Error(`no cell at ${row},${col}`);
  }
  return found;
}

function visibleSquare(row: number, col: number): SVGRectElement {
  const rect = document.querySelector<SVGRectElement>(
    `[data-cell="${row},${col}"] rect[data-visible]`,
  );
  if (!rect) {
    throw new Error(`no visible square at ${row},${col}`);
  }
  return rect;
}

function fillOf(row: number, col: number): string {
  return visibleSquare(row, col).style.fill;
}

// Each test renders into the browser page and sets its own values, so no test depends on another.
test("draws 676 cells with a name that gives the pair and its count", async () => {
  const values = zeroGrid();
  values[0]![1] = 7;
  await render(
    <Heatmap26
      values={values}
      labels={LETTERS.split("")}
      ariaLabel="Digram counts"
    />,
  );
  expect(cells().length).toBe(676);
  expect(cellAt(0, 1).getAttribute("aria-label")).toBe("A then B: 7");
  expect(cellAt(25, 25).getAttribute("aria-label")).toBe("Z then Z: 0");
});

test("the grid has one tab stop, and ArrowRight moves focus to the next cell", async () => {
  await render(
    <Heatmap26
      values={zeroGrid()}
      labels={LETTERS.split("")}
      ariaLabel="Digram counts"
    />,
  );
  const stops = cells().filter((cell) => cell.tabIndex === 0);
  expect(stops.length).toBe(1);
  expect(stops[0]).toBe(cellAt(0, 0));

  cellAt(0, 0).focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.poll(() => document.activeElement).toBe(cellAt(0, 1));
  expect(cellAt(0, 1).tabIndex).toBe(0);
  expect(cellAt(0, 0).tabIndex).toBe(-1);
});

test("focus reports the exact count through onFocus, from the keyboard", async () => {
  const values = zeroGrid();
  values[2]![3] = 41;
  const focused: { cell: HeatmapCell; source: string }[] = [];
  await render(
    <Heatmap26
      values={values}
      labels={LETTERS.split("")}
      ariaLabel="Digram counts"
      onFocus={(cell, source) => focused.push({ cell, source })}
    />,
  );
  cellAt(2, 3).focus();
  await expect.poll(() => focused.length).toBeGreaterThan(0);
  const last = focused[focused.length - 1]!;
  expect(last.cell).toEqual({ row: 2, col: 3, value: 41 });
  expect(last.source).toBe("keyboard");
});

test("with all zero values every cell takes the zero fill, with no colour ramp", async () => {
  await render(
    <Heatmap26
      values={zeroGrid()}
      labels={LETTERS.split("")}
      ariaLabel="Digram counts"
    />,
  );
  const fills = new Set<string>();
  for (let row = 0; row < 26; row++) {
    for (let col = 0; col < 26; col++) {
      fills.add(fillOf(row, col));
    }
  }
  expect(fills.size).toBe(1);
  expect(fills.has("var(--surface-2)")).toBe(true);
});

test("the focus ring is drawn in the gap, so it never overlaps a neighbouring cell", async () => {
  await render(
    <Heatmap26
      values={zeroGrid()}
      labels={LETTERS.split("")}
      ariaLabel="Digram counts"
    />,
  );
  cellAt(2, 3).focus();
  await expect
    .poll(
      () =>
        document.querySelector('[data-testid="heatmap-focus-ring"]') !== null,
    )
    .toBe(true);
  const drawn = document.querySelector<SVGRectElement>(
    '[data-testid="heatmap-focus-ring"]',
  );
  if (!drawn) {
    throw new Error("the focus ring is missing");
  }
  const stroke = 2;
  const outerLeft = Number(drawn.getAttribute("x")) - stroke / 2;
  const outerRight =
    Number(drawn.getAttribute("x")) +
    Number(drawn.getAttribute("width")) +
    stroke / 2;
  // Cell (2, 3) starts at the label column plus three pitches, and its square is one pitch minus the gap.
  const cellLeft = HEATMAP_LABEL_WIDTH + 3 * PITCH;
  const squareSize = PITCH - HEATMAP_GAP;
  const leftNeighbourRight = HEATMAP_LABEL_WIDTH + 2 * PITCH + squareSize;
  const rightNeighbourLeft = HEATMAP_LABEL_WIDTH + 4 * PITCH;
  expect(outerLeft).toBeGreaterThanOrEqual(leftNeighbourRight);
  expect(outerRight).toBeLessThanOrEqual(rightNeighbourLeft);
  expect(outerLeft).toBeLessThan(cellLeft);
});
