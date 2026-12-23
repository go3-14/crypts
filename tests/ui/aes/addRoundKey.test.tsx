import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AddRoundKeyGrids } from "../../../app/algorithms/aes/ui/AddRoundKeyGrids";
import { BeforeAfterPair } from "../../../app/algorithms/aes/ui/BeforeAfterPair";

// FIPS 197 Appendix B, round 0: the first state byte 0x32 XOR the first round key byte 0x2b gives 0x19.
// The other bytes are fixed values, so every check reads from these arrays.
const BEFORE: (number | null)[] = Array.from({ length: 16 }, (_, index) =>
  index === 0 ? 0x32 : 0x10 + index,
);
const ROUND_KEY: number[] = Array.from({ length: 16 }, (_, index) =>
  index === 0 ? 0x2b : index,
);
const AFTER: (number | null)[] = BEFORE.map((value, index) =>
  value === null ? null : value ^ (ROUND_KEY[index] ?? 0),
);

function queryOne<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`no element for ${selector}`);
  }
  return found;
}

function queryAll<T extends Element = HTMLElement>(selector: string): T[] {
  return Array.from(document.querySelectorAll<T>(selector));
}

function topOf(selector: string): number {
  return queryOne(selector).getBoundingClientRect().top;
}

function leftOf(selector: string): number {
  return queryOne(selector).getBoundingClientRect().left;
}

test("the three grids are labelled and the XOR and equals signs sit between them", async () => {
  await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  const captions = queryAll(".ark__caption").map((caption) =>
    caption.textContent?.trim(),
  );
  expect(captions.slice(0, 3)).toEqual([
    "\u25a1 Before AddRoundKey",
    "\u25c6 Round key 1",
    "\u25a1 After AddRoundKey",
  ]);
  expect(
    queryOne(
      '[role="grid"][aria-label^="State before AddRoundKey, round 1, 4 by 4"]',
    ),
  ).toBeTruthy();
  expect(
    queryOne('[role="grid"][aria-label^="Round key 1, 4 by 4"]'),
  ).toBeTruthy();
  expect(
    queryOne(
      '[role="grid"][aria-label^="State after AddRoundKey, round 1, 4 by 4"]',
    ),
  ).toBeTruthy();
  expect(
    queryAll(".ark__op").map((op) => op.getAttribute("aria-label")),
  ).toEqual(["XOR", "equals"]);
  // The round key grid is in the key role, with its marker and its own border style.
  expect(queryOne(".state-grid--key").getAttribute("aria-label")).toContain(
    "Round key 1",
  );
});

test("the cells are 48px at every width", async () => {
  for (const width of [320, 640, 1024, 1280]) {
    await page.viewport(width, 900);
    const screen = await render(
      <div style={{ padding: 16, boxSizing: "border-box" }}>
        <AddRoundKeyGrids
          before={BEFORE}
          after={AFTER}
          roundKey={ROUND_KEY}
          round={1}
          onOpenKeySchedule={() => {}}
        />
      </div>,
    );
    const cells = queryAll(".ark .state-grid__cell");
    expect(cells).toHaveLength(48);
    for (const cell of cells) {
      expect(
        cell.getBoundingClientRect().width,
        `cell at ${width}px`,
      ).toBeCloseTo(48, 0);
    }
    await screen.unmount();
  }
  await page.viewport(1280, 900);
});

test("one row at 1280px, two rows at 900px, and one column at 375px", async () => {
  await page.viewport(1280, 900);
  const first = await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  const wide = [
    topOf(".ark__item--before"),
    topOf(".ark__item--key"),
    topOf(".ark__item--after"),
  ];
  expect(Math.max(...wide) - Math.min(...wide)).toBeLessThan(1);
  await first.unmount();

  await page.viewport(900, 900);
  const middle = await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  // Before, XOR and the round key share the first row. The equals sign and After are on the second.
  expect(topOf(".ark__item--key")).toBeCloseTo(topOf(".ark__item--before"), 0);
  expect(topOf(".ark__op--equals")).toBeGreaterThan(
    topOf(".ark__op:not(.ark__op--equals)"),
  );
  expect(topOf(".ark__item--after")).toBeGreaterThan(
    topOf(".ark__item--before") + 100,
  );
  await middle.unmount();

  await page.viewport(375, 900);
  const phone = await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  // Stacked in one column, with the XOR sign between Before and the round key, and equals before After.
  const column = leftOf(".ark__item--before");
  expect(leftOf(".ark__item--key")).toBeCloseTo(column, 0);
  expect(leftOf(".ark__item--after")).toBeCloseTo(column, 0);
  expect(topOf(".ark__item--key")).toBeGreaterThan(topOf(".ark__item--before"));
  expect(topOf(".ark__item--after")).toBeGreaterThan(topOf(".ark__item--key"));
  const xor = topOf(".ark__op:not(.ark__op--equals)");
  expect(xor).toBeGreaterThan(topOf(".ark__item--before"));
  expect(xor).toBeLessThan(topOf(".ark__item--key"));
  await phone.unmount();
  await page.viewport(1280, 900);
});

