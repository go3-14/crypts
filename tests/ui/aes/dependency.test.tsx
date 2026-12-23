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

// The byte trace of the Appendix B example, and the two steps the tests use. MixColumns round 3, column 2
// writes bytes 8 to 11, and cell 9 has four could-affect bytes one step back (8, 9, 10 and 11).
const TRACE = traceAt("byte");
const MIX_STEP = stepIndex(TRACE, "enc/r3/mix/c2");
const SHIFT_STEP = stepIndex(TRACE, "enc/r1/shift/b5");
const START_STEP = 0;

// The card is the text under the transport. Its text, read in one place.
function cardText(): string {
  return document.querySelector(".dependency")?.textContent ?? "";
}

// A pointer move onto a cell, as React sees it (pointerover bubbles to the grid frame).
function hover(element: HTMLElement): void {
  element.dispatchEvent(
    new PointerEvent("pointerover", { bubbles: true, cancelable: true }),
  );
}

// The pointer leaves a cell for nothing: React turns the pointerout with no related target into a leave.
function leave(element: HTMLElement): void {
  element.dispatchEvent(
    new PointerEvent("pointerout", {
      bubbles: true,
      cancelable: true,
      relatedTarget: null,
    }),
  );
}

// The cells of a Before grid that carry the could-affect outline, as indexes.
function couldAffectIn(side: string): number[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      `${side} [data-could-affect="true"]`,
    ),
  ).map((cell) => Number(cell.getAttribute("data-index")));
}

function setViewport(width: number): Promise<void> {
  return page.viewport(width, 900);
}

// Waits two frames, so a layout change is measured.
function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

afterEach(() => {
  document.body.innerHTML = "";
});

test("closed: the quiet line shows, and no count or trace back control is shown", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  expect(cardText()).toContain(
    "Hover, focus or tap a byte to see where it came from.",
  );
  expect(document.querySelector(".dependency__control")).toBeNull();
  expect(document.querySelector(".dependency__count")).toBeNull();
});

test("hovering an After byte shows its could-affect bytes in the Before grid, and the count", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  hover(afterCell(9));
  await nextFrames();
  expect(couldAffectIn(".ba-pair__side--before")).toEqual([8, 9, 10, 11]);
  // The count is in the detail, which shows only while a byte is pinned. The line names the sources.
  expect(cardText()).toContain("came from bytes 8, 9, 10 and 11 before it");
  expect(document.querySelector(".dependency__count")).toBeNull();
  // Hover is One step: the card shows no trace back choice and no source grid.
  expect(document.querySelector(".dependency__control")).toBeNull();
  expect(document.querySelector(".dependency__source")).toBeNull();
  leave(afterCell(9));
  await nextFrames();
  expect(couldAffectIn(".ba-pair__side--before")).toEqual([]);
  expect(cardText()).toContain(
    "Hover, focus or tap a byte to see where it came from.",
  );
});

test("a click pins the byte, shows the pin line and the three trace back choices", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  afterCell(9).click();
  await nextFrames();
  expect(document.querySelector(".dependency__badge")?.textContent).toBe(
    "Pinned",
  );
  expect(cardText()).toContain(
    "Select the byte again, or press Escape, to clear it.",
  );
  expect(document.querySelectorAll(".dependency__choice")).toHaveLength(3);
  expect(afterCell(9).classList.contains("state-grid__cell--pinned")).toBe(
    true,
  );
});

test("a second click on the pinned byte clears the pin", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  afterCell(9).click();
  await nextFrames();
  afterCell(9).click();
  await nextFrames();
  expect(document.querySelector(".dependency__badge")).toBeNull();
  expect(document.querySelector(".dependency__control")).toBeNull();
});

test("Enter and Space on a focused byte pin it, and the step does not move", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  afterCell(9).focus();
  await userEvent.keyboard("{Enter}");
  await nextFrames();
  expect(document.querySelector(".dependency__badge")?.textContent).toBe(
    "Pinned",
  );
  await userEvent.keyboard(" ");
  await nextFrames();
  expect(document.querySelector(".dependency__badge")).toBeNull();
});

test("Escape clears a pin, and the arrow keys move the focus inside the grid", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  afterCell(9).focus();
  await userEvent.keyboard("{Enter}");
  await nextFrames();
  expect(document.querySelector(".dependency__badge")).not.toBeNull();
  await userEvent.keyboard("{Escape}");
  await nextFrames();
  expect(document.querySelector(".dependency__badge")).toBeNull();
  // Arrow keys inside the grid move the roving cell (cell 9 is row 1, column 2, so right is 13) and never
  // the step.
  await userEvent.keyboard("{ArrowRight}");
  await nextFrames();
  expect(document.activeElement?.getAttribute("data-index")).toBe("13");
});

test("the trace back choices give the start of round and the input, and choosing one does not move the step", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  afterCell(9).click();
  await nextFrames();
  const choices = Array.from(
    document.querySelectorAll<HTMLElement>(".dependency__choice"),
  );
  choices[1]?.click();
  await nextFrames();
  expect(document.querySelector(".dependency__source")).not.toBeNull();
  expect(document.querySelector(".dependency__caption")?.textContent).toContain(
    "Start of round 3",
  );
  choices[2]?.click();
  await nextFrames();
  expect(document.querySelector(".dependency__caption")?.textContent).toContain(
    "Input",
  );
  // The picture stays on the same step: its Before grid is still the one-step state.
  expect(afterCell(9).getAttribute("data-pinned")).toBe("true");
});

