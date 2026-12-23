import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import { letterStepsOf } from "../../app/ui/player/Player";
import { TabulaRecta } from "../../app/algorithms/vigenere/views/TabulaRecta";

const TRACE = buildVigenereTrace({
  mode: "encrypt",
  text: "HELLO",
  key: "CIPHER",
});
const LETTERS = letterStepsOf(TRACE);

// A tabula that moves with a step button, so the test can change the step while the grid has focus.
function Harness() {
  const [index, setIndex] = useState(2);
  const step = TRACE.at(index);
  return (
    <>
      <button
        type="button"
        onClick={() => setIndex((i) => Math.min(TRACE.length - 1, i + 1))}
      >
        Next step
      </button>
      <TabulaRecta step={step} letterStep={LETTERS[index] ?? null} />
    </>
  );
}

function readout(): string {
  return document.querySelector(".tabula__readout")?.textContent ?? "";
}

// The one cell in the tab order: the roving grid puts tabindex 0 on the current cell only.
function currentCell(): HTMLElement {
  const cell = document.querySelector<HTMLElement>(
    '.tabula__grid td[tabindex="0"]',
  );
  if (cell === null) {
    throw new Error("the tabula has no tab stop");
  }
  return cell;
}

test("WR-12: the tabula readout follows the step again after the grid was moved", async () => {
  await render(<Harness />);
  currentCell().focus();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  expect(readout()).toContain("Key K (10)");

  await page.getByRole("button", { name: "Next step" }).click();
  await page.getByRole("button", { name: "Next step" }).click();
  // Two steps on, the table follows the step again: the readout no longer names the focused cell.
  expect(readout()).not.toContain("Key K (10)");
});
