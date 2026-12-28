import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { RailLeak } from "../../app/algorithms/rail-fence/leak/RailLeak";
import { buildRailTrace } from "../../app/algorithms/rail-fence/trace";
import { RailZigzag } from "../../app/algorithms/rail-fence/ui/RailZigzag";

const WORKED = "WEAREDISCOVEREDFLEEATONCE";
const WORKED_CIPHER = "WECRLTEERDSOEEFEAOCAIVDEN";
const TABLE_NAME = "Zigzag, 3 rails, 25 letters. Rows are rails.";
// The trace has one start step, 25 writing steps (indexes 1 to 25) and 25 reading steps (indexes 26 to 50).
const START = 0;
const MIDDLE_WRITE = 10;
const MIDDLE_READ = 35;
const LAST = 50;

const trace = buildRailTrace({ text: WORKED, rails: 3 });

afterEach(async () => {
  await page.viewport(1280, 900);
});

function renderAt(index: number) {
  return render(<RailZigzag trace={trace} index={index} />);
}

function block(): HTMLElement {
  const found = document.querySelector<HTMLElement>(".rail-zigzag");
  if (found === null) throw new Error("zigzag block is not mounted");
  return found;
}

function svgOf(): SVGSVGElement {
  const svg = block().querySelector<SVGSVGElement>(".rail-zigzag__links");
  if (svg === null) throw new Error("link layer is not mounted");
  return svg;
}

// The link is one path: down from the cell, along the gap under the zigzag, and down to the read-off letter.
function linesOf(): SVGPathElement[] {
  return Array.from(
    svgOf().querySelectorAll<SVGPathElement>("path.rail-zigzag__link"),
  );
}

// The points of the link path, as numbers, in the order the path draws them.
function pointsOf(path: SVGPathElement): number[] {
  return (
    (path.getAttribute("d") ?? "").match(/-?\d+(\.\d+)?/g)?.map(Number) ?? []
  );
}

function letterCells(): HTMLElement[] {
  return Array.from(
    block().querySelectorAll<HTMLElement>(".rail-zigzag__cell--letter"),
  );
}

function currentCell(): HTMLElement | null {
  return block().querySelector<HTMLElement>("[data-current='true']");
}

function cueWords(): string[] {
  return Array.from(
    block().querySelectorAll<HTMLElement>(".rail-zigzag__cue"),
  ).map((cue) => cue.textContent ?? "");
}

function readOffText(): string {
  return (
    block().querySelector<HTMLElement>(".rail-zigzag__readoff")?.textContent ??
    ""
  );
}

// Waits until the one link has been measured for this step, then returns the lines.
async function measuredLines(expected: number): Promise<SVGPathElement[]> {
  await expect
    .poll(() => svgOf().getAttribute("data-measured") === "true")
    .toBe(expected > 0);
  return linesOf();
}

