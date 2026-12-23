import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import AesPage from "../../../app/algorithms/aes/page";
import {
  SelectionHarness,
  afterCell,
  stepIndex,
  traceAt,
} from "./selectionHarness";

// Layout of the picture, the S-box row, MixColumns, the pseudocode, the phone transport and the key schedule
// (plan 02-25, fixes 5 to 10). Each check reads the real layout in Chromium.

const WIDTHS = [320, 375, 768, 1024, 1280] as const;
const OPERATIONS = traceAt("operation");

afterEach(() => {
  document.body.innerHTML = "";
});

function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

// Elements inside a region that scrolls on purpose, or a formula that is wider than its box, are left to
// their own scroll. Everything else must fit inside its picture.
const SCROLLS = ".aes-scroll, .sbox-table__scroll, .tex";

// The first element of a selector, with its box.
function boxOf(selector: string): DOMRect {
  const element = document.querySelector(selector);
  if (element === null) {
    throw new Error(`no element ${selector}`);
  }
  return element.getBoundingClientRect();
}

// Every element of the picture and the status under it that sticks out past the picture's own box.
function overflowingIn(root: Element): string[] {
  const box = root.getBoundingClientRect();
  return Array.from(root.querySelectorAll<HTMLElement>("*"))
    .filter((element) => element.closest(SCROLLS) === null)
    .filter((element) => {
      const rect = element.getBoundingClientRect();
      if (rect.width === 0) {
        return false;
      }
      return rect.right > box.right + 1 || rect.left < box.left - 1;
    })
    .map((element) => `${element.tagName.toLowerCase()}.${element.className}`);
}

for (const width of WIDTHS) {
  for (const [name, id, pinned] of [
    ["the start", "enc/start", null],
    ["SubBytes", "enc/r1/sub", 9],
    ["ShiftRows", "enc/r1/shift", 9],
    ["MixColumns", "enc/r1/mix", 9],
    ["AddRoundKey", "enc/r1/ark", 9],
  ] as const) {
    test(`${name} picture and its status stay inside their panel at ${width} px`, async () => {
      await page.viewport(width, 900);
      const screen = await render(
        <div className="aes-page">
          <SelectionHarness
            trace={OPERATIONS}
            index={stepIndex(OPERATIONS, id)}
          />
        </div>,
      );
      if (pinned !== null) {
        // AddRoundKey draws its After grid as separate items, so the byte is found by its item.
        const cell = id.includes("ark")
          ? document.querySelector<HTMLElement>(
              `.ark__item--after [data-index="${pinned}"]`,
            )
          : afterCell(pinned);
        cell?.click();
        await nextFrames();
      }
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
        document.documentElement.clientWidth,
      );
      const root = document.querySelector(".op-picture") ?? document.body;
      expect(overflowingIn(root)).toEqual([]);
      await screen.unmount();
    });
  }
}

test("the S-box row is one line of sixteen from 640 px, and two lines of eight on phone", async () => {
  await page.viewport(1024, 900);
  const wide = await render(
    <div className="aes-page">
      <SelectionHarness
        trace={OPERATIONS}
        index={stepIndex(OPERATIONS, "enc/r1/sub")}
      />
    </div>,
  );
  const columnsWide = getComputedStyle(
    document.querySelector(".sbox-row__strip") as Element,
  ).gridTemplateColumns.split(" ").length;
  expect(columnsWide).toBe(16);
  await wide.unmount();
  await page.viewport(320, 900);
  const narrow = await render(
    <div className="aes-page">
      <SelectionHarness
        trace={OPERATIONS}
        index={stepIndex(OPERATIONS, "enc/r1/sub")}
      />
    </div>,
  );
  const columnsNarrow = getComputedStyle(
    document.querySelector(".sbox-row__strip") as Element,
  ).gridTemplateColumns.split(" ").length;
  expect(columnsNarrow).toBe(8);
  await narrow.unmount();
});

test("the Result chip is as wide as its text, not the column", async () => {
  await page.viewport(1280, 900);
  await render(
    <div className="aes-page">
      <SelectionHarness
        trace={OPERATIONS}
        index={stepIndex(OPERATIONS, "enc/r1/sub")}
      />
    </div>,
  );
  const chip = Array.from(
    document.querySelectorAll<HTMLElement>(".op-chip"),
  ).find((element) => element.textContent?.trim().startsWith("Result "));
  expect(chip).toBeDefined();
  expect((chip as HTMLElement).getBoundingClientRect().width).toBeLessThan(160);
});

test("MixColumns is one equation: a row with the matrix, the column before and the column after from 640 px", async () => {
  await page.viewport(1280, 900);
  const wide = await render(
    <div className="aes-page">
      <SelectionHarness
        trace={OPERATIONS}
        index={stepIndex(OPERATIONS, "enc/r1/mix")}
      />
    </div>,
  );
  expect(
    getComputedStyle(document.querySelector(".op-mix") as Element)
      .flexDirection,
  ).toBe("row");
  // At 1280 the three parts fit on one line, so the matrix, the column before and the column after share a top.
  const matrix = boxOf(".op-mix__matrix");
  const before = boxOf(".op-mix__column");
  const after = Array.from(
    document.querySelectorAll(".op-mix__column"),
  )[1]!.getBoundingClientRect();
  // The column has its name above its cells, so the tops differ by that name, and no more.
  expect(Math.abs(matrix.top - before.top)).toBeLessThan(40);
  expect(matrix.left).toBeLessThan(before.left);
  expect(before.left).toBeLessThan(after.left);
  await wide.unmount();
  await page.viewport(320, 900);
  const narrow = await render(
    <div className="aes-page">
      <SelectionHarness
        trace={OPERATIONS}
        index={stepIndex(OPERATIONS, "enc/r1/mix")}
      />
    </div>,
  );
  expect(
    getComputedStyle(document.querySelector(".op-mix") as Element)
      .flexDirection,
  ).toBe("column");
  await narrow.unmount();
});

