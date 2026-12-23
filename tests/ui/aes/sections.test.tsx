import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";

// The What it leaks and How it breaks sections of the AES page (plan 27). The page sits in a router, as
// it does on the site. The attack worker is replaced by one that never answers, so a run stays in progress
// until the test changes its input. The real attack finishes in well under 100 ms, so no test races it.

function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

// A worker that is created and then receives messages, but never posts a reply.
const created: HeldWorker[] = [];
class HeldWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  terminated = false;
  posted: unknown[] = [];

  constructor() {
    created.push(this);
  }

  postMessage(message: unknown) {
    this.posted.push(message);
  }

  terminate() {
    this.terminated = true;
  }
}

beforeEach(async () => {
  created.length = 0;
  vi.stubGlobal("Worker", HeldWorker);
  await page.viewport(1280, 900);
});

afterEach(() => {
  vi.unstubAllGlobals();
  created.length = 0;
});

const RUN_CANCEL_LINE =
  "Input changed, so the attack was cancelled. Run it again on the new input.";

function sectionOf(id: string): HTMLElement {
  const section = document.getElementById(id);
  if (section === null) throw new Error(`missing section ${id}`);
  return section;
}

function runButton() {
  return page.getByRole("button", { name: "Run attack", exact: true });
}

function cancelButton() {
  return page.getByRole("button", { name: "Cancel attack", exact: true });
}

// The cipher player is the first player on the page, so its Step forward is the first match.
function nextButton() {
  return page
    .getByRole("button", { name: "Step forward", exact: true })
    .first();
}

function keyBox() {
  return page.getByRole("textbox", { name: "Key", exact: true });
}

function plaintextBox() {
  return page.getByRole("textbox", { name: "Plaintext", exact: true });
}

function keySizeOption(name: string) {
  return page.getByRole("option", { name, exact: true });
}

// The attack has started: the worker is posted a start message and Cancel attack is on the page.
async function startHeldRun() {
  await render(<PageInRouter />);
  await runButton().click();
  await expect.element(cancelButton()).toBeVisible();
  expect(created.length).toBeGreaterThan(0);
}

// The width of a chart label as it is drawn: its font size times the scale of the chart.
function renderedFontSize(text: SVGTextElement): number {
  const size = Number.parseFloat(getComputedStyle(text).fontSize);
  return size * (text.getScreenCTM()?.a ?? 0);
}

// True when a scrolling box (auto or scroll) comes before any clip. Its content is reached by scrolling,
// so it is checked by the scroll test of that box, not by its position against the box.
function inScroller(element: Element): boolean {
  let node: Element | null = element.parentElement;
  while (node !== null) {
    const style = getComputedStyle(node);
    if (isClip(style)) return false;
    if (style.overflowX === "auto" || style.overflowX === "scroll") return true;
    node = node.parentElement;
  }
  return false;
}

function isClip(style: CSSStyleDeclaration): boolean {
  return (
    style.overflowX === "hidden" ||
    style.overflowX === "clip" ||
    style.overflowY === "hidden" ||
    style.overflowY === "clip"
  );
}

// The box that clips an element: the nearest ancestor that hides or clips its overflow, or an SVG
// drawing. With no clip, the viewport is the box.
function clipBox(element: Element): DOMRect {
  let node: Element | null = element.parentElement;
  while (node !== null) {
    if (isClip(getComputedStyle(node))) {
      return node.getBoundingClientRect();
    }
    node = node.parentElement;
  }
  return new DOMRect(
    0,
    0,
    document.documentElement.clientWidth,
    Number.POSITIVE_INFINITY,
  );
}

// Every cell, label, button, heading and text of a section that is drawn, and where it falls outside
// its clipping box. An empty list means nothing is cut off.
function clippedInside(sectionId: string): string[] {
  const section = sectionOf(sectionId);
  const selector =
    "button, label, select, output, th, td, li, figcaption, h2, h3, h4, p, code, a, span, text";
  const problems: string[] = [];
  for (const element of Array.from(section.querySelectorAll(selector))) {
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) continue;
    if (element.closest("[hidden]") !== null) continue;
    // Visually hidden summaries are 1 px boxes by design: they are read by screen readers, not drawn.
    if (rect.width <= 1 && rect.height <= 1) continue;
    if (inScroller(element)) continue;
    const box = clipBox(element);
    const inside =
      rect.left >= box.left - 0.5 &&
      rect.right <= box.right + 0.5 &&
      rect.top >= box.top - 0.5 &&
      rect.bottom <= box.bottom + 0.5;
    if (!inside) {
      const label = (element.textContent ?? "").trim().slice(0, 40);
      problems.push(
        `${element.tagName.toLowerCase()} "${label}" ${rect.left.toFixed(1)}-${rect.right.toFixed(1)} in ${box.left.toFixed(1)}-${box.right.toFixed(1)}`,
      );
    }
  }
  return problems;
}

