// Review fixes for the Hill page (plan 04-40): one frame per matrix column with a Key label, the superscript and
// the legend demo words on the attack map, the shared secondary Solve button and the 2 by 2 scope of the change
// picture.
import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AttackMap } from "../../app/ui/attacks/AttackMap";
import { HILL_ATTACK_ROWS } from "../../app/algorithms/hill/attack-rows";
import { ChangeOneLetter } from "../../app/algorithms/hill/ui/ChangeOneLetter";
import { MatrixSteps } from "../../app/algorithms/hill/ui/MatrixSteps";
import { KnownPlaintextPanel } from "../../app/algorithms/hill/ui/breaks/KnownPlaintextPanel";
import {
  HILL_WORKING_BLOCK,
  HILL_WORKING_KEY,
  HILL_WORKING_TEXT,
} from "../../app/algorithms/hill/examples";

test("matrix: each column has one frame and the grids draw no frame of their own", async () => {
  await render(
    <MatrixSteps matrix={HILL_WORKING_KEY} block={HILL_WORKING_BLOCK} />,
  );
  const labels = Array.from(
    document.querySelectorAll<HTMLElement>(".hill-steps__label"),
  ).map((label) => label.textContent);
  expect(labels).toEqual(["Key", "Block", "Result"]);
  expect(document.querySelectorAll(".hill-steps__frame")).toHaveLength(3);
  for (const grid of Array.from(
    document.querySelectorAll<HTMLElement>(".hill-steps .state-grid"),
  )) {
    expect(getComputedStyle(grid).borderTopWidth).toBe("0px");
  }
});

test("matrix: the key cells are 40px so a 3 by 3 key fits a 320px phone", async () => {
  await render(
    <MatrixSteps
      matrix={[
        [6, 24, 1],
        [13, 16, 10],
        [20, 17, 15],
      ]}
      block="ACT"
    />,
  );
  const cell = document.querySelector<HTMLElement>(
    ".hill-steps .state-grid__cell",
  );
  expect(cell).not.toBeNull();
  expect(cell!.getBoundingClientRect().width).toBeCloseTo(40, 0);
});

test("attack map: K = C P^-1 has a real superscript, and the demo column uses the legend words", async () => {
  await render(<AttackMap rows={HILL_ATTACK_ROWS} />);
  const exploits = document.querySelector<HTMLElement>(
    'td[data-label="Exploits"]',
  );
  expect(exploits?.querySelector("sup")?.textContent).toBe("-1");
  expect(exploits?.textContent).toContain("K = C P-1");
  const demoCells = Array.from(
    document.querySelectorAll<HTMLElement>('td[data-label="Demo"]'),
  ).map((cell) => cell.textContent?.trim());
  expect(demoCells).toEqual(["Live, below", "Text only"]);
});

test("solve: the Solve button is the shared secondary attack button", async () => {
  await render(<KnownPlaintextPanel size={2} text={HILL_WORKING_TEXT} />);
  const solve = page.getByRole("button", { name: "Solve the key" });
  await expect.element(solve).toBeVisible();
  const element = document.querySelector<HTMLElement>(".hill-breaks__solve");
  expect(element?.classList.contains("attack-btn")).toBe(true);
  expect(element?.classList.contains("attack-btn--secondary")).toBe(true);
  // The shared button radius, not the pill radius the page used before.
  expect(getComputedStyle(element!).borderRadius).toBe("12px");
});

test("change: the caption says the picture uses the 2 by 2 working key", async () => {
  await render(
    <ChangeOneLetter matrix={HILL_WORKING_KEY} block={HILL_WORKING_BLOCK} />,
  );
  expect(document.body.textContent).toContain(
    "This picture uses the 2 by 2 working key.",
  );
});
