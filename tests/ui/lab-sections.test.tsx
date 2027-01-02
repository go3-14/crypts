import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import LabRoute from "../../app/routes/lab";
import { labModel } from "../../app/lab/model";
import { LetterSection } from "../../app/lab/sections/LetterSection";
import { DigramSection } from "../../app/lab/sections/DigramSection";
import {
  MeasureSection,
  KeyLengthSection,
} from "../../app/lab/sections/MeasureSection";
import { RepeatSection } from "../../app/lab/sections/RepeatSection";
import { AutocorrelationSection } from "../../app/lab/sections/AutocorrelationSection";
import { HeatmapSection } from "../../app/lab/sections/HeatmapSection";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";

// Twelve words with no repeated letter run between them, so every word repeats as its own sequence.
const WORDS = [
  "quartz",
  "fjord",
  "zephyr",
  "vexing",
  "jumbo",
  "kiosk",
  "nymph",
  "glyph",
  "bwana",
  "crwth",
  "dhows",
  "pygmy",
];

// Each word appears twice. The letters after it differ between the copies, so each word is its own
// repeated sequence and the repeats are not joined into one long run. Spaces are not counted.
const REPEATED_TEXT =
  WORDS.map((word, index) => `${word}QX${"ABCDEFGHIJKL"[index]}`).join(" ") +
  " " +
  WORDS.map((word, index) => `${word}ZV${"MNOPQRSTUVWX"[index]}`).join(" ");

function bodyText(): string {
  return document.body.textContent ?? "";
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
  // A test that hovers a cell leaves the pointer there, and the next test draws its grid under it. On a busy machine
  // the browser can report that hover late, after the test has changed the text. So each test starts in the corner.
  await userEvent.hover(document.documentElement, {
    position: { x: 0, y: 0 },
    force: true,
  });
});

test("the letter section shows one bar and one row for a single letter, with no percentage for the other 25", async () => {
  const { container } = await render(<LetterSection model={labModel("e")} />);
  const rows = container.querySelectorAll("table.leak-table tbody tr");
  expect(rows.length).toBe(1);
  expect(rows[0]?.querySelector("td")?.textContent).toBe("E");
  const summary = container.querySelector(".leak-sr-only")?.textContent ?? "";
  expect(summary).toBe("E is the most common letter, 100.0 percent.");
  // The chart still has 26 bars, and only the typed letter has height.
  const bars = container.querySelectorAll<SVGRectElement>("rect[data-letter]");
  expect(bars.length).toBe(26);
  const heights = Array.from(bars, (bar) => Number(bar.getAttribute("height")));
  expect(heights.filter((h) => h > 0).length).toBe(1);
});

test("the letter section lists all 26 letters once there is more than one letter", async () => {
  const { container } = await render(
    <LetterSection model={labModel("attack at dawn")} />,
  );
  expect(container.querySelectorAll("table.leak-table tbody tr").length).toBe(
    26,
  );
});

test("the digram and trigram lists show their empty copy for a single letter", async () => {
  const { container } = await render(<DigramSection model={labModel("a")} />);
  const copy = Array.from(
    container.querySelectorAll(".label-muted"),
    (el) => el.textContent ?? "",
  );
  expect(
    copy.filter((text) => text === "Not enough letters for pairs yet."),
  ).toHaveLength(2);
  expect(container.querySelectorAll("table.leak-table").length).toBe(0);
});

test("two letters make one digram and still no trigram", async () => {
  const { container } = await render(<DigramSection model={labModel("ab")} />);
  const digramRows = Array.from(
    container.querySelectorAll("table.leak-table tbody tr"),
  );
  // The two letters make one digram, and no trigram exists, so only the digram table has a row.
  expect(digramRows.length).toBe(1);
  expect(digramRows[0]?.querySelector(".lab-pairs__gram")?.textContent).toBe(
    "AB",
  );
  const copy = Array.from(
    container.querySelectorAll(".label-muted"),
    (el) => el.textContent ?? "",
  );
  expect(copy).toContain("Not enough letters for pairs yet.");
});

test("the measure section shows the index and entropy with their reference values and the reference wording", async () => {
  await render(
    <MeasureSection model={labModel("the quick brown fox jumps over")} />,
  );
  const text = bodyText();
  expect(text).toContain("Index of coincidence: ");
  expect(text).toContain(
    "English 0.0667, a reference value used on every page.",
  );
  expect(text).toContain("Random 0.0385.");
  expect(text).toContain("bits per letter.");
  expect(text).toContain("Random 4.700 bits, the maximum for 26 letters.");
  expect(text).toContain("measured on two English books");
});

test("the measure section shows the empty copy for a text with fewer than two letters", async () => {
  const { container } = await render(<MeasureSection model={labModel("a")} />);
  expect(container.textContent).toContain("Nothing to analyse yet.");
  expect(container.querySelector(".lab-ioc-scale")).toBeNull();
});

test("the repeats section shows the empty copy when no repeat exists", async () => {
  await render(<RepeatSection model={labModel("abcdefg")} />);
  expect(bodyText()).toContain("No repeats found");
  expect(bodyText()).toContain(
    "Repeated sequences of 3 or more letters are needed. Try a longer text.",
  );
});

