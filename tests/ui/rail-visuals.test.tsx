import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { RailLeak } from "../../app/algorithms/rail-fence/leak/RailLeak";
import { RailZigzag } from "../../app/algorithms/rail-fence/ui/RailZigzag";

const WORKED = "WEAREDISCOVEREDFLEEATONCE";
const WORKED_CIPHER = "WECRLTEERDSOEEFEAOCAIVDEN";
const TABLE_NAME = "Zigzag, 3 rails, 25 letters. Rows are rails.";

afterEach(async () => {
  await page.viewport(1280, 900);
});

function block(): HTMLElement {
  const found = document.querySelector<HTMLElement>(".rail-zigzag");
  if (found === null) throw new Error("zigzag block is not mounted");
  return found;
}

// Waits until the link lines have been measured, then returns them.
async function measuredLines(): Promise<SVGLineElement[]> {
  const svg = block().querySelector<SVGSVGElement>(".rail-zigzag__links");
  if (svg === null) throw new Error("link layer is not mounted");
  await expect.poll(() => svg.getAttribute("data-measured")).toBe("true");
  return Array.from(svg.querySelectorAll<SVGLineElement>("line"));
}

test("the zigzag has rows Rail 1 to Rail 3 and each empty cell is named empty", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  const rows = Array.from(
    block().querySelectorAll<HTMLElement>("th[scope='row']"),
  );
  expect(rows.map((row) => row.textContent)).toEqual([
    "Rail 1",
    "Rail 2",
    "Rail 3",
  ]);
  const empties = Array.from(
    block().querySelectorAll<HTMLElement>(".rail-zigzag__empty"),
  );
  // 3 rails by 25 letters is 75 cells, and 25 of them hold a letter.
  expect(empties).toHaveLength(50);
  expect(empties.every((empty) => empty.textContent === "empty")).toBe(true);
});

test("the read-off reads WECRLTEERDSOEEFEAOCAIVDEN", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  const readoff = block().querySelector<HTMLElement>(".rail-zigzag__readoff");
  expect(readoff?.textContent).toBe(WORKED_CIPHER);
});

test("each ciphertext letter has a link line from its zigzag cell", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  const lines = await measuredLines();
  expect(lines).toHaveLength(25);
  for (const line of lines) {
    // A link runs down from the zigzag to the read-off, so its end is below its start.
    expect(Number(line.getAttribute("y2"))).toBeGreaterThan(
      Number(line.getAttribute("y1")),
    );
    expect(Number.isFinite(Number(line.getAttribute("x1")))).toBe(true);
  }
});

test("the zigzag has no tab stops and is named for its rails and letters", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  expect(block().querySelectorAll("[tabindex], a, button, input").length).toBe(
    0,
  );
  const table = page.getByRole("table", { name: TABLE_NAME });
  await expect.element(table).toBeInTheDocument();
});

test("the zigzag and ciphertext letters are named as the screen reader contract says", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  // The first ciphertext letter comes from rail 1, which holds the first letter of the text.
  await expect
    .element(
      page.getByLabelText("Ciphertext letter 1 is on rail 1, position 1."),
    )
    .toBeInTheDocument();
  await expect
    .element(
      page.getByLabelText("Ciphertext letter 25 is on rail 3, position 23."),
    )
    .toBeInTheDocument();
});

test("the zigzag copy is the UI-SPEC copy", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  const texts = Array.from(block().querySelectorAll<HTMLElement>("p")).map(
    (p) => p.textContent,
  );
  expect(texts).toContain(
    "Read the rails one after another, from rail 1 to the last rail. The ciphertext is those letters in that order.",
  );
  expect(texts).toContain(
    "The letters go down and up the rails. Reading row by row gives the ciphertext.",
  );
});

test("the leak picture draws two charts with identical counts on one scale", async () => {
  await render(<RailLeak text={WORKED} rails={3} />);
  const figures = document.querySelectorAll<HTMLElement>("figure.letter-bars");
  const barsOf = (index: number) =>
    Array.from(
      figures[index]?.querySelectorAll<SVGRectElement>("rect[data-letter]") ??
        [],
    );
  const plainBars = barsOf(0);
  const cipherBars = barsOf(1);
  expect(plainBars).toHaveLength(26);
  expect(cipherBars).toHaveLength(26);
  const heights = (bars: SVGRectElement[]) =>
    bars.map((bar) => bar.getAttribute("height"));
  expect(heights(cipherBars)).toEqual(heights(plainBars));

  const ticks = Array.from(
    document.querySelectorAll<SVGTextElement>("figure.letter-bars"),
  ).map((figure) =>
    Array.from(figure.querySelectorAll("[data-tick]")).map(
      (tick) => tick.textContent,
    ),
  );
  expect(ticks[0]).toEqual(ticks[1]);
});

test("the leak picture states its charts, summary, caption and limits", async () => {
  await render(<RailLeak text={WORKED} rails={3} />);
  const figures = Array.from(document.querySelectorAll("figure.letter-bars"));
  expect(
    figures.map((figure) => figure.querySelector(".label-muted")?.textContent),
  ).toEqual([
    "Plaintext letter counts",
    "Ciphertext letter counts, same letters",
  ]);
  const summary = document.querySelector(
    ".rail-leak > p.leak-sr-only",
  )?.textContent;
  // E is the most common letter in the worked text: it appears 7 times.
  expect(summary).toBe(
    "Plaintext and ciphertext have the same letter counts. E is the most common letter, 7 times.",
  );
  expect(document.querySelector(".rail-leak__caption")?.textContent).toBe(
    "The two charts are the same. Letter frequency analysis, which breaks substitution, finds nothing here.",
  );
  expect(document.querySelector(".rail-leak__limits")?.textContent).toBe(
    "Equal counts do not show the rail count. Only the zigzag and the search find it.",
  );
});

test("at 320px the zigzag scrolls inside its own box and the page does not scroll sideways", async () => {
  await page.viewport(320, 800);
  await render(<RailZigzag rails={3} text={WORKED} />);
  const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  expect(scroller).not.toBeNull();
  expect(getComputedStyle(scroller as HTMLElement).overflowX).toBe("auto");
  expect((scroller as HTMLElement).scrollWidth).toBeGreaterThan(
    (scroller as HTMLElement).clientWidth,
  );
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

test("the link lines fade in over 200ms", async () => {
  await render(<RailZigzag rails={3} text={WORKED} />);
  await measuredLines();
  const svg = block().querySelector<SVGSVGElement>(".rail-zigzag__links");
  expect(getComputedStyle(svg as SVGSVGElement).transitionDuration).toBe(
    "0.2s",
  );
});
