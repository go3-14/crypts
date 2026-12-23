import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import {
  SelectionHarness,
  afterCell,
  stepIndex,
  traceAt,
} from "./selectionHarness";

// The example byte follows the learner's selection (plan 02-25, fix 2). The picture, its lookup and the
// MixColumns column and row all explain one byte, and nothing above or at the grids moves when it changes.

const OPERATIONS = traceAt("operation");
const BYTES = traceAt("byte");

afterEach(() => {
  document.body.innerHTML = "";
});

function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

// The value of a cell in the Before or After grid of the picture, read from the grid text.
function cellValue(side: string, index: number): string {
  const cell = document.querySelector<HTMLElement>(
    `${side} [data-index="${index}"] .state-grid__value`,
  );
  return (cell?.textContent ?? "").trim();
}

// The lookup chip of a SubBytes picture: "Input xx".
function inputChip(): string {
  const chip = Array.from(
    document.querySelectorAll<HTMLElement>(".op-chip"),
  ).find((element) => element.textContent?.trim().startsWith("Input "));
  return (chip?.textContent ?? "").replace("Input ", "").trim();
}

function rectOf(selector: string): DOMRect {
  const element = document.querySelector(selector);
  if (element === null) {
    throw new Error(`no element ${selector}`);
  }
  return element.getBoundingClientRect();
}

test("MixColumns explains the pinned byte's column and opens its row", async () => {
  await page.viewport(1280, 900);
  await render(
    <SelectionHarness
      trace={OPERATIONS}
      index={stepIndex(OPERATIONS, "enc/r1/mix")}
    />,
  );
  // With nothing selected the picture explains column 0, and row 0 is open.
  expect(document.querySelector(".op-picture__note")?.textContent).toContain(
    "Column 0 before",
  );
  afterCell(9).click();
  await nextFrames();
  // Byte 9 is row 1, column 2. Column 2 is bytes 8 to 11, and row 1 is the open sum.
  expect(document.querySelector(".op-picture__note")?.textContent).toContain(
    "Column 2 before",
  );
  const openRow = document.querySelector(
    ".op-mix__row .op-mix__name",
  )?.textContent;
  expect(openRow).toBe("Row 1 of the output");
  // The column before, read from the Before grid, is bytes 8 to 11.
  const beforeColumn = Array.from(
    document
      .querySelectorAll(".op-mix__column")[0]
      ?.querySelectorAll(".op-mix__cell") ?? [],
  ).map((cell) => (cell.textContent ?? "").trim().slice(-2));
  expect(beforeColumn).toEqual(
    [8, 9, 10, 11].map((i) => cellValue(".ba-pair__side--before", i)),
  );
});

test("SubBytes looks up the pinned byte, and byte 0 when nothing is selected", async () => {
  await page.viewport(1280, 900);
  await render(
    <SelectionHarness
      trace={OPERATIONS}
      index={stepIndex(OPERATIONS, "enc/r1/sub")}
    />,
  );
  expect(inputChip()).toBe(cellValue(".ba-pair__side--before", 0));
  afterCell(9).click();
  await nextFrames();
  expect(inputChip()).toBe(cellValue(".ba-pair__side--before", 9));
});

test("byte mode defaults to the step's own byte", async () => {
  await page.viewport(1280, 900);
  await render(
    <SelectionHarness
      trace={BYTES}
      index={stepIndex(BYTES, "enc/r1/sub/b13")}
    />,
  );
  expect(inputChip()).toBe(cellValue(".ba-pair__side--before", 13));
});

test("pinning a byte moves nothing above or at the grids", async () => {
  await page.viewport(1280, 900);
  await render(
    <SelectionHarness
      trace={OPERATIONS}
      index={stepIndex(OPERATIONS, "enc/r1/mix")}
    />,
  );
  const before = rectOf(".ba-pair__side--after .state-grid");
  const beforeTop = rectOf(".op-picture");
  afterCell(9).click();
  await nextFrames();
  const after = rectOf(".ba-pair__side--after .state-grid");
  expect(after.top).toBe(before.top);
  expect(after.left).toBe(before.left);
  expect(after.width).toBe(before.width);
  expect(rectOf(".op-picture").top).toBe(beforeTop.top);
});

test("the status line sits directly under the grids and reserves two lines", async () => {
  await page.viewport(1280, 900);
  await render(
    <SelectionHarness
      trace={OPERATIONS}
      index={stepIndex(OPERATIONS, "enc/r1/mix")}
    />,
  );
  // The status line is directly under the grids; the operation sentence comes after it.
  const grids = document.querySelector(".ba-pair-wrap");
  const status = document.querySelector(".ba-pair__status .dependency");
  expect(document.querySelector(".ba-pair")?.nextElementSibling).toBe(
    document.querySelector(".ba-pair__status"),
  );
  expect(status).not.toBeNull();
  const line = document.querySelector<HTMLElement>(".dependency__line");
  const style = getComputedStyle(line as HTMLElement);
  expect(parseFloat(style.minHeight)).toBeGreaterThanOrEqual(
    2 * parseFloat(style.lineHeight),
  );
  // Quiet until a byte is selected, and no detail while nothing is pinned.
  expect(line?.textContent).toContain("Hover, focus or tap a byte");
  expect(document.querySelector(".dependency__detail")).toBeNull();
});

test("hover names how to trace the byte further back; the detail waits for a pin", async () => {
  await page.viewport(1280, 900);
  await render(
    <SelectionHarness
      trace={OPERATIONS}
      index={stepIndex(OPERATIONS, "enc/r1/mix")}
    />,
  );
  await userEvent.hover(afterCell(9));
  await nextFrames();
  const line = document.querySelector(".dependency__line")?.textContent ?? "";
  expect(line).toContain("came from bytes 8, 9, 10 and 11 before it");
  expect(line).toContain("Select the byte to trace it further back.");
  expect(document.querySelector(".dependency__detail")).toBeNull();
  await userEvent.click(afterCell(9));
  await nextFrames();
  expect(document.querySelector(".dependency__detail")).not.toBeNull();
  expect(document.querySelector(".dependency__count")?.textContent).toContain(
    "4",
  );
});