describe("the order of the last two sections", () => {
  test("What it leaks and How it breaks follow How it works, with their headings in that order", async () => {
    await render(<PageInRouter />);
    const headings = Array.from(document.querySelectorAll("h2")).map(
      (heading) => heading.textContent?.trim(),
    );
    const at = (name: string) => headings.indexOf(name);
    expect(at("How it works")).toBeGreaterThanOrEqual(0);
    expect(at("What it leaks")).toBeGreaterThan(at("How it works"));
    expect(at("How it breaks")).toBeGreaterThan(at("What it leaks"));
    expect(sectionOf("what-it-leaks").querySelector("h2")?.textContent).toBe(
      "What it leaks",
    );
    expect(sectionOf("how-it-breaks").querySelector("h2")?.textContent).toBe(
      "How it breaks",
    );
  });
});

describe("What it leaks", () => {
  test("the summary, both chart titles and the statement of limits are shown", async () => {
    await render(<PageInRouter />);
    const section = sectionOf("what-it-leaks");
    await expect
      .poll(() => section.querySelectorAll("figcaption").length)
      .toBe(2);
    expect(section.textContent).toContain(
      "No statistic here is expected to reveal anything about AES. This is not a proof of security.",
    );
    expect(
      Array.from(
        section.querySelectorAll("figcaption"),
        (node) => node.textContent,
      ),
    ).toEqual(["Output bytes, 4,096 blocks", "Input bytes, the counter"]);
    expect(section.textContent).toContain(
      "A flat histogram does not prove security.",
    );
    expect(section.textContent).toContain(
      "Block modes leak more than the block cipher does, and the page for ECB mode is planned.",
    );
  });

  test("the reading gives the chi-squared value with 255 degrees of freedom", async () => {
    await render(<PageInRouter />);
    const section = sectionOf("what-it-leaks");
    await expect
      .poll(() => section.textContent ?? "")
      .toMatch(
        /chi-squared against uniform is \d+\.\d with 255 degrees of freedom/,
      );
  });

  for (const width of [320, 375]) {
    test(`chart labels are at least 11 px as drawn at ${width} px`, async () => {
      await page.viewport(width, 900);
      await render(<PageInRouter />);
      const section = sectionOf("what-it-leaks");
      await expect.poll(() => section.querySelectorAll("svg").length).toBe(2);
      const labels = Array.from(section.querySelectorAll("svg text"), (node) =>
        renderedFontSize(node as SVGTextElement),
      );
      expect(labels.length).toBeGreaterThan(0);
      for (const size of labels) {
        expect(size).toBeGreaterThanOrEqual(11);
      }
    });
  }

  test("stepping the cipher player and hovering a byte keep the leak sample on screen", async () => {
    await render(<PageInRouter />);
    const section = sectionOf("what-it-leaks");
    await expect.poll(() => section.querySelectorAll("svg").length).toBe(2);
    const chart = section.querySelector("svg");
    await nextButton().click();
    await nextButton().click();
    const cell = document.querySelector<HTMLElement>(".state-grid__cell");
    if (cell !== null) await userEvent.hover(cell);
    expect(section.querySelector("svg")).toBe(chart);
    expect(section.querySelector("output")).toBeNull();
  });
});

describe("How it breaks: what the page says before anything is run", () => {
  test("the attack is preloaded on page load, before Run is pressed (D-22)", async () => {
    await render(<PageInRouter />);
    await expect.poll(() => created.length).toBeGreaterThan(0);
    expect(created).toHaveLength(1);
    expect(created[0]?.posted).toEqual([]);
  });

  test("the intro, the legend, the simulated model and the limits are visible without opening anything", async () => {
    await render(<PageInRouter />);
    const section = sectionOf("how-it-breaks");
    // The intro is the shared attack map intro, which Vigenere also shows.
    expect(section.textContent).toContain(
      "Each attack lists what it needs, what it exploits, the result, and its complexity. Cause and feasibility are separate.",
    );
    expect(section.querySelectorAll(".attack-map__intro")).toHaveLength(1);
    expect(section.textContent).toContain(
      "Demo legend: Live means the page runs it on the current input.",
    );
    expect(section.textContent).toContain(
      "Text only means the page explains the attack",
    );
    expect(section.textContent).toContain(
      "Simulated means the page runs a model, not a measurement.",
    );
    expect(section.textContent).toContain("Full AES is not broken.");
    expect(section.textContent).toContain(
      "This demo attacks a cut of the cipher to 4 rounds.",
    );
    expect(section.textContent).toContain("Run the attack on the 4-round cut");
    expect(section.textContent).toContain(
      "Attacks on implementations, not on AES itself",
    );
    await expect
      .element(page.getByText("Simulated", { exact: true }).first())
      .toBeVisible();
  });

  test("the full AES row says None known, and the square attack is marked 4 rounds", async () => {
    await render(<PageInRouter />);
    const section = sectionOf("how-it-breaks");
    expect(section.textContent).toContain("Square attack, 4 rounds");
    expect(section.textContent).toContain("None known");
  });

  test("the sums view names every round, and the round 4 sentence says this version of the attack", async () => {
    await render(<PageInRouter />);
    await page.getByRole("button", { name: "Why the sums balance" }).click();
    await page.getByRole("button", { name: "After round 4" }).click();
    expect(sectionOf("how-it-breaks").textContent).toContain(
      "That is why more rounds stop this version of the attack.",
    );
  });

  test("the sums grid card is only as wide as its grid", async () => {
    await render(<PageInRouter />);
    await page.getByRole("button", { name: "Why the sums balance" }).click();
    const grid = document.querySelector<HTMLElement>(".sums-grid");
    const card = document.querySelector<HTMLElement>(".sums-view");
    if (grid === null || card === null) throw new Error("missing sums view");
    const gridWidth = grid.getBoundingClientRect().width;
    expect(gridWidth).toBeLessThanOrEqual(300.5);
    expect(gridWidth).toBeLessThan(card.getBoundingClientRect().width - 32);
  });

  test("AES-192 disables Run with the reason, and Switch to AES-128 gives the runnable key back", async () => {
    await render(<PageInRouter />);
    await page.getByRole("combobox", { name: "Key size" }).click();
    await keySizeOption("AES-192, 12 rounds").click();
    await expect
      .element(
        page.getByText(
          "This demo needs an AES-128 key. Choose AES-128 to run it.",
          { exact: true },
        ),
      )
      .toBeVisible();
    await expect.element(runButton()).toBeDisabled();
    await page
      .getByRole("button", { name: "Switch to AES-128", exact: true })
      .click();
    await expect.element(runButton()).toBeEnabled();
  });
});

