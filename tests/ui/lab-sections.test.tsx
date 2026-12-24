import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { labModel } from "../../app/lab/model";
import { LetterSection } from "../../app/lab/sections/LetterSection";
import { DigramSection } from "../../app/lab/sections/DigramSection";
import {
  MeasureSection,
  KeyLengthSection,
} from "../../app/lab/sections/MeasureSection";
import { RepeatSection } from "../../app/lab/sections/RepeatSection";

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
    </>,
  );
  const copy = bodyText();
  expect(copy).not.toMatch(/cipher identifier|identifies? the cipher/i);
  expect(copy).not.toMatch(/proves?\b[^.]*secur/i);
  expect(copy).not.toMatch(/secure cipher|cipher is secure/i);
});
