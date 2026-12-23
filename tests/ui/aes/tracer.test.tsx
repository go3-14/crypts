import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";
import { AlgorithmHeader } from "../../../app/ui/algorithm/AlgorithmPage";
import { findEntry } from "../../../app/catalogue/catalogue";

// The page sits inside a router, as it does on the site: How it breaks uses a router link.
function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

// The grid whose accessible name starts with this text, for example "State after Start, round 0".
function gridNamed(label: string): HTMLElement {
  const grid = document.querySelector<HTMLElement>(
    `[role="grid"][aria-label^="${label}"]`,
  );
  if (grid === null) {
    throw new Error(`grid "${label}" is not rendered`);
  }
  return grid;
}

// The cell at a row and column of a grid. Its accessible name starts with its byte index (D-35: the
// index is row + 4 * column), then its row, column and value. The value is read from the cell text, so
// the checks stay on values.
// The value of a cell, without its byte index (the index is drawn in the cell too).
function valueOf(cell: HTMLElement): string {
  return (cell.querySelector(".state-grid__value")?.textContent ?? "").trim();
}

function cellAt(grid: HTMLElement, row: number, col: number): HTMLElement {
  const index = row + 4 * col;
  const place = `byte ${index}, row ${row}, column ${col}, value `;
  const cell = grid.querySelector<HTMLElement>(
    `[role="gridcell"][aria-label^="${place}"]`,
  );
  if (cell === null) {
    throw new Error(`no cell at row ${row}, column ${col}`);
  }
  return cell;
}

// The two spans of the player header: the header line, then the counter.
// The cipher player is the first player on the page. The key schedule is a second player below it, so
// every query for the cipher player starts from its header.
function headerSpans(): string[] {
  const header = document.querySelector(".player-header");
  return Array.from(header?.querySelectorAll("span") ?? []).map((span) =>
    (span.textContent ?? "").trim(),
  );
}

// The transport button of the cipher player, by its name. The key schedule has its own buttons with the
// same names, and it comes after the cipher player in the page.
function cipherButton(name: string, exact = false) {
  return page.getByRole("button", { name, exact }).first();
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("the AES page shows its title in the algorithm header and the FIPS 197 Appendix B source line", async () => {
  const entry = findEntry("aes");
  if (entry === undefined) {
    throw new Error("the AES catalogue entry is missing");
  }
  await render(
    <MemoryRouter>
      <AlgorithmHeader entry={entry} />
      <AesPage />
    </MemoryRouter>,
  );
  await expect
    .element(page.getByRole("heading", { name: "AES", level: 1 }))
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        "Source: FIPS 197, Appendix B. Matches the published result.",
      ),
    )
    .toBeVisible();
});

test("the start step shows the Appendix B input block in its state grid", async () => {
  await render(<PageInRouter />);
  expect(headerSpans()).toEqual(["Encrypt, start", "Step 0 of 40"]);
  const start = gridNamed("State after Start, round 0");
  // Byte 0 of the input block, FIPS 197 Appendix B: 32 43 f6 a8 ... read column by column.
  expect(valueOf(cellAt(start, 0, 0))).toBe("32");
  expect(valueOf(cellAt(start, 3, 3))).toBe("34");
});

test("the last step's after grid shows the Appendix B ciphertext, starting with 39", async () => {
  await render(<PageInRouter />);
  await cipherButton("Go to end").click();
  await expect.poll(headerSpans).toContain("Step 40 of 40");
  expect(headerSpans()).toEqual([
    "Encrypt, round 10 of 10, AddRoundKey",
    "Step 40 of 40",
  ]);
  const last = gridNamed("State after AddRoundKey, round 10");
  expect(valueOf(cellAt(last, 0, 0))).toBe("39");
});

test("the after grid names the bytes the step changed, from the before and after values", async () => {
  await render(<PageInRouter />);
  await cipherButton("Step forward").click();
  await expect.poll(headerSpans).toContain("Step 1 of 40");
  const after = gridNamed("State after AddRoundKey, round 0");
  const changed = after.querySelectorAll(
    '[role="gridcell"][aria-label$="changed in this step"]',
  );
  // AddRoundKey XORs the round key into every byte, so the step changes some bytes and the names say so.
  expect(changed.length).toBeGreaterThan(0);
  expect(changed.length).toBeLessThanOrEqual(16);
});

test("AES page renders no empty focusable group", async () => {
  await render(<PageInRouter />);
  await expect.element(cipherButton("Step forward")).toBeVisible();
  const emptyFocusable = Array.from(
    document.querySelectorAll<HTMLElement>('[tabindex="0"]'),
  ).filter(
    (element) =>
      element.children.length === 0 &&
      (element.textContent ?? "").trim() === "",
  );
  expect(emptyFocusable).toHaveLength(0);
  expect(document.querySelector(".tape-window")).toBeNull();
});