describe("the zigzag follows the step player", () => {
  test("at step 0 no letter is on a rail, the read-off is empty and no line is drawn", async () => {
    await renderAt(START);
    expect(
      Array.from(block().querySelectorAll(".rail-zigzag__rail-name")).map(
        (name) => name.textContent,
      ),
    ).toEqual(["Rail 1", "Rail 2", "Rail 3"]);
    expect(letterCells()).toHaveLength(0);
    // 3 rails by 25 columns is 75 cells, and every one is an unnamed null cell (B-17): a screen reader hears no "empty".
    expect(block().querySelectorAll(".rail-zigzag__cell--null")).toHaveLength(
      75,
    );
    const named = Array.from(
      block().querySelectorAll<HTMLElement>(".rail-zigzag__sr"),
    ).filter((node) => node.textContent === "empty");
    expect(named).toHaveLength(0);
    expect(readOffText()).toBe("");
    expect(currentCell()).toBeNull();
    expect(cueWords()).toEqual([]);
    expect(linesOf()).toHaveLength(0);
  });

  test("at a middle write step the newest letter is outlined with the Writing cue and no line is drawn", async () => {
    await renderAt(MIDDLE_WRITE);
    // Ten letters are on the rails. The tenth is O, and rail 2 holds it.
    expect(letterCells()).toHaveLength(10);
    const current = currentCell();
    expect(current).not.toBeNull();
    expect(current?.classList.contains("rail-zigzag__cell--current")).toBe(
      true,
    );
    expect(current?.textContent?.startsWith("O")).toBe(true);
    expect(cueWords()).toEqual(["Writing"]);
    const cueRow = block().querySelector(".rail-zigzag__cue")?.closest("tr");
    expect(cueRow?.querySelector(".rail-zigzag__rail-name")?.textContent).toBe(
      "Rail 2",
    );
    // Writing draws no link line, and the read-off has no letters yet.
    expect(linesOf()).toHaveLength(0);
    expect(readOffText()).toBe("");
  });

  test("every rail keeps one height at every step, so a cue never makes its row taller", async () => {
    const view = await renderAt(START);
    const measure = () => ({
      heights: Array.from(
        block().querySelectorAll<HTMLElement>("th.rail-zigzag__rail"),
      ).map((rail) => Math.round(rail.getBoundingClientRect().height)),
      rows: Array.from(
        block().querySelectorAll<HTMLElement>(".rail-zigzag__grid tr"),
      ).map((row) => Math.round(row.getBoundingClientRect().height)),
    });
    const reference = measure();
    expect(reference.rows).toHaveLength(3);
    expect(new Set(reference.rows).size).toBe(1);
    for (const index of [MIDDLE_WRITE, MIDDLE_READ, LAST]) {
      await view.rerender(<RailZigzag trace={trace} index={index} />);
      const at = measure();
      expect(at.rows).toEqual(reference.rows);
      expect(at.heights).toEqual(reference.heights);
    }
  });

  test("a read letter is marked by a line under it that stays clear of the letter", async () => {
    await renderAt(MIDDLE_READ);
    const read = block().querySelector<HTMLElement>(
      ".rail-zigzag__cell--letter:has(.rail-zigzag__read-line)",
    );
    expect(read).not.toBeNull();
    const cell = read!.getBoundingClientRect();
    const line = read!
      .querySelector(".rail-zigzag__read-line")!
      .getBoundingClientRect();
    expect(line.height).toBeGreaterThan(0);
    expect(line.height).toBeLessThanOrEqual(3);
    // The line sits in the bottom quarter of the cell, under the letter.
    expect(line.top).toBeGreaterThan(cell.top + cell.height * 0.75);
    expect(line.bottom).toBeLessThanOrEqual(cell.bottom);
    // Painted, not only sized: the line has a colour (a token that is not defined paints nothing, as the first
    // version did) and the topmost element at its centre is the line itself, so nothing covers it.
    const lineEl = read!.querySelector<HTMLElement>(".rail-zigzag__read-line")!;
    const painted = getComputedStyle(lineEl).backgroundColor;
    expect(painted).not.toBe("rgba(0, 0, 0, 0)");
    expect(painted).not.toBe("transparent");
    const hit = document.elementFromPoint(
      line.left + line.width / 2,
      line.top + line.height / 2,
    );
    expect(hit).toBe(lineEl);
  });

  test("at a middle read step the read letters are marked, the letter being read is outlined, and one line is drawn", async () => {
    await renderAt(MIDDLE_READ);
    // Ten ciphertext letters are read, and the line marks each read letter, not only the current one.
    expect(readOffText()).toBe(WORKED_CIPHER.slice(0, 10));
    expect(block().querySelectorAll(".rail-zigzag__read-line")).toHaveLength(
      10,
    );
    expect(currentCell()).not.toBeNull();
    expect(cueWords()).toEqual(["Reading"]);
    const lines = await measuredLines(1);
    expect(lines).toHaveLength(1);
    // The link runs down from the zigzag to the read-off, so its last point is below its first.
    const [x1, y1, , gapY, x2, , , y2] = pointsOf(lines[0] as SVGPathElement);
    expect(y2 ?? 0).toBeGreaterThan(y1 ?? 0);
    expect(gapY ?? 0).toBeGreaterThan(y1 ?? 0);
    expect(x1).not.toBe(x2);
  });

  test("the link drop from the cell being read crosses no letter, and its gap lies under the zigzag box", async () => {
    await renderAt(MIDDLE_READ);
    const [line] = await measuredLines(1);
    // The points are M x1 y1, L x1 gapY, L x2 gapY, L x2 y2.
    const [x1, y1, , gapY] = pointsOf(line as SVGPathElement);
    const origin = block().getBoundingClientRect();
    const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
    if (
      scroller === null ||
      x1 === undefined ||
      y1 === undefined ||
      gapY === undefined
    ) {
      throw new Error("the link has no points");
    }
    const boxBottom = scroller.getBoundingClientRect().bottom - origin.top;
    expect(gapY).toBeGreaterThanOrEqual(boxBottom);
    // Letters are the cells that hold text. None of them may sit in the drop's column below the cell being read.
    const crossing = letterCells().filter((cell) => {
      const box = cell.getBoundingClientRect();
      const centre = box.left + box.width / 2 - origin.left;
      const top = box.top - origin.top;
      return Math.abs(centre - x1) < box.width / 2 && top > y1 && top < gapY;
    });
    expect(crossing).toHaveLength(0);
  });

  test("the last step shows every letter and the read-off reads WECRLTEERDSOEEFEAOCAIVDEN", async () => {
    await renderAt(LAST);
    expect(readOffText()).toBe(WORKED_CIPHER);
    expect(letterCells()).toHaveLength(25);
    expect(block().querySelectorAll(".rail-zigzag__read-line")).toHaveLength(
      25,
    );
    const lines = await measuredLines(1);
    expect(lines).toHaveLength(1);
  });
});

