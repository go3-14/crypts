import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import AesPage from "../../../app/algorithms/aes/page";

// The grid with this accessible label, for example "After Start".
function gridNamed(label: string): HTMLElement {
  const grid = document.querySelector<HTMLElement>(
    `[role="grid"][aria-label="${label}"]`,
  );
  if (grid === null) {
    throw new Error(`grid "${label}" is not rendered`);
  }
  return grid;
}

// The cell of a grid with this accessible name, for example "Row 0, column 0, value 32".
function cellNamed(grid: HTMLElement, name: string): HTMLElement | null {
  return grid.querySelector<HTMLElement>(
    `[role="gridcell"][aria-label="${name}"]`,
  );
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("the AES page shows its heading and the FIPS 197 Appendix B source line", async () => {
  await render(<AesPage />);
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
  await render(<AesPage />);
  await expect.element(page.getByText("Encrypt, step 0 of 40")).toBeVisible();
  const start = gridNamed("After Start");
  // Byte 0 of the input block, FIPS 197 Appendix B: 32 43 f6 a8 ... read column by column.
  expect(cellNamed(start, "Row 0, column 0, value 32")?.textContent).toBe("32");
  expect(cellNamed(start, "Row 3, column 3, value 34")?.textContent).toBe("34");
});

test("the last step's after grid shows the Appendix B ciphertext, starting with 39", async () => {
  await render(<AesPage />);
  await page.getByRole("button", { name: "Go to end" }).click();
  await expect.element(page.getByText("Encrypt, step 40 of 40")).toBeVisible();
  const last = gridNamed("After AddRoundKey");
  expect(cellNamed(last, "Row 0, column 0, value 39")?.textContent).toBe("39");
});

test("AES page renders no empty focusable group", async () => {
  await render(<AesPage />);
  await expect
    .element(page.getByRole("heading", { name: "AES", level: 1 }))
    .toBeVisible();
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