test("the repeats section lists the first 10 repeats and a Show all control for more", async () => {
  const model = labModel(REPEATED_TEXT);
  expect(model.repeats.length).toBeGreaterThan(10);
  const { container } = await render(<RepeatSection model={model} />);
  const rows = () =>
    container.querySelectorAll("table.leak-table tbody tr").length;
  expect(rows()).toBe(10);
  const showAll = Array.from(container.querySelectorAll("button")).find(
    (button) => button.textContent === `Show all ${model.repeats.length}`,
  );
  expect(showAll).toBeDefined();
  showAll?.click();
  await expect.poll(rows).toBe(model.repeats.length);
});

test("the repeats section names distances as evidence of a repeat, not a key length result", async () => {
  const { container } = await render(
    <RepeatSection model={labModel(REPEATED_TEXT)} />,
  );
  expect(container.textContent).toContain(
    "the distances are evidence, not a result.",
  );
  expect(container.textContent).toContain("Distances");
});

test("no lab measure calls the index, entropy or any flat result a cipher identifier or a proof of security", async () => {
  const text = "the quick brown fox jumps over the lazy dog ".repeat(4);
  const model = labModel(text);
  await render(
    <>
      <LetterSection model={model} />
      <DigramSection model={model} />
      <MeasureSection model={model} />
      <RepeatSection model={model} />
      <KeyLengthSection model={model} />
      <AutocorrelationSection model={model} />
      <HeatmapSection model={model} />
    </>,
  );
  const copy = bodyText();
  expect(copy).not.toMatch(/cipher identifier|identifies? the cipher/i);
  expect(copy).not.toMatch(/proves?\b[^.]*secur/i);
  expect(copy).not.toMatch(/secure cipher|cipher is secure/i);
});

function cellByPair(row: number, col: number): HTMLElement {
  const cell = document.querySelector<HTMLElement>(
    `[data-cell="${row},${col}"]`,
  );
  if (!cell) {
    throw new Error(`no cell ${row},${col}`);
  }
  return cell;
}

function readoutText(): string {
  return (
    document.querySelector('[data-testid="heatmap-readout"]')?.textContent ?? ""
  );
}

test("the autocorrelation chart shows lags 1 to 20 with the English line and the random line", async () => {
  const { container } = await render(
    <AutocorrelationSection model={labModel(ANALYSIS_EXAMPLE.ciphertext)} />,
  );
  expect(container.querySelectorAll("rect[data-lag]").length).toBe(20);
  expect(container.querySelector("path[data-english]")).not.toBeNull();
  expect(container.querySelector("line[data-random]")).not.toBeNull();
  // The English line is drawn per distance from the stored values, so it is not one flat value.
  const d =
    container.querySelector("path[data-english]")?.getAttribute("d") ?? "";
  const segments = d.split("M").filter((part) => part.length > 0);
  expect(segments.length).toBe(20);
  const heights = new Set(segments.map((part) => part.split(" ")[1]));
  expect(heights.size).toBeGreaterThan(1);
});

test("an autocorrelation bar above 10 percent is drawn to its value, and the axis grows (C-03)", async () => {
  const { container } = await render(
    <AutocorrelationSection model={labModel("a".repeat(50))} />,
  );
  // Every distance matches in full, so each bar reaches the top of the axis, which now reads 100 percent.
  const bars = Array.from(
    container.querySelectorAll<SVGRectElement>("rect[data-lag]"),
  );
  expect(bars.length).toBe(20);
  const tops = new Set(bars.map((bar) => Number(bar.getAttribute("y"))));
  expect(tops).toEqual(new Set([12]));
  expect(container.textContent).toContain("1.00");
});

test("an index of coincidence above the picture's scale stays in the picture, with a marker at the edge (C-04)", async () => {
  const { container } = await render(
    <MeasureSection model={labModel("a".repeat(50))} />,
  );
  const marker = container.querySelector<SVGLineElement>(
    'line[data-clamped="high"]',
  );
  expect(marker).not.toBeNull();
  const x = Number(marker?.getAttribute("x1"));
  expect(x).toBeGreaterThan(0);
  expect(x).toBeLessThanOrEqual(720);
  expect(container.querySelector("polygon")).not.toBeNull();
});

test("a lag with no pairs has no bar and says not enough letters, not zero", async () => {
  const { container } = await render(
    <AutocorrelationSection model={labModel("abc")} />,
  );
  expect(container.querySelector('rect[data-lag="3"]')).toBeNull();
  expect(container.querySelector('rect[data-lag="1"]')).not.toBeNull();
  const rowThree = Array.from(
    container.querySelectorAll("table.leak-table tbody tr"),
  )[2];
  expect(rowThree?.textContent).toContain("Not enough letters");
});

test("the autocorrelation text alternative names the largest match rate", async () => {
  const { container } = await render(
    <AutocorrelationSection model={labModel(ANALYSIS_EXAMPLE.ciphertext)} />,
  );
  const summary = container.querySelector(".leak-sr-only")?.textContent ?? "";
  expect(summary).toMatch(
    /^The largest match rate is at distance \d+, \d+\.\d percent\.$/,
  );
});