test("at the last step 50 of the 75 cells are empty, and none of them is named", async () => {
  await renderAt(LAST);
  // 3 rails by 25 letters is 75 cells, and 25 of them hold a letter.
  expect(block().querySelectorAll(".rail-zigzag__cell--null")).toHaveLength(50);
  const named = Array.from(
    block().querySelectorAll<HTMLElement>(".rail-zigzag__sr"),
  ).filter((node) => node.textContent === "empty");
  expect(named).toHaveLength(0);
});

test("each ciphertext letter has its read-off place named on its rail", async () => {
  await renderAt(LAST);
  const names = Array.from(
    block().querySelectorAll<HTMLElement>(".rail-zigzag__out"),
  ).map((out) => out.getAttribute("aria-label"));
  expect(names).toHaveLength(25);
  expect(names[0]).toBe("Ciphertext letter 1 is on rail 1, position 1.");
});

test("the read sentence sits above the zigzag, and only the link layer lies between the zigzag and the read-off", async () => {
  await renderAt(LAST);
  const intro = block().querySelector<HTMLElement>(".rail-zigzag__intro");
  const scroll = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  const layer = block().querySelector<HTMLElement>(".rail-zigzag__layer");
  const readoff = block().querySelector<HTMLElement>(".rail-zigzag__readoff");
  expect(intro?.textContent).toBe(
    "Read the rails one after another, from rail 1 to the last rail. The ciphertext is those letters in that order.",
  );
  const followsIntro =
    ((intro as Node).compareDocumentPosition(scroll as Node) &
      Node.DOCUMENT_POSITION_FOLLOWING) !==
    0;
  expect(followsIntro).toBe(true);
  expect(scroll?.nextElementSibling).toBe(layer);
  const readOffBox = layer?.nextElementSibling as HTMLElement | null;
  expect(readOffBox?.classList.contains("rail-zigzag__readoff-scroll")).toBe(
    true,
  );
  expect(readoff?.parentElement).toBe(readOffBox);
});

test("on desktop the read-off is one row, so the link never runs across another letter", async () => {
  await page.viewport(1280, 900);
  await renderAt(LAST);
  const letters = Array.from(
    block().querySelectorAll<HTMLElement>(".rail-zigzag__out"),
  );
  expect(letters).toHaveLength(25);
  const tops = new Set(
    letters.map((letter) => Math.round(letter.getBoundingClientRect().top)),
  );
  expect(tops.size).toBe(1);
});

test("the zigzag has no tab stops and is named for its rails and letters", async () => {
  await renderAt(MIDDLE_READ);
  expect(block().querySelectorAll("[tabindex], a, button, input").length).toBe(
    0,
  );
  const table = page.getByRole("table", { name: TABLE_NAME });
  await expect.element(table).toBeInTheDocument();
});