test("every pseudocode line has its number and code in fixed columns, and any name under the code", async () => {
  await page.viewport(320, 900);
  await render(<AesPage />);
  await userEvent.click(
    page.getByRole("button", { name: "Step forward", exact: true }).first(),
  );
  await userEvent.click(
    page.getByRole("button", { name: "Step forward", exact: true }).first(),
  );
  await nextFrames();
  const lines = Array.from(
    document.querySelectorAll<HTMLElement>(".pseudocode__line"),
  );
  expect(lines.length).toBeGreaterThan(3);
  const numberLefts = new Set(
    lines.map((line) =>
      Math.round(
        line.querySelector(".pseudocode__no")!.getBoundingClientRect().left,
      ),
    ),
  );
  expect(numberLefts.size).toBe(1);
  const codeLefts = new Set(
    lines.map((line) =>
      Math.round(
        line.querySelector(".pseudocode__code")!.getBoundingClientRect().left,
      ),
    ),
  );
  expect(codeLefts.size).toBe(1);
  for (const line of lines) {
    const name = line.querySelector<HTMLElement>(".pseudocode__name");
    if (name === null) {
      continue;
    }
    const code = line.querySelector<HTMLElement>(".pseudocode__code")!;
    expect(name.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      code.getBoundingClientRect().bottom - 1,
    );
  }
});

test("on phone the transport is two rows, and the slider thumb stays inside the box at step 0", async () => {
  await page.viewport(320, 640);
  await render(<AesPage />);
  const transport = document.querySelector<HTMLElement>(
    ".aes-page .player-visual > .transport",
  );
  expect(transport).not.toBeNull();
  const box = transport!.getBoundingClientRect();
  const buttonTops = new Set(
    Array.from(
      transport!.querySelectorAll<HTMLElement>(".transport__button"),
    ).map((button) => Math.round(button.getBoundingClientRect().top)),
  );
  expect(buttonTops.size).toBe(1);
  const slider = transport!.querySelector<HTMLElement>(".transport__slider")!;
  expect(slider.getBoundingClientRect().top).toBeGreaterThan(
    Math.max(...Array.from(buttonTops)),
  );
  // The sticky part covers this share of a 320 by 640 screen. The budget is one fifth.
  expect(box.height / 640).toBeLessThanOrEqual(0.2);
  const thumb = transport!.querySelector<HTMLElement>(".slider-thumb");
  expect(thumb).not.toBeNull();
  const thumbBox = thumb!.getBoundingClientRect();
  expect(thumbBox.left).toBeGreaterThanOrEqual(box.left);
  expect(thumbBox.right).toBeLessThanOrEqual(320);
});

test("the current round key box stays inside its column at 320 px", async () => {
  await page.viewport(320, 900);
  await render(<AesPage />);
  const current = document.querySelector<HTMLElement>(".key-group--current");
  expect(current).not.toBeNull();
  const column = current!.parentElement!.getBoundingClientRect();
  const box = current!.getBoundingClientRect();
  expect(box.left).toBeGreaterThanOrEqual(column.left);
  expect(box.right).toBeLessThanOrEqual(column.right);
});

// The harness above has no player layout, so these two checks render the whole page. They are the ones that
// catch a picture or a control that runs past its own column.
test("the AddRoundKey grids stay inside the picture on the full page at 768, 1024 and 1280 px", async () => {
  for (const width of [768, 1024, 1280] as const) {
    await page.viewport(width, 900);
    const screen = await render(<AesPage />);
    for (let i = 0; i < 5; i += 1) {
      await userEvent.click(
        page.getByRole("button", { name: "Step forward", exact: true }).first(),
      );
    }
    await nextFrames();
    const picture = document.querySelector(".op-picture");
    const after = document.querySelector(".ark__item--after");
    expect(picture).not.toBeNull();
    expect(after).not.toBeNull();
    expect(after!.getBoundingClientRect().right).toBeLessThanOrEqual(
      picture!.getBoundingClientRect().right + 1,
    );
    await screen.unmount();
  }
});

test("on phone at the last step the slider thumb stays clear of the step counter", async () => {
  await page.viewport(320, 640);
  const screen = await render(<AesPage />);
  for (let i = 0; i < 40; i += 1) {
    await userEvent.click(
      page.getByRole("button", { name: "Step forward", exact: true }).first(),
    );
  }
  await nextFrames();
  const thumb = document.querySelector<HTMLElement>(
    ".aes-page .player-visual .slider-thumb",
  );
  const counter = document.querySelector<HTMLElement>(
    ".aes-page .player-visual .transport__counter",
  );
  expect(thumb).not.toBeNull();
  expect(counter).not.toBeNull();
  expect(thumb!.getBoundingClientRect().right).toBeLessThan(
    counter!.getBoundingClientRect().left,
  );
  await screen.unmount();
});