test("the key length chart uses the candidate key length mark and lists lengths 1 to 20", async () => {
  const { container } = await render(
    <KeyLengthSection model={labModel(ANALYSIS_EXAMPLE.ciphertext)} />,
  );
  expect(container.textContent).toContain("Candidate key length");
  expect(container.querySelectorAll("table.leak-table tbody tr").length).toBe(
    20,
  );
  expect(container.querySelectorAll("rect[data-bar]").length).toBeGreaterThan(
    0,
  );
});

test("the heatmap names the pair and its exact count when a cell takes keyboard focus", async () => {
  await render(<HeatmapSection model={labModel("attack at dawn")} />);
  expect(cellByPair(0, 19).getAttribute("aria-label")).toBe(
    "A then T: 2 times, 18.2 percent of 11 pairs.",
  );
  cellByPair(0, 19).focus();
  await expect.poll(readoutText).toBe("AT: 2 times, 18.2 percent of 11 pairs.");
  const live = document
    .querySelector('[data-testid="heatmap-readout"]')
    ?.getAttribute("aria-live");
  expect(live).toBe("polite");
});

test("a pointer hover updates the readout without a polite announcement", async () => {
  await render(<HeatmapSection model={labModel("attack at dawn")} />);
  await userEvent.hover(cellByPair(0, 0));
  await expect.poll(readoutText).toBe("AA: 0 times, 0.0 percent of 11 pairs.");
  const live = document
    .querySelector('[data-testid="heatmap-readout"]')
    ?.getAttribute("aria-live");
  expect(live).toBe("off");
});

test("a changed text clears the readout of the old text's cell (C-01)", async () => {
  const screen = await render(
    <HeatmapSection model={labModel("attack at dawn")} />,
  );
  cellByPair(0, 19).focus();
  await expect.poll(readoutText).toBe("AT: 2 times, 18.2 percent of 11 pairs.");
  // A new text with the same grid position must not keep the count of the old text.
  await screen.rerender(
    <HeatmapSection model={labModel("the quick brown fox")} />,
  );
  await expect
    .poll(readoutText)
    .toBe(
      "Move over a cell, or focus it with the arrow keys, to see its count.",
    );
});

test("a text with no digram shows every cell at zero and the empty copy", async () => {
  await render(<HeatmapSection model={labModel("a")} />);
  const fills = new Set(
    Array.from(
      document.querySelectorAll<SVGRectElement>("rect[data-visible]"),
      (rect) => rect.style.fill,
    ),
  );
  expect(fills).toEqual(new Set(["var(--surface-2)"]));
  expect(readoutText()).toBe("Not enough letters for pairs yet.");
});

test("the heatmap has a table of all 676 counts behind its disclosure, in a 27 by 27 table", async () => {
  const { container } = await render(
    <HeatmapSection model={labModel("attack at dawn")} />,
  );
  const table = container.querySelector("table.lab-heatmap__table");
  expect(table?.querySelectorAll("tr").length).toBe(27);
  expect(table?.querySelectorAll("tbody td").length).toBe(676);
});

test("the heatmap scrolls inside its box with a cue on a phone-width screen only", async () => {
  await page.viewport(360, 800);
  const phone = await render(
    <HeatmapSection model={labModel("attack at dawn")} />,
  );
  await expect
    .poll(() =>
      phone.container.textContent?.includes("Scroll to see all letters."),
    )
    .toBe(true);
  await page.viewport(1280, 900);
  const desktop = await render(
    <HeatmapSection model={labModel("attack at dawn")} />,
  );
  await expect
    .poll(() =>
      desktop.container.textContent?.includes("Scroll to see all letters."),
    )
    .toBe(false);
});

// A 200 letter block with no spaces, repeated to 4,000 letters. The repeats are long unbroken runs.
function unbrokenText(): string {
  let state = 12345;
  let block = "";
  for (let i = 0; i < 200; i++) {
    state = (state * 1103515245 + 12345) % 2147483648;
    block += "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[state % 26];
  }
  return block.repeat(20);
}

test("a 4,000 letter text with no spaces wraps in the text alternatives and never widens the page at 320 pixels", async () => {
  await page.viewport(320, 800);
  await render(
    <MemoryRouter
      initialEntries={[{ pathname: "/lab", state: { text: unbrokenText() } }]}
    >
      <Routes>
        <Route path="/lab" element={<LabRoute />} />
      </Routes>
    </MemoryRouter>,
  );
  await expect
    .poll(() => document.querySelector("#repeats .leak-table") !== null)
    .toBe(true);
  // The input panel and each section stay inside 320 pixels. The sticky nav is checked on the built
  // site (e2e/lab-timing.spec.ts), because its negative margin only fits with the site's padding.
  const inside = Array.from(
    document.querySelectorAll(".lab-input, .lab-section"),
  ).map((el) => Math.round(el.getBoundingClientRect().right));
  expect(inside.length).toBeGreaterThan(1);
  for (const right of inside) {
    expect(right).toBeLessThanOrEqual(320);
  }
});
