import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { labModel } from "../../app/lab/model";
import { HeatmapSection } from "../../app/lab/sections/HeatmapSection";
import { DigramSection } from "../../app/lab/sections/DigramSection";
import { LetterSection } from "../../app/lab/sections/LetterSection";
import {
  KeyLengthSection,
  keyLengthPeak,
} from "../../app/lab/sections/MeasureSection";
import {
  blockPairCounts,
  blockPairTotal,
  blockTripleCounts,
  blockTripleTotal,
  topBlocks,
} from "../../app/lab/sections/digramBlocks";
import { measureLetters } from "../../app/lab/sections/viewStats";
import reference from "../../app/lab/data/english-digram-reference.json";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";

// Plan 04-25: the lab views that show the nine identification measurements. The first three tests pin
// the Phase 3 defaults (Open Item 31). The rest test each view, its readouts and its counts.

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const model = labModel(ANALYSIS_EXAMPLE.ciphertext);
const stats = measureLetters(model.letters);

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

// One line per cell: its position, its name and its fill, in grid order.
function gridSummary(container: HTMLElement): string {
  return Array.from(
    container.querySelectorAll('[role="gridcell"]'),
    (cell) =>
      `${cell.getAttribute("data-cell")} | ${cell.getAttribute("aria-label")} | ${cell.querySelector("[data-visible]")?.getAttribute("style") ?? ""}`,
  ).join("\n");
}

function optionNamed(container: HTMLElement, label: string): HTMLButtonElement {
  const found = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === label,
  );
  if (found === undefined) {
    throw new Error(`no option named ${label}`);
  }
  return found;
}

function cellNamed(container: HTMLElement, row: number, col: number): string {
  return (
    container
      .querySelector(`[data-cell="${row},${col}"]`)
      ?.getAttribute("aria-label") ?? ""
  );
}

// The text of every view readout in the section, in reading order.
function readouts(container: HTMLElement): string[] {
  return Array.from(
    container.querySelectorAll(".lab-view-readout, .lab-letters__readouts p"),
    (element) => element.textContent ?? "",
  );
}

function barLetters(container: HTMLElement): string[] {
  return Array.from(
    container.querySelectorAll("rect[data-letter]"),
    (bar) => bar.getAttribute("data-letter") ?? "",
  );
}

test("the default digram view draws the Phase 3 grid, cell names and fills", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  expect(container.querySelectorAll('[role="gridcell"]').length).toBe(676);
  expect(gridSummary(container)).toMatchSnapshot();
});

test("the default digram view has the Phase 3 cell readout before any cell is focused", async () => {
  // Another test file can leave the shared mouse where a cell is drawn, so the pointer is switched off here.
  const { container } = await render(
    <div style={{ pointerEvents: "none" }}>
      <HeatmapSection model={model} />
    </div>,
  );
  const readout = container.querySelector('[data-testid="heatmap-readout"]');
  expect(readout?.textContent).toBe(
    "Move over a cell, or focus it with the arrow keys, to see its count.",
  );
});

test("the default trigram list is the Phase 3 list of the ten most common trigrams", async () => {
  const { container } = await render(<DigramSection model={model} />);
  const rows = Array.from(
    container
      .querySelectorAll("table.leak-table")[1]
      ?.querySelectorAll("tbody tr") ?? [],
  ).map((row) => row.textContent ?? "");
  expect(rows.length).toBe(10);
  expect(rows.join("\n")).toMatchSnapshot();
});

test("the default digram view reads the mean pair score beside the English reference", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  expect(readouts(container)).toEqual([
    `Mean pair score: ${stats.digPer?.toFixed(3)}. English reference: ${reference.meanPairScore.toFixed(3)}, measured on Moby-Dick, the book the pair table comes from. Closer to the reference is closer to English.`,
  ]);
});

test("the pair view offers the three options, and the first is chosen", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  const group = container.querySelector(
    '[role="group"][aria-label="Read pairs as"]',
  );
  expect(group).not.toBeNull();
  expect(
    optionNamed(container, "Every neighbouring pair").getAttribute(
      "aria-pressed",
    ),
  ).toBe("true");
  expect(
    optionNamed(container, "Blocks of two from letter 1").getAttribute(
      "aria-pressed",
    ),
  ).toBe("false");
  expect(
    optionNamed(container, "Blocks of two from letter 2").getAttribute(
      "aria-pressed",
    ),
  ).toBe("false");
});

test("blocks from letter 1 redraw the grid from block counts and read the block statistics", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  await userEvent.click(optionNamed(container, "Blocks of two from letter 1"));

  const blocks = blockPairTotal(model.letters, 0);
  const counts = blockPairCounts(model.letters, 0);
  await expect
    .poll(() => cellNamed(container, 0, 1))
    .toBe(
      `A then B: ${counts[0]?.[1] ?? 0} ${counts[0]?.[1] === 1 ? "time" : "times"}, ${(
        (100 * (counts[0]?.[1] ?? 0)) /
        blocks
      ).toFixed(1)} percent of ${blocks} blocks.`,
    );
  expect(readouts(container)).toEqual([
    `Chance that two blocks match: ${stats.blk2e?.toFixed(4)}.`,
    `Share of blocks that are double letters: ${stats.dbl2e?.toFixed(4)}. The marked diagonal holds these blocks.`,
  ]);
});

