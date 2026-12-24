import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { CaesarKeyArea } from "../../app/algorithms/caesar/ui/CaesarKeyArea";
import { ShiftWheel } from "../../app/algorithms/caesar/ui/ShiftWheel";
import { CAESAR_KEY_ROWS } from "../../app/algorithms/caesar/keyRows";
import { PlayerProvider, usePlayer } from "../../app/ui/player/PlayerProvider";

// The key area with its own state, as the page holds it. The shift starts at the working example's 3.
function KeyAreaHarness({ initial = 3 }: { initial?: number }) {
  const [shift, setShift] = useState(initial);
  return <CaesarKeyArea shift={shift} onShiftChange={setShift} />;
}

function thumb() {
  return page.getByRole("slider", { name: "Shift" });
}

// The player reads its step index from the store. The harness shows it, so a key test can see it move.
function PlayerHarness() {
  const index = usePlayer((state) => state.index);
  return (
    <>
      <p data-testid="step-index">{index}</p>
      <KeyAreaHarness />
      <div data-testid="outside" tabIndex={-1}>
        Outside the Slider
      </div>
    </>
  );
}

test("the Slider is named Shift and its value text reads Shift 3 (D). H becomes K.", async () => {
  await render(<KeyAreaHarness />);
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "3");
  await expect
    .element(thumb())
    .toHaveAttribute("aria-valuetext", "Shift 3 (D). H becomes K.");
});

test("arrow keys, Home, End and Page keys move the shift by the documented amounts", async () => {
  await render(<KeyAreaHarness />);
  await thumb().element().focus();

  await userEvent.keyboard("{ArrowRight}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "4");

  await userEvent.keyboard("{ArrowUp}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "5");

  await userEvent.keyboard("{ArrowLeft}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "4");

  await userEvent.keyboard("{ArrowDown}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "3");

  await userEvent.keyboard("{End}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "25");

  await userEvent.keyboard("{Home}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "0");

  await userEvent.keyboard("{PageUp}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "5");

  await userEvent.keyboard("{PageDown}");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "0");
});

test("the Decrease shift and Increase shift buttons move by 1 and are at least 40 pixels high", async () => {
  await render(<KeyAreaHarness />);
  const increase = page.getByRole("button", { name: "Increase shift" });
  const decrease = page.getByRole("button", { name: "Decrease shift" });

  await increase.click();
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "4");

  await decrease.click();
  await decrease.click();
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "2");

  const height = decrease.element().getBoundingClientRect().height;
  expect(height).toBeGreaterThanOrEqual(40);
});

test("the wheel ring is hidden from assistive technology", async () => {
  await render(<ShiftWheel shift={3} />);
  const ring = document.querySelector("svg.shift-wheel");
  expect(ring).not.toBeNull();
  expect(ring?.getAttribute("aria-hidden")).toBe("true");
});

test("the player step key does not advance the step while the Shift Slider has focus", async () => {
  await render(
    <PlayerProvider lastIndex={10}>
      <PlayerHarness />
    </PlayerProvider>,
  );
  const stepIndex = page.getByTestId("step-index");

  await thumb().element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(stepIndex).toHaveTextContent("0");
  await expect.element(thumb()).toHaveAttribute("aria-valuenow", "4");

  // Control: the same key moves the player when focus is outside the Slider.
  await page.getByTestId("outside").element().focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect.element(stepIndex).toHaveTextContent("1");
});

test("the keyboard map rows for the Caesar page keep every Phase 1 row and add the wheel rows", () => {
  const rows = CAESAR_KEY_ROWS.map(([key]) => key);
  for (const key of [
    "Space",
    "Right arrow",
    "Left arrow",
    "Home",
    "End",
    "Up arrow",
    "Down arrow",
    "Escape",
    "?",
  ]) {
    expect(rows).toContain(key);
  }
  expect(
    rows.some((key) => key.includes("Shift") || key.includes("wheel Slider")),
  ).toBe(true);
  expect(rows.filter((key) => key.includes("wheel Slider")).length).toBe(4);
});