describe("How it breaks: a run and the input", () => {
  test("a key change while a run is going cancels it, shows the line and stops the worker", async () => {
    await startHeldRun();
    await keyBox().fill("000102030405060708090a0b0c0d0e0f");
    await expect
      .element(page.getByText(RUN_CANCEL_LINE, { exact: true }))
      .toBeVisible();
    await expect.element(cancelButton()).not.toBeInTheDocument();
    await expect
      .element(page.getByRole("heading", { name: "No attack run yet" }))
      .toBeVisible();
    expect(created[0]?.terminated).toBe(true);
  });

  test("a block change does not cancel a run going on the same key: the worker keeps going", async () => {
    await startHeldRun();
    await plaintextBox().fill("00112233445566778899aabbccddeeff");
    // The attack makes its own plaintexts, so the page block is not part of its input.
    await expect.element(cancelButton()).toBeVisible();
    expect(sectionOf("how-it-breaks").textContent).not.toContain(
      RUN_CANCEL_LINE,
    );
    expect(created[0]?.terminated).toBe(false);
    expect(created).toHaveLength(1);
  });

  test("an Encrypt to Decrypt switch does not cancel a run either", async () => {
    await startHeldRun();
    await page
      .getByRole("group", { name: "Mode" })
      .getByRole("button", { name: "Decrypt", exact: true })
      .click();
    await expect.element(cancelButton()).toBeVisible();
    expect(sectionOf("how-it-breaks").textContent).not.toContain(
      RUN_CANCEL_LINE,
    );
    expect(created[0]?.terminated).toBe(false);
  });

  test("stepping the cipher player and hovering a byte do not cancel the run", async () => {
    await startHeldRun();
    await nextButton().click();
    const cell = document.querySelector<HTMLElement>(".state-grid__cell");
    if (cell !== null) await userEvent.hover(cell);
    await expect.element(cancelButton()).toBeVisible();
    expect(sectionOf("how-it-breaks").textContent).not.toContain(
      RUN_CANCEL_LINE,
    );
    expect(created[0]?.terminated).toBe(false);
  });

  test("stepping the player keeps the same attack section on screen, with its run in progress", async () => {
    await startHeldRun();
    const section = document.querySelector(".aes-attacks");
    await nextButton().click();
    await nextButton().click();
    expect(document.querySelector(".aes-attacks")).toBe(section);
    await expect.element(cancelButton()).toBeVisible();
  });
});

describe("both sections fit their containers", () => {
  for (const width of [320, 375, 768, 1024, 1280, 1440]) {
    test(`every cell, label and button of both sections lies inside its visible box at ${width} px`, async () => {
      await page.viewport(width, 900);
      await render(<PageInRouter />);
      await expect
        .poll(() => sectionOf("what-it-leaks").querySelectorAll("svg").length)
        .toBe(2);
      expect(clippedInside("what-it-leaks")).toEqual([]);
      expect(clippedInside("how-it-breaks")).toEqual([]);
      const root = document.documentElement;
      expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
      // The attack map is wider than a phone or a tablet, so it scrolls inside its own box.
      const mapScroll = document.querySelector<HTMLElement>(
        ".attack-map__scroll",
      );
      if (mapScroll === null) throw new Error("missing attack map scroller");
      expect(mapScroll.scrollWidth).toBeGreaterThanOrEqual(
        mapScroll.clientWidth,
      );
      if (width === 768 || width === 1024) {
        expect(mapScroll.scrollWidth).toBeGreaterThan(mapScroll.clientWidth);
      }
    });
  }
});