test("the diagonal of a block view is outlined at 2px, and the other cells are not", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  await userEvent.click(optionNamed(container, "Blocks of two from letter 1"));
  const square = (row: number, col: number) =>
    container.querySelector(`[data-cell="${row},${col}"] .heatmap26__square`);
  await expect
    .poll(() => {
      const element = square(3, 3);
      return element === null ? "" : getComputedStyle(element).strokeWidth;
    })
    .toBe("2px");
  const offDiagonal = square(3, 4);
  expect(
    offDiagonal === null ? "" : getComputedStyle(offDiagonal).strokeWidth,
  ).not.toBe("2px");
});

test("blocks from letter 2 read their own match chance and say double letters are measured from letter 1", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  await userEvent.click(optionNamed(container, "Blocks of two from letter 2"));
  await expect.poll(() => readouts(container).length).toBe(2);
  expect(readouts(container)).toEqual([
    `Chance that two blocks match: ${stats.blk2o?.toFixed(4)}.`,
    "Double letters are measured only for blocks from letter 1.",
  ]);
});

test("the trigram view lists the ten most common blocks of three and reads their match chance", async () => {
  const { container } = await render(<DigramSection model={model} />);
  await userEvent.click(
    optionNamed(container, "Blocks of three from letter 1"),
  );

  const expected = topBlocks(
    blockTripleCounts(model.letters),
    blockTripleTotal(model.letters),
    10,
  );
  await expect
    .poll(
      () =>
        container
          .querySelectorAll("table.leak-table")[1]
          ?.querySelectorAll("tbody tr").length,
    )
    .toBe(10);
  const firstRow = container
    .querySelectorAll("table.leak-table")[1]
    ?.querySelector("tbody tr");
  expect(firstRow?.textContent).toContain(expected[0]?.ngram ?? "");
  expect(
    container.querySelector('[data-testid="trigram-view-readout"]')
      ?.textContent,
  ).toBe(`Chance that two blocks match: ${stats.blk3?.toFixed(4)}.`);
});

test("the letter bars keep A to Z order by default and have no sorted readouts", async () => {
  const { container } = await render(<LetterSection model={model} />);
  expect(barLetters(container)).toEqual(LETTERS.split(""));
  expect(
    container.querySelector('[data-testid="letter-view-readout"]'),
  ).toBeNull();
});

test("largest first sorts the bars, sorts the English line the same way, and reads the two measures", async () => {
  const { container } = await render(<LetterSection model={model} />);
  await userEvent.click(optionNamed(container, "Largest first"));

  const percentages = model.percentages ?? [];
  const firstLetter = LETTERS[percentages.indexOf(Math.max(...percentages))];
  await expect.poll(() => barLetters(container)[0]).toBe(firstLetter);
  const shares = barLetters(container).map(
    (letter) => percentages[LETTERS.indexOf(letter)] ?? 0,
  );
  for (let i = 1; i < shares.length; i++) {
    expect(shares[i]).toBeLessThanOrEqual(shares[i - 1] ?? 0);
  }
  expect(container.querySelector("path[data-reference]")).not.toBeNull();
  expect(readouts(container)).toEqual([
    `Sorted letter spread: ${stats.sortedL1?.toFixed(2)} percentage points from English, sorted the same way.`,
    `Chi-squared per letter against English: ${stats.chi2n?.toFixed(4)}.`,
  ]);
});

test("the key-length readout names the peak for key lengths 2 to 20, with the same value as the statistic", async () => {
  const { container } = await render(<KeyLengthSection model={model} />);
  const peak = keyLengthPeak(model.keyLength.scores);
  expect(peak).not.toBeNull();
  expect(peak?.length).toBeGreaterThanOrEqual(2);
  expect(peak?.length).toBeLessThanOrEqual(20);
  expect(
    container.querySelector('[data-testid="key-length-readout"]')?.textContent,
  ).toBe(
    `Key-length peak: ${peak?.value.toFixed(4)} at key length ${peak?.length}, the highest value for key lengths 2 to 20.`,
  );
  expect(peak?.value.toFixed(4)).toBe(stats.peak?.toFixed(4));
});

test("the key-length peak leaves length 1 out, and the shorter length wins a tie", () => {
  expect(
    keyLengthPeak([
      { length: 1, meanIoc: 0.9 },
      { length: 2, meanIoc: 0.05 },
      { length: 3, meanIoc: 0.05 },
    ]),
  ).toEqual({ length: 2, value: 0.05 });
  expect(
    keyLengthPeak([
      { length: 1, meanIoc: 0.9 },
      { length: 2, meanIoc: null },
    ]),
  ).toBeNull();
});

test("the view choices are reachable by Tab and move with the arrow keys", async () => {
  const { container } = await render(<HeatmapSection model={model} />);
  const first = optionNamed(container, "Every neighbouring pair");
  first.focus();
  await userEvent.keyboard("{ArrowRight}");
  await expect
    .poll(() => document.activeElement?.textContent?.trim())
    .toBe("Blocks of two from letter 1");
});
