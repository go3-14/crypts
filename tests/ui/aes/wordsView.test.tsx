import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import type { WordsPane } from "../../../app/trace/types";
import { WordsView, wordHex } from "../../../app/ui/views/WordsView";

function pane(cells: readonly (number | null)[]): WordsPane {
  return {
    kind: "words",
    id: "words",
    label: "Key schedule",
    role: "key",
    format: "hex",
    cells,
  };
}

// The rendered item for one cell, in document order.
function items(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".words-view__item"),
  );
}

function valueOf(index: number): string | null {
  return (
    items()[index]?.querySelector(".words-view__value")?.textContent ?? null
  );
}

describe("wordHex", () => {
  test("pads to eight hex digits", () => {
    expect(wordHex(0xa0fafe17)).toBe("a0fafe17");
    expect(wordHex(1)).toBe("00000001");
    expect(wordHex(0)).toBe("00000000");
    expect(wordHex(0xffffffff)).toBe("ffffffff");
  });

  test("rejects a value outside the unsigned 32-bit range", () => {
    expect(() => wordHex(0x100000000)).toThrow(RangeError);
    expect(() => wordHex(-1)).toThrow(RangeError);
    expect(() => wordHex(1.5)).toThrow(RangeError);
  });
});

describe("WordsView", () => {
  test("renders a word in hex padded to eight digits", async () => {
    await render(<WordsView pane={pane([0xa0fafe17, 1])} label="Key words" />);
    expect(valueOf(0)).toBe("a0fafe17");
    expect(valueOf(1)).toBe("00000001");
  });

  test("has one list item per cell, named by the label", async () => {
    await render(
      <WordsView pane={pane([1, 2, null, 4])} label="Key schedule words" />,
    );
    expect(items()).toHaveLength(4);
    const list = document.querySelector<HTMLElement>(".words-view");
    expect(list?.getAttribute("aria-label")).toBe("Key schedule words");
  });

  test("a highlighted cell carries the in-use class and the text marker", async () => {
    await render(
      <WordsView pane={pane([1, 2, 3])} highlight={[1]} label="Key words" />,
    );
    const marked = items()[1];
    expect(marked?.classList.contains("words-view__item--in-use")).toBe(true);
    expect(marked?.textContent).toContain("in use");
    expect(items()[0]?.textContent).not.toContain("in use");
    expect(items()[2]?.textContent).not.toContain("in use");
  });

  test("a null cell shows not yet computed and no value", async () => {
    await render(<WordsView pane={pane([null])} label="Key words" />);
    expect(valueOf(0)).toBe("not yet computed");
    expect(items()[0]?.classList.contains("words-view__item--pending")).toBe(
      true,
    );
  });

  test("an index outside the pane is not marked", async () => {
    await render(
      <WordsView pane={pane([1, 2])} highlight={[7]} label="Key words" />,
    );
    expect(document.querySelector(".words-view__mark")).toBeNull();
  });
});

describe("WordsView layout", () => {
  test("two words sit on each row on a phone", async () => {
    await page.viewport(375, 800);
    try {
      await render(
        <WordsView pane={pane([1, 2, 3, 4])} label="Key schedule words" />,
      );
      const [first, second] = items();
      expect(first).toBeDefined();
      expect(second).toBeDefined();
      expect(second?.getBoundingClientRect().top).toBe(
        first?.getBoundingClientRect().top,
      );
      expect(second?.getBoundingClientRect().left).toBeGreaterThan(
        first?.getBoundingClientRect().left ?? Number.POSITIVE_INFINITY,
      );
    } finally {
      await page.viewport(1280, 800);
    }
  });

  test("a 60-word AES-256 schedule never widens the page at 320 or 1280 pixels", async () => {
    const cells = Array.from({ length: 60 }, (_, i) => (i * 0x01010101) >>> 0);
    for (const width of [320, 1280]) {
      await page.viewport(width, 800);
      try {
        await render(
          <WordsView
            pane={pane(cells)}
            highlight={[56, 57, 58, 59]}
            label="Key schedule words"
          />,
        );
        expect(
          document.documentElement.scrollWidth,
          `page width at ${width}`,
        ).toBeLessThanOrEqual(document.documentElement.clientWidth);
      } finally {
        await page.viewport(1280, 800);
      }
    }
  });
});
