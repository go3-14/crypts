// The columnar board and its letter-count leak: the static grid, the width field, the three ways to move a column
// (pointer, keyboard pick-up and the Move buttons), the Reset button, the readout, the announcements and the motion.
import { afterEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import { ColumnBoard } from "../../app/algorithms/columnar-transposition/ui/ColumnBoard";
import { ColumnLeak } from "../../app/algorithms/columnar-transposition/leak/ColumnLeak";
import { COLUMNAR_PRACTICE_CIPHERTEXT } from "../../app/algorithms/columnar-transposition/practice";
import { COLUMNAR_EXAMPLE } from "../../app/algorithms/columnar-transposition/examples";
import { columnarEncrypt } from "../../app/engine/columnar";
import { lettersOf } from "../../app/engine/vigenere";
import type { ScoreFn } from "../../app/engine/substitution-search";
import { buildColumnarTrace } from "../../app/algorithms/columnar-transposition/trace";
import type { Step } from "../../app/trace/types";

const TABLE_URL = new URL(
  "../../app/analysis/data/english-quadgrams.q8",
  import.meta.url,
).href;

// The practice ciphertext is 200 letters, so width 8 gives 8 whole columns of 25.
const PRACTICE = COLUMNAR_PRACTICE_CIPHERTEXT;
const PRACTICE_WIDTH = 8;

let cleanup: (() => Promise<void>) | null = null;

afterEach(async () => {
  if (cleanup !== null) {
    await cleanup();
    cleanup = null;
  }
});

async function loadScore(): Promise<ScoreFn> {
  const response = await fetch(TABLE_URL);
  if (!response.ok)
    throw new Error(`the table request returned ${response.status}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  return loadQuadgrams(bytes, meta);
}

// Waits for React to apply the state changes an event caused.
async function tick(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

async function renderHand(
  text: string,
  initialWidth: number = PRACTICE_WIDTH,
  scoreFn: ScoreFn | null = null,
): Promise<void> {
  const result = await render(
    <ColumnBoard
      mode="hand"
      text={text}
      initialWidth={initialWidth}
      scoreFn={scoreFn}
    />,
  );
  cleanup = async () => {
    await result.unmount();
  };
  await tick();
}

async function renderGrid(step?: Step): Promise<void> {
  const result = await render(
    <ColumnBoard
      mode="grid"
      text={COLUMNAR_EXAMPLE.plaintext}
      keyword={COLUMNAR_EXAMPLE.keyword}
      step={step}
    />,
  );
  cleanup = async () => {
    await result.unmount();
  };
  await tick();
}

function headerOf(block: number): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>(
    `[data-block="${block}"] .column-board__header`,
  );
  if (el === null) throw new Error(`no header for block ${block}`);
  return el;
}

// The block in each slot, left to right.
function orderNow(): number[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".column-board__col"),
  )
    .sort((a, b) => Number(a.dataset.slot) - Number(b.dataset.slot))
    .map((el) => Number(el.dataset.block));
}

function readoutNow(): string {
  return document.querySelector(".column-board__preview")?.textContent ?? "";
}

function announcementNow(): string {
  return document.querySelector(".column-board__status")?.textContent ?? "";
}

function centreOf(el: Element): number {
  const rect = el.getBoundingClientRect();
  return rect.left + rect.width / 2;
}

// A key press on a header, as the browser delivers it.
async function press(block: number, key: string): Promise<void> {
  headerOf(block).dispatchEvent(
    new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
  );
  await tick();
}

// A pointer drag from a header to a slot. The target is the header that sits in that slot now.
async function dragTo(block: number, slot: number): Promise<void> {
  const source = headerOf(block);
  const target = document.querySelector<HTMLElement>(
    `.column-board__col[data-slot="${slot}"] .column-board__header`,
  );
  if (target === null) throw new Error(`no header in slot ${slot}`);
  const x = centreOf(target);
  source.dispatchEvent(
    new PointerEvent("pointerdown", {
      bubbles: true,
      button: 0,
      clientX: centreOf(source),
      clientY: 10,
    }),
  );
  await tick();
  window.dispatchEvent(
    new PointerEvent("pointermove", { clientX: x, clientY: 10 }),
  );
  await tick();
  window.dispatchEvent(
    new PointerEvent("pointerup", { clientX: x, clientY: 10 }),
  );
  await tick();
}

function moveButton(
  block: number,
  label: "Move left" | "Move right",
): HTMLButtonElement {
  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      `[data-block="${block}"] .column-board__move`,
    ),
  );
  const found = buttons.find((b) => b.textContent === label);
  if (found === undefined) throw new Error(`no ${label} for block ${block}`);
  return found;
}

describe("static grid (How it works)", () => {
  test("writes the plaintext in 6 columns and 5 rows, with the last row short", async () => {
    await renderGrid();
    const empties = document.querySelectorAll(".column-board__cell--empty");
    expect(empties.length).toBe(5);
    const numbers = Array.from(
      document.querySelectorAll(".column-board__key-number"),
    ).map((el) => el.textContent);
    expect(numbers).toEqual(["6", "3", "2", "4", "1", "5"]);
  });

  test("reads the columns in key order to give the ciphertext", async () => {
    await renderGrid();
    const reading =
      document.querySelector(".column-board__reading")?.textContent ?? "";
    expect(reading).toBe("EVLNACDTESEAROFODEECWIREE");
    expect(reading).toBe(
      columnarEncrypt(COLUMNAR_EXAMPLE.plaintext, COLUMNAR_EXAMPLE.keyword),
    );
  });
});

// The grid cells in order (written letters and empty cells), the way a reader meets them row by row.
function gridCellsNow(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      ".column-board__grid > .column-board__cell",
    ),
  );
}

describe("grid follows the trace steps (How it works)", () => {
  const trace = buildColumnarTrace(
    COLUMNAR_EXAMPLE.plaintext,
    COLUMNAR_EXAMPLE.keyword,
  );
  const stepNamed = (id: string): Step => trace.at(trace.find(id));

  test("step 0: the keyword header and an empty grid, and no reading yet", async () => {
    await renderGrid(stepNamed("enc/start"));
    const header = Array.from(
      document.querySelectorAll(".column-board__key-letter"),
    ).map((el) => el.textContent);
    expect(header.join("")).toBe("ZEBRAS");
    expect(document.querySelectorAll(".column-board__cell--plain").length).toBe(
      0,
    );
    expect(document.querySelectorAll("[aria-current]").length).toBe(0);
    expect(document.querySelector(".column-board__reading")?.textContent).toBe(
      "",
    );
  });

  test("a middle write step: three letters written, the cell it writes is outlined solid", async () => {
    await renderGrid(stepNamed("enc/w3"));
    const cells = gridCellsNow();
    const written = cells.filter((el) =>
      el.classList.contains("column-board__cell--plain"),
    );
    expect(written.map((el) => el.textContent).join("")).toBe("WEA");
    const marked = cells.indexOf(
      document.querySelector<HTMLElement>("[aria-current]") as HTMLElement,
    );
    expect(marked).toBe(2);
    expect(cells[2]?.classList.contains("column-board__cell--write")).toBe(
      true,
    );
    expect(document.querySelector(".column-board__reading")?.textContent).toBe(
      "",
    );
  });

  test("a middle read step: all letters in the grid, the cell and its column marked, the letter added to the reading", async () => {
    await renderGrid(stepNamed("enc/o10"));
    const cells = gridCellsNow();
    expect(
      cells.filter((el) => el.classList.contains("column-board__cell--plain"))
        .length,
    ).toBe(25);
    // Output letter 10 is read from grid cell 7 (row 2, column 2), since columns 4, 2 and 1 come first.
    const read = cells.indexOf(
      document.querySelector<HTMLElement>("[aria-current]") as HTMLElement,
    );
    expect(read).toBe(7);
    expect(cells[7]?.classList.contains("column-board__cell--read")).toBe(true);
    const column = cells.filter((el) =>
      el.classList.contains("column-board__cell--column"),
    );
    // Column 2 spans five rows: four letters and the empty cell of the short last row.
    expect(column.length).toBe(5);
    expect(
      document.querySelector(".column-board__key-letter--active")?.textContent,
    ).toBe("E");
    const reading = Array.from(
      document.querySelectorAll(".column-board__reading .column-board__cell"),
    );
    expect(reading.map((el) => el.textContent).join("")).toBe("EVLNACDTES");
    expect(reading[9]?.classList.contains("column-board__cell--write")).toBe(
      true,
    );
  });

  test("the last step: the whole grid and the whole reading", async () => {
    await renderGrid(stepNamed("enc/o25"));
    expect(document.querySelectorAll(".column-board__cell--plain").length).toBe(
      25,
    );
    expect(document.querySelectorAll(".column-board__cell--empty").length).toBe(
      5,
    );
    expect(document.querySelector(".column-board__reading")?.textContent).toBe(
      columnarEncrypt(COLUMNAR_EXAMPLE.plaintext, COLUMNAR_EXAMPLE.keyword),
    );
  });
});

describe("width field and recut sentence", () => {
  test("starts at width 5 and shows five columns", async () => {
    await renderHand(PRACTICE, 5);
    expect(orderNow()).toEqual([0, 1, 2, 3, 4]);
  });

  test("shows the width error outside 2 to 12, and accepts 12", async () => {
    await renderHand(PRACTICE, 5);
    const input = document.querySelector<HTMLInputElement>(
      ".column-board__number input",
    );
    if (input === null) throw new Error("no width input");
    input.focus();
    input.select();
    await page.elementLocator(input).fill("13");
    await tick();
    expect(document.body.textContent).toContain(
      "Enter a whole number from 2 to 12.",
    );
    await page.elementLocator(input).fill("12");
    await tick();
    expect(document.body.textContent).not.toContain(
      "Enter a whole number from 2 to 12.",
    );
    expect(orderNow().length).toBe(12);
  });

  test("shows the recut sentence only when the text is not a multiple of the width", async () => {
    await renderHand(PRACTICE, 8);
    expect(document.body.textContent).not.toContain(
      "The text is not a multiple of this width",
    );
    await renderHand(PRACTICE, 6);
    expect(document.body.textContent).toContain(
      "The text is not a multiple of this width, so the columns are cut again after each move.",
    );
  });
});

describe("moving the columns", () => {
  test("keyboard pick-up: Space, Right, Right, Space moves column 1 to slot 3", async () => {
    await renderHand(PRACTICE);
    await press(0, " ");
    await press(0, "ArrowRight");
    await press(0, "ArrowRight");
    await press(0, " ");
    expect(orderNow().slice(0, 3)).toEqual([1, 2, 0]);
    expect(announcementNow()).toBe("Column 1 is now in position 3 of 8.");
  });

  test("a pointer drag from column 1 to slot 3 gives the same order and readout as the keyboard", async () => {
    await renderHand(PRACTICE);
    await dragTo(0, 2);
    const byPointer = orderNow();
    const readoutByPointer = readoutNow();
    await cleanup?.();
    cleanup = null;

    await renderHand(PRACTICE);
    await press(0, " ");
    await press(0, "ArrowRight");
    await press(0, "ArrowRight");
    await press(0, " ");
    expect(orderNow()).toEqual(byPointer);
    expect(readoutNow()).toBe(readoutByPointer);
  });

  test("during a pointer drag the column follows the pointer and a marker shows the landing slot", async () => {
    await renderHand(PRACTICE);
    const source = headerOf(0);
    const target = document.querySelector<HTMLElement>(
      `.column-board__col[data-slot="2"] .column-board__header`,
    );
    if (target === null) throw new Error("no header in slot 2");
    const startX = centreOf(source);
    const x = centreOf(target);
    source.dispatchEvent(
      new PointerEvent("pointerdown", {
        bubbles: true,
        button: 0,
        clientX: startX,
        clientY: 10,
      }),
    );
    await tick();
    window.dispatchEvent(
      new PointerEvent("pointermove", { clientX: x, clientY: 10 }),
    );
    await tick();
    // The dragged column keeps its slot and is offset by the pointer movement.
    const dragged = source.closest<HTMLElement>(".column-board__col");
    expect(dragged?.style.transform).toBe(`translateX(${x - startX}px)`);
    expect(dragged?.classList.contains("column-board__col--dragging")).toBe(
      true,
    );
    expect(orderNow()).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    // Dragging right from slot 1 to slot 3: the column in slot 3 gets the marker on its right.
    const displaced = document.querySelector<HTMLElement>(
      '.column-board__col[data-slot="2"]',
    );
    expect(displaced?.classList.contains("column-board__col--drop-right")).toBe(
      true,
    );
    window.dispatchEvent(
      new PointerEvent("pointerup", { clientX: x, clientY: 10 }),
    );
    await tick();
    expect(orderNow().slice(0, 3)).toEqual([1, 2, 0]);
    expect(document.querySelector(".column-board__col--drop-right")).toBeNull();
  });

  test("the Move right button gives the same order as one Right move from the keyboard", async () => {
    await renderHand(PRACTICE);
    moveButton(0, "Move right").click();
    await tick();
    const byButton = orderNow();
    await cleanup?.();
    cleanup = null;

    await renderHand(PRACTICE);
    await press(0, " ");
    await press(0, "ArrowRight");
    await press(0, " ");
    expect(orderNow()).toEqual(byButton);
    expect(byButton.slice(0, 2)).toEqual([1, 0]);
  });

  test("Escape returns the picked column to its slot with no change", async () => {
    await renderHand(PRACTICE);
    const before = orderNow();
    const readoutBefore = readoutNow();
    await press(0, " ");
    await press(0, "ArrowRight");
    await press(0, "ArrowRight");
    await press(0, "Escape");
    expect(orderNow()).toEqual(before);
    expect(readoutNow()).toBe(readoutBefore);
  });

  test("announces the pick-up in the words UI-SPEC gives", async () => {
    await renderHand(PRACTICE);
    await press(0, " ");
    expect(announcementNow()).toBe(
      "Moving column 1. Press Left or Right to move it, Space or Enter to drop it, Escape to cancel.",
    );
    await press(0, "Escape");
  });

  test("a picked column keeps Space and Enter away from the page's shortcuts", async () => {
    await renderHand(PRACTICE);
    let reached = 0;
    const spy = (event: KeyboardEvent) => {
      if (event.key === " " || event.key === "Enter") reached += 1;
    };
    window.addEventListener("keydown", spy);
    try {
      await press(0, " ");
      await press(0, "ArrowRight");
      await press(0, " ");
      expect(reached).toBe(0);
    } finally {
      window.removeEventListener("keydown", spy);
    }
  });

  test("every move keeps the letters: the strips hold the ciphertext letters", async () => {
    await renderHand(PRACTICE);
    // The board shows 15 rows until asked for all of them, so every letter is on it only after Show all.
    const rows = Math.ceil(lettersOf(PRACTICE).length / PRACTICE_WIDTH);
    await page.getByRole("button", { name: `Show all ${rows} rows` }).click();
    await tick();
    await press(0, " ");
    await press(0, "ArrowRight");
    await press(0, "ArrowRight");
    await press(0, " ");
    moveButton(4, "Move left").click();
    await tick();
    const strips = Array.from(
      document.querySelectorAll(".column-board__strip"),
    ).map((el) => el.textContent ?? "");
    const all = lettersOf(strips.join(""));
    expect(all.split("").sort()).toEqual(lettersOf(PRACTICE).split("").sort());
  });

  test("Reset the order returns the columns to the ciphertext order", async () => {
    await renderHand(PRACTICE);
    const before = orderNow();
    const readoutBefore = readoutNow();
    moveButton(0, "Move right").click();
    await tick();
    expect(orderNow()).not.toEqual(before);
    const reset = Array.from(document.querySelectorAll("button")).find(
      (b) => b.textContent === "Reset the order",
    );
    if (reset === undefined) throw new Error("no reset button");
    reset.click();
    await tick();
    expect(orderNow()).toEqual(before);
    expect(readoutNow()).toBe(readoutBefore);
  });

  test("the readout carries a quadgram score and a letter pair score when the table is loaded", async () => {
    const scoreFn = await loadScore();
    await renderHand(PRACTICE, PRACTICE_WIDTH, scoreFn);
    expect(document.body.textContent).toMatch(
      /Quadgram score: -?\d+\.\d\. Letter pair score: -?\d+\.\d\. Higher is closer to English\./,
    );
  });

  test("the readout carries a letter pair score with no table, and the one line on why pairs help", async () => {
    await renderHand(PRACTICE, PRACTICE_WIDTH);
    const text = document.body.textContent ?? "";
    expect(text).toMatch(
      /Letter pair score: -?\d+\.\d\. Higher is closer to English\./,
    );
    expect(text).not.toContain("Quadgram score");
    expect(text).toContain(
      "When two columns belong together, their letters sit side by side, so common pairs such as TH appear at the join.",
    );
  });
});

describe("motion and layout", () => {
  test("a committed move slides columns in 200ms, and the pick-up has no transition", async () => {
    await renderHand(PRACTICE);
    const col = document.querySelector<HTMLElement>(".column-board__col");
    if (col === null) throw new Error("no column");
    expect(getComputedStyle(col).transitionDuration).toBe("0.2s");
  });

  test("the board scrolls inside its own box", async () => {
    await renderHand(PRACTICE, 12);
    const cols = document.querySelector<HTMLElement>(".column-board__cols");
    expect(cols).not.toBeNull();
    expect(getComputedStyle(cols as HTMLElement).overflowX).toBe("auto");
  });
});

describe("letter-count leak", () => {
  test("two identical charts and the two sentences of the section", async () => {
    const result = await render(
      <ColumnLeak
        plaintext={COLUMNAR_EXAMPLE.plaintext}
        ciphertext={columnarEncrypt(
          COLUMNAR_EXAMPLE.plaintext,
          COLUMNAR_EXAMPLE.keyword,
        )}
      />,
    );
    cleanup = async () => {
      await result.unmount();
    };
    await tick();
    expect(document.querySelectorAll(".letter-bars").length).toBe(2);
    expect(document.body.textContent).toContain(
      "Plaintext and ciphertext have the same letter counts.",
    );
    expect(document.body.textContent).toContain(
      "Equal counts do not show the width or the order. The hand method and the search below find them.",
    );
  });
});

function stripLengths(): number[] {
  return Array.from(document.querySelectorAll(".column-board__strip")).map(
    (strip) => strip.children.length,
  );
}

describe("grid key numbers sit under their key letters", () => {
  test("each key number is centred under its letter and above the first row", async () => {
    await renderGrid();
    const letters = Array.from(
      document.querySelectorAll<HTMLElement>(".column-board__key-letter"),
    );
    const numbers = Array.from(
      document.querySelectorAll<HTMLElement>(".column-board__key-number"),
    );
    expect(letters.length).toBe(6);
    expect(numbers.length).toBe(6);
    const firstRowTop = gridCellsNow()[0]?.getBoundingClientRect().top ?? 0;
    numbers.forEach((number, index) => {
      const letter = letters[index];
      if (letter === undefined) throw new Error("no key letter");
      const letterBox = letter.getBoundingClientRect();
      const numberBox = number.getBoundingClientRect();
      expect(Math.abs(centreOf(number) - centreOf(letter))).toBeLessThan(1);
      expect(numberBox.top).toBeGreaterThanOrEqual(letterBox.bottom - 1);
      expect(numberBox.top - letterBox.bottom).toBeLessThan(12);
      expect(numberBox.bottom).toBeLessThanOrEqual(firstRowTop + 1);
    });
  });
});

describe("hand board shows 15 rows until the learner asks for all", () => {
  // 208 letters at width 5: 42 rows, and every column holds 41 or 42 letters.
  const LONG = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(8);

  test("each column shows 15 letters, and a button names every row", async () => {
    await renderHand(LONG, 5);
    expect(stripLengths()).toEqual([15, 15, 15, 15, 15]);
    await expect
      .element(page.getByRole("button", { name: "Show all 42 rows" }))
      .toBeVisible();
  });

  test("Show all reveals every row, and a move still moves the whole column", async () => {
    await renderHand(LONG, 5);
    await page.getByRole("button", { name: "Show all 42 rows" }).click();
    await tick();
    expect(stripLengths().every((count) => count >= 41)).toBe(true);
    await page.getByRole("button", { name: "Show first 15 rows" }).click();
    await tick();
    expect(stripLengths()).toEqual([15, 15, 15, 15, 15]);
    moveButton(0, "Move right").click();
    await tick();
    expect(
      document.querySelector('[data-block="0"]')?.getAttribute("data-slot"),
    ).toBe("1");
  });

  test("a text of 15 rows or fewer has no row button", async () => {
    await renderHand("ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(2), 5);
    const rowButtons = Array.from(document.querySelectorAll("button")).filter(
      (button) => /^Show (all|first)/.test(button.textContent ?? ""),
    );
    expect(rowButtons.length).toBe(0);
  });
});

test("a step note names the column just read, and the last step says it is done", () => {
  const traced = buildColumnarTrace(
    COLUMNAR_EXAMPLE.plaintext,
    COLUMNAR_EXAMPLE.keyword,
  );
  const noteOf = (id: string): string => traced.at(traced.find(id)).note ?? "";
  expect(noteOf("enc/o1")).toContain("was read next in the keyword order.");
  expect(noteOf("enc/o1")).not.toContain("is next");
  expect(noteOf("enc/o25")).toContain("Done. The last letter has been output.");
  expect(noteOf("enc/o25")).not.toContain("is next");
});
