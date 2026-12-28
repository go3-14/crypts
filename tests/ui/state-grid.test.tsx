import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import "../../app/algorithms/aes/ui/aes.css";
import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { StateGrid, type StateGridCell } from "../../app/ui/views/StateGrid";

// Distinct bytes for any size, column-major: index is row + rows * column.
function cellsFor(count: number): StateGridCell[] {
  return Array.from({ length: count }, (_, i) => ({
    value: i % 256,
    changed: false,
    filler: false,
  }));
}

// The row elements of the grid in document order.
function rowsOf(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>('[role="row"]'));
}

// The cells of the grid in document order: row by row.
function gridCells(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>('[role="gridcell"]'),
  );
}

test("the default render has 16 cells in 4 rows of 4", async () => {
  await render(<StateGrid label="Default" cells={cellsFor(16)} />);
  const rows = rowsOf();
  expect(rows).toHaveLength(4);
  expect(gridCells()).toHaveLength(16);
  for (const row of rows) {
    expect(row.querySelectorAll('[role="gridcell"]')).toHaveLength(4);
  }
});

test("rows 2 and cols 3 renders 6 cells in 2 rows of 3", async () => {
  await render(
    <StateGrid label="Two by three" cells={cellsFor(6)} rows={2} cols={3} />,
  );
  const rows = rowsOf();
  expect(rows).toHaveLength(2);
  expect(gridCells()).toHaveLength(6);
  for (const row of rows) {
    expect(row.querySelectorAll('[role="gridcell"]')).toHaveLength(3);
  }
  // Column-major index: row 1, column 2 is byte 1 + 2 * 2 = 5, the last cell.
  expect(gridCells()[5]?.getAttribute("aria-label")).toBe(
    "byte 5, row 1, column 2, value 05",
  );
});

test("rows 3 and cols 3 renders 9 cells", async () => {
  await render(
    <StateGrid label="Three by three" cells={cellsFor(9)} rows={3} cols={3} />,
  );
  expect(rowsOf()).toHaveLength(3);
  expect(gridCells()).toHaveLength(9);
});