test("the zigzag and ciphertext letters are named as the screen reader contract says", async () => {
  await renderAt(LAST);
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
  await renderAt(START);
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

test("the zigzag box has the same border and corners as the note panels", async () => {
  await renderAt(START);
  const scroll = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  const style = getComputedStyle(scroll as HTMLElement);
  expect(style.borderRadius).toBe("16px");
  expect(style.borderTopWidth).toBe("1px");
});

test("below 640px the link line is hidden, and above it the line shows", async () => {
  await page.viewport(320, 800);
  await renderAt(MIDDLE_READ);
  await measuredLines(1);
  expect(getComputedStyle(svgOf().parentElement as HTMLElement).display).toBe(
    "none",
  );
  await page.viewport(1280, 900);
  expect(
    getComputedStyle(svgOf().parentElement as HTMLElement).display,
  ).not.toBe("none");
});

test("at 320px the zigzag scrolls inside its own box and the page does not scroll sideways", async () => {
  await page.viewport(320, 800);
  await renderAt(LAST);
  const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  expect(scroller).not.toBeNull();
  expect(getComputedStyle(scroller as HTMLElement).overflowX).toBe("auto");
  expect((scroller as HTMLElement).scrollWidth).toBeGreaterThan(
    (scroller as HTMLElement).clientWidth,
  );
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
});

test("the current letter is brought into view by scrolling the box, not the page", async () => {
  await page.viewport(420, 800);
  // Index 25 writes the last letter, which sits at the far right of the zigzag.
  await renderAt(25);
  const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  await expect
    .poll(() => (scroller as HTMLElement).scrollLeft)
    .toBeGreaterThan(0);
  expect(window.scrollX).toBe(0);
  expect(window.scrollY).toBe(0);
  const cell = currentCell();
  const frame = (scroller as HTMLElement).getBoundingClientRect();
  const rect = (cell as HTMLElement).getBoundingClientRect();
  expect(rect.right).toBeLessThanOrEqual(frame.right);
  expect(rect.left).toBeGreaterThanOrEqual(frame.left);
});

test("the link line fades in over 200ms each time its step is shown", async () => {
  await renderAt(MIDDLE_READ);
  const [line] = await measuredLines(1);
  expect(getComputedStyle(line as SVGPathElement).animationDuration).toBe(
    "0.2s",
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
    "Equal counts do not show the rail count. Trying every count does.",
  );
});

// The zigzag column at 1280px on the page: the player's left column, measured on the built page.
const DESKTOP_COLUMN_PX = 704;

test("at 1280px all 25 letters of the working example fit the zigzag column without scrolling", async () => {
  await page.viewport(1280, 900);
  await render(
    <div style={{ width: `${DESKTOP_COLUMN_PX}px` }}>
      <RailZigzag trace={trace} index={LAST} />
    </div>,
  );
  const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  if (scroller === null) throw new Error("no scroll box");
  expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth);
});

test("at 320px the current letter keeps half a cell clear of the right edge once scrolled to", async () => {
  await page.viewport(320, 800);
  // Index 25 writes the last letter, which sits at the far right of the zigzag.
  await renderAt(25);
  const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  if (scroller === null) throw new Error("no scroll box");
  await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
  const cell = currentCell();
  if (cell === null) throw new Error("no current cell");
  const rect = cell.getBoundingClientRect();
  const visibleRight =
    scroller.getBoundingClientRect().left +
    scroller.clientLeft +
    scroller.clientWidth;
  expect(visibleRight - rect.right).toBeGreaterThanOrEqual(rect.width / 2 - 1);
});

test("at 320px a rail label covers the box's left edge, so no scrolled cell shows beside it", async () => {
  await page.viewport(320, 800);
  await renderAt(LAST);
  const scroller = block().querySelector<HTMLElement>(".rail-zigzag__scroll");
  if (scroller === null) throw new Error("no scroll box");
  await expect.poll(() => scroller.scrollLeft).toBeGreaterThan(0);
  const label = block().querySelector<HTMLElement>("th");
  if (label === null) throw new Error("no rail label");
  const rect = label.getBoundingClientRect();
  const frame = scroller.getBoundingClientRect();
  const hit = document.elementFromPoint(
    frame.left + scroller.clientLeft + 2,
    rect.top + rect.height / 2,
  );
  expect(hit?.closest("th")).toBe(label);
});

test("each ciphertext letter is a named image, so its aria-label has a role (B-09)", async () => {
  await renderAt(LAST);
  const named = block().querySelectorAll(
    '[role="img"][aria-label^="Ciphertext letter"]',
  );
  expect(named).toHaveLength(25);
  expect(named[0]?.getAttribute("aria-label")).toMatch(
    /^Ciphertext letter 1 is on rail \d, position \d+\.$/,
  );
});
