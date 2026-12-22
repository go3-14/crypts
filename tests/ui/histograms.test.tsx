import { describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";
import { ColumnHistograms } from "../../app/algorithms/vigenere/leak/ColumnHistograms";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import { columnsOf } from "../../app/analysis/columns";
import { mostCommon } from "../../app/analysis/frequency";
import { encrypt, lettersOf } from "../../app/engine/vigenere";

const ANALYSIS_LETTERS = lettersOf(
  encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPHER"),
);

// Matches the 250ms shift transition with some margin.
const TRANSITION_SETTLE_MS = 400;

function nth<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`no item at index ${index}`);
  }
  return item;
}

function columnsIn(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(".leak-hist"));
}

function requireButton(root: ParentNode, text: string): HTMLButtonElement {
  const found = Array.from(root.querySelectorAll("button")).find(
    (button) =>
      button.getAttribute("aria-label") === text ||
      button.textContent.trim() === text,
  );
  if (!found) {
    throw new Error(`no button named ${text}`);
  }
  return found;
}

function keyLetterOf(column: HTMLElement): string {
  return column.querySelector(".leak-hist__letter")?.textContent.trim() ?? "";
}

function plotOf(column: HTMLElement): HTMLElement {
  const plot = column.querySelector<HTMLElement>(".leak-hist__plot");
  if (!plot) {
    throw new Error("plot missing");
  }
  return plot;
}