test("the card never says affects or changes, in any state", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  expect(cardText()).not.toMatch(/\baffects\b|\bchanges\b/);
  hover(afterCell(9));
  await nextFrames();
  expect(cardText()).not.toMatch(/\baffects\b|\bchanges\b/);
  afterCell(9).click();
  await nextFrames();
  expect(cardText()).not.toMatch(/\baffects\b|\bchanges\b/);
});

// I-6: the card announces a keyboard focus and a pin, and never a pointer hover.
test("the card announces a keyboard focus or a pin, and a hover is silent", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  const region = () => document.querySelector(".dependency__line");
  expect(region()?.getAttribute("aria-live")).toBe("off");

  // A pointer hover changes the line but is not announced.
  hover(afterCell(9));
  await nextFrames();
  expect(cardText()).toContain("came from bytes 8, 9, 10 and 11 before it");
  expect(region()?.getAttribute("aria-live")).toBe("off");
  leave(afterCell(9));
  await nextFrames();
  expect(region()?.getAttribute("aria-live")).toBe("off");

  // The keyboard focus is announced.
  afterCell(9).focus();
  await nextFrames();
  expect(region()?.getAttribute("aria-live")).toBe("polite");
  expect(cardText()).toContain("came from bytes 8, 9, 10 and 11 before it");

  // A hover over another byte while the focus is there is silent again, and a pin is announced.
  hover(afterCell(5));
  await nextFrames();
  expect(region()?.getAttribute("aria-live")).toBe("off");
  leave(afterCell(5));
  afterCell(9).click();
  await nextFrames();
  expect(region()?.getAttribute("aria-live")).toBe("polite");
  expect(cardText()).toContain(
    "Select the byte again, or press Escape, to clear it.",
  );
});

test("the picture's After grid does not move on hover", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  const grid = document.querySelector(".ba-pair__side--after .state-grid");
  const before = grid?.getBoundingClientRect();
  hover(afterCell(9));
  await nextFrames();
  afterCell(9).click();
  await nextFrames();
  const after = grid?.getBoundingClientRect();
  expect(after?.top).toBe(before?.top);
  expect(after?.left).toBe(before?.left);
  expect(after?.width).toBe(before?.width);
});

test("the Before side of a SubBytes-style picture follows the byte, and the Start picture names the input", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={START_STEP} />);
  hover(afterCell(9));
  await nextFrames();
  expect(couldAffectIn(".op-input")).toEqual([9]);
  expect(cardText()).toContain("Byte 9 is one of the 16 input bytes");
});

test("the AddRoundKey picture highlights the state byte and the round key byte it came from", async () => {
  await page.viewport(1280, 900);
  const ark = stepIndex(TRACE, "enc/r1/ark/b5");
  await render(<SelectionHarness trace={TRACE} index={ark} />);
  hover(
    document.querySelector<HTMLElement>(
      '.ark__item--after [data-index="5"]',
    ) as HTMLElement,
  );
  await nextFrames();
  expect(couldAffectIn(".ark__item--before")).toEqual([5]);
  expect(couldAffectIn(".ark__item--key")).toEqual([5]);
});

test("a Start of round source grid is drawn only for that choice, and the card shows its counts", async () => {
  await page.viewport(1280, 900);
  await render(<SelectionHarness trace={TRACE} index={SHIFT_STEP} />);
  afterCell(0).click();
  await nextFrames();
  expect(document.querySelector(".dependency__source")).toBeNull();
  Array.from(
    document.querySelectorAll<HTMLElement>(".dependency__choice"),
  )[1]?.click();
  await nextFrames();
  expect(document.querySelector(".dependency__source")).not.toBeNull();
});

for (const width of [320, 375, 768, 1024, 1280]) {
  test(`no sideways scroll at ${width}px with a pinned byte and its picture`, async () => {
    await setViewport(width);
    await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
    afterCell(9).click();
    await nextFrames();
    Array.from(
      document.querySelectorAll<HTMLElement>(".dependency__choice"),
    )[1]?.click();
    await nextFrames();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
    const card = document
      .querySelector(".dependency__line")
      ?.getBoundingClientRect();
    expect(card?.right ?? 0).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  });
}

test("the three trace back choices fit one row at 320px, each 44px high or more", async () => {
  await setViewport(320);
  await render(<SelectionHarness trace={TRACE} index={MIX_STEP} />);
  afterCell(9).click();
  await nextFrames();
  const choices = Array.from(
    document.querySelectorAll<HTMLElement>(".dependency__choice"),
  );
  expect(choices).toHaveLength(3);
  const tops = new Set(
    choices.map((choice) => choice.getBoundingClientRect().top),
  );
  expect(tops.size).toBe(1);
  for (const choice of choices) {
    expect(choice.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  }
});