test("the bit picture shows eight bits for the state byte, the round key byte and the result", async () => {
  await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  const rows = queryAll(".ark-bits__row");
  expect(rows).toHaveLength(3);
  const bitsOf = (row: Element) =>
    Array.from(row.querySelectorAll(".bits-view__cell")).map(
      (cell) => cell.textContent,
    );
  // 0x32, 0x2b and 0x19 in eight bits, most significant first.
  expect(bitsOf(rows[0] as Element)).toEqual([
    "0",
    "0",
    "1",
    "1",
    "0",
    "0",
    "1",
    "0",
  ]);
  expect(bitsOf(rows[1] as Element)).toEqual([
    "0",
    "0",
    "1",
    "0",
    "1",
    "0",
    "1",
    "1",
  ]);
  expect(bitsOf(rows[2] as Element)).toEqual([
    "0",
    "0",
    "0",
    "1",
    "1",
    "0",
    "0",
    "1",
  ]);
  // The round key byte is in the key role.
  expect(queryOne(".ark-bits--key").textContent).toContain("0x2b");
  // The result shows the bits that changed from the state byte: the four set bits of the key.
  expect(
    (rows[2] as Element).querySelectorAll(".bits-view__cell--changed"),
  ).toHaveLength(4);
  expect(
    queryAll(".ark-bits__value").map((value) => value.textContent),
  ).toEqual(["0x32", "0x2b", "0x19"]);
});

test("the example byte is outlined in all three grids", async () => {
  await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      byteIndex={5}
      onOpenKeySchedule={() => {}}
    />,
  );
  const outlined = queryAll(".state-grid__cell--byte");
  expect(outlined).toHaveLength(3);
  for (const cell of outlined) {
    expect(cell.dataset.index).toBe("5");
    expect(cell.getAttribute("aria-label")).toContain("current byte, 6 of 16");
  }
});

test("the round key link calls onOpenKeySchedule with the round and does not change the URL", async () => {
  const onOpen = vi.fn();
  await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={2}
      onOpenKeySchedule={onOpen}
    />,
  );
  const link = page.getByRole("button", {
    name: "Round key 2 is in the key schedule. Open words 8 to 11.",
  });
  await expect.element(link).toBeVisible();
  const hrefBefore = window.location.href;
  await userEvent.click(link);
  expect(onOpen).toHaveBeenCalledTimes(1);
  expect(onOpen).toHaveBeenCalledWith(2);
  expect(window.location.href).toBe(hrefBefore);
});

test("round 0 link reads Open words 0 to 3", async () => {
  await render(
    <AddRoundKeyGrids
      before={BEFORE}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={0}
      onOpenKeySchedule={() => {}}
    />,
  );
  expect(queryOne(".ark__link-button").textContent).toBe(
    "Round key 0 is in the key schedule. Open words 0 to 3.",
  );
});

test("a null value renders the pending cell, and an empty value array renders no grid and no error", async () => {
  const pending = BEFORE.map((value, index) => (index === 1 ? null : value));
  const pendingScreen = await render(
    <AddRoundKeyGrids
      before={pending}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  const cell = queryOne('.ark__item--before [role="gridcell"][data-index="1"]');
  expect(cell.getAttribute("aria-label")).toContain("not yet computed");
  expect(cell.querySelector(".state-grid__value")?.textContent).toBe("\u00b7");
  await pendingScreen.unmount();
  await render(
    <AddRoundKeyGrids
      before={[]}
      after={AFTER}
      roundKey={ROUND_KEY}
      round={1}
      onOpenKeySchedule={() => {}}
    />,
  );
  expect(queryAll(".ark")).toHaveLength(0);
  expect(queryAll('[role="grid"]')).toHaveLength(0);
});

test("the before and after pair has a right arrow side by side and a down arrow when stacked", async () => {
  await page.viewport(900, 900);
  await render(
    <div style={{ width: 736 }}>
      <BeforeAfterPair
        before={BEFORE}
        after={AFTER}
        opName="AddRoundKey"
        round={1}
      />
    </div>,
  );
  const right = getComputedStyle(queryOne(".ba-pair__arrow-right")).display;
  const down = getComputedStyle(queryOne(".ba-pair__arrow-down")).display;
  expect(right).not.toBe("none");
  expect(down).toBe("none");
  // Side by side: the After side is to the right of the Before side, on the same row.
  expect(leftOf(".ba-pair__side--after")).toBeGreaterThan(
    leftOf(".ba-pair__side--before"),
  );
  expect(topOf(".ba-pair__side--after")).toBeCloseTo(
    topOf(".ba-pair__side--before"),
    0,
  );
});

test("the before and after pair stacks with a down arrow in a narrow column", async () => {
  await page.viewport(375, 900);
  await render(
    <div style={{ width: 288 }}>
      <BeforeAfterPair
        before={BEFORE}
        after={AFTER}
        opName="AddRoundKey"
        round={1}
      />
    </div>,
  );
  expect(getComputedStyle(queryOne(".ba-pair__arrow-right")).display).toBe(
    "none",
  );
  expect(getComputedStyle(queryOne(".ba-pair__arrow-down")).display).not.toBe(
    "none",
  );
  expect(topOf(".ba-pair__side--after")).toBeGreaterThan(
    topOf(".ba-pair__side--before"),
  );
  expect(leftOf(".ba-pair__side--after")).toBeCloseTo(
    leftOf(".ba-pair__side--before"),
    0,
  );
});

test("nothing widens the page at 320, 375, 768, 1024 and 1280 px", async () => {
  for (const width of [320, 375, 768, 1024, 1280]) {
    await page.viewport(width, 900);
    const screen = await render(
      <div style={{ padding: 16, boxSizing: "border-box" }}>
        <AddRoundKeyGrids
          before={BEFORE}
          after={AFTER}
          roundKey={ROUND_KEY}
          round={1}
          onOpenKeySchedule={() => {}}
        />
      </div>,
    );
    const root = document.documentElement;
    expect(root.scrollWidth, `page width at ${width}px`).toBeLessThanOrEqual(
      root.clientWidth,
    );
    await screen.unmount();
  }
  await page.viewport(1280, 900);
});