// The copy of each ciphertext letter whose centre lies inside the plot, with its box.
function visibleBars(column: HTMLElement) {
  const plot = plotOf(column).getBoundingClientRect();
  return Array.from(
    column.querySelectorAll<SVGRectElement>("rect[data-cipher]"),
  )
    .map((rect) => ({
      cipher: Number(rect.dataset.cipher),
      box: rect.getBoundingClientRect(),
    }))
    .filter(({ box }) => {
      const centre = box.left + box.width / 2;
      return centre >= plot.left && centre <= plot.right;
    });
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("ColumnHistograms", () => {
  test("Best fit in column 1 of the analysis example sets the key letter to C", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={vi.fn()}
      />,
    );
    const columns = columnsIn(container);
    expect(columns.length).toBe(6);
    expect(keyLetterOf(nth(columns, 0))).toBe("A");

    await userEvent.click(requireButton(nth(columns, 0), "Best fit"));
    expect(keyLetterOf(nth(columns, 0))).toBe("C");
  });

  test("the fit of column 1 goes from 973.98 at A to 23.71 at C", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={vi.fn()}
      />,
    );
    const column = nth(columnsIn(container), 0);
    expect(column.textContent).toContain("Fit: 973.98, lower is better");

    await userEvent.click(requireButton(column, "Best fit"));
    expect(column.textContent).toContain("Fit: 23.71, lower is better");
  });

  test("a bar keeps its height and moves one letter slot when the key letter changes", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={vi.fn()}
      />,
    );
    const column = nth(columnsIn(container), 0);
    // The most common ciphertext letter of column 1 is a bar with a clear height.
    const common = mostCommon(nth(columnsOf(ANALYSIS_LETTERS, 6), 0));
    if (!common) {
      throw new Error("column 1 has no letters");
    }
    const cipher = common.letter.charCodeAt(0) - 65;
    const slot = plotOf(column).getBoundingClientRect().width / 26;

    const before = nth(
      visibleBars(column).filter((bar) => bar.cipher === cipher),
      0,
    ).box;
    await userEvent.click(requireButton(column, "Next letter"));
    await wait(TRANSITION_SETTLE_MS);
    const after = nth(
      visibleBars(column).filter((bar) => bar.cipher === cipher),
      0,
    ).box;

    expect(after.height).toBeCloseTo(before.height, 1);
    expect(before.left - after.left).toBeCloseTo(slot, 0);
  });

  test("a bar that passes A re-enters at Z, and all 26 letters stay visible", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={vi.fn()}
      />,
    );
    const column = nth(columnsIn(container), 0);
    const plot = plotOf(column).getBoundingClientRect();
    const slot = plot.width / 26;

    // Previous letter from A wraps to Z, so every bar moves one slot to the right.
    await userEvent.click(requireButton(column, "Previous letter"));
    await wait(TRANSITION_SETTLE_MS);

    const bars = visibleBars(column);
    const ciphers = new Set(bars.map((bar) => bar.cipher));
    expect(bars.length).toBe(26);
    expect(ciphers.size).toBe(26);

    // The Z bar is now at the left edge of the plot (plaintext A, read as Z shifted by 1).
    const zBar = nth(
      bars.filter((bar) => bar.cipher === 25),
      0,
    ).box;
    expect(zBar.left + zBar.width / 2 - plot.left).toBeCloseTo(slot / 2, 0);
  });

  test("the readout names the ciphertext letter and its plaintext guess, one tab stop per plot", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={vi.fn()}
      />,
    );
    const column = nth(columnsIn(container), 0);
    const plot = plotOf(column);
    expect(plot.tabIndex).toBe(0);
    expect(column.querySelectorAll("[tabindex='0']").length).toBe(1);

    const readout = column.querySelector(".leak-hist__readout");
    const first = readout?.textContent ?? "";
    expect(first).toContain("ciphertext ");
    expect(first).toContain("read as ");

    plot.focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(readout?.textContent).not.toBe(first);
  });

  test("key length 1 shows one histogram and the Caesar note", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={1}
        onUseKey={vi.fn()}
      />,
    );
    expect(columnsIn(container).length).toBe(1);
    expect(container.textContent).toContain(
      "A key of length 1 is a Caesar cipher. The column chart is the whole text.",
    );
  });

  test("a single letter shows Nothing to analyse yet and no bars", async () => {
    const { container } = await render(
      <ColumnHistograms letters="A" keyLength={1} onUseKey={vi.fn()} />,
    );
    expect(container.textContent).toContain("Nothing to analyse yet");
    expect(container.querySelectorAll(".leak-hist__bar").length).toBe(0);
  });

  test("setting the key length to 20 renders 20 histograms that do not overflow", async () => {
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={vi.fn()}
      />,
    );
    const input = container.querySelector<HTMLInputElement>(
      "input.leak-number__input",
    );
    if (!input) {
      throw new Error("key length input missing");
    }
    await userEvent.fill(input, "20");
    expect(columnsIn(container).length).toBe(20);

    const grid = container.querySelector<HTMLElement>(".leak-hist-grid");
    if (!grid) {
      throw new Error("histogram grid missing");
    }
    expect(grid.scrollWidth).toBeLessThanOrEqual(grid.clientWidth);
  });

  test("Use this key after Best fit for all columns passes CIPHER", async () => {
    const onUseKey = vi.fn();
    const { container } = await render(
      <ColumnHistograms
        letters={ANALYSIS_LETTERS}
        keyLength={6}
        onUseKey={onUseKey}
      />,
    );
    await userEvent.click(requireButton(container, "Best fit for all columns"));
    const candidate = container.querySelector(".leak-candidate__key");
    expect(candidate?.textContent.trim()).toBe("CIPHER");
    await userEvent.click(requireButton(container, "Use this key"));
    expect(onUseKey).toHaveBeenCalledWith("CIPHER");
  });
});

test("WR-11: a keyboard move is announced in one polite status region, and a pointer move is not", async () => {
  const { container } = await render(
    <ColumnHistograms
      letters={ANALYSIS_LETTERS}
      keyLength={6}
      onUseKey={vi.fn()}
    />,
  );
  const column = nth(columnsIn(container), 0);
  const status = column.querySelector<HTMLElement>(
    '[role="status"][aria-live="polite"]',
  );
  expect(status).not.toBeNull();
  expect(status?.textContent ?? "").toBe("");

  plotOf(column).focus();
  await userEvent.keyboard("{ArrowRight}");
  expect(status?.textContent ?? "").toContain("ciphertext ");
  const afterKey = status?.textContent ?? "";

  // A pointer move changes the visible readout, not the announcement.
  const plot = plotOf(column);
  const rect = plot.getBoundingClientRect();
  plot.dispatchEvent(
    new PointerEvent("pointermove", {
      clientX: rect.left + rect.width * 0.1,
      clientY: rect.top + rect.height / 2,
      bubbles: true,
    }),
  );
  await new Promise((resolve) => setTimeout(resolve, 50));
  expect(status?.textContent ?? "").toBe(afterKey);
});
