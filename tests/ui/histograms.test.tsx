import { describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";
import { ColumnHistograms } from "../../app/algorithms/vigenere/leak/ColumnHistograms";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import { encrypt, lettersOf } from "../../app/engine/vigenere";

const ANALYSIS_LETTERS = lettersOf(
  encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPHER"),
);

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
    (button) => button.textContent.trim() === text,
  );
  if (!found) {
    throw new Error(`no button named ${text}`);
  }
  return found;
}

function keyLetterOf(column: HTMLElement): string {
  return column.querySelector(".leak-hist__letter")?.textContent.trim() ?? "";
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
    await userEvent.click(requireButton(container, "Use this key"));
    expect(onUseKey).toHaveBeenCalledWith("CIPHER");
  });
});
