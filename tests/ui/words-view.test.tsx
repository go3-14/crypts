import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import type { WordsPane } from "../../app/trace/types";
import { WordsView } from "../../app/ui/views/WordsView";

// The words view reads each word through wordValue: a word past `filled` is not produced yet, and a null
// word has no value yet. Both read as not yet computed, in the text the reader gets, not only in colour.

function pane(overrides: Partial<WordsPane>): WordsPane {
  return {
    kind: "words",
    id: "w",
    label: "words",
    role: "state",
    format: "hex",
    cells: [0x61626380, 0x00000000, 0x00000000, 0x00000018],
    ...overrides,
  };
}

function items(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".words-view > li"));
}

describe("WordsView reads words through the trace contract", () => {
  test("words past filled show as not yet computed, and the words before it show their value", async () => {
    await render(
      <WordsView pane={pane({ filled: 1 })} label="Schedule words" />,
    );
    const shown = items();
    expect(shown).toHaveLength(4);
    expect(shown[0]?.querySelector(".words-view__value")?.textContent).toBe(
      "61626380",
    );
    expect(shown[0]?.classList.contains("words-view__item--pending")).toBe(
      false,
    );
    for (const item of shown.slice(1)) {
      expect(item.querySelector(".words-view__value")?.textContent).toBe(
        "not yet computed",
      );
      expect(item.classList.contains("words-view__item--pending")).toBe(true);
      // The state is in the item's text, so a screen reader reads it with the index.
      expect(item.textContent).toContain("not yet computed");
    }
  });

  test("a null word reads as not yet computed, as before, and filled absent shows every word", async () => {
    await render(
      <WordsView
        pane={pane({ cells: [0x00000001, null] })}
        label="Key words"
      />,
    );
    const shown = items();
    expect(shown[0]?.querySelector(".words-view__value")?.textContent).toBe(
      "00000001",
    );
    expect(shown[1]?.querySelector(".words-view__value")?.textContent).toBe(
      "not yet computed",
    );
    expect(shown[1]?.classList.contains("words-view__item--pending")).toBe(
      true,
    );
  });

  test("the in-use mark is unchanged for a produced word", async () => {
    await render(
      <WordsView
        pane={pane({ cells: [0x00000001, 0x00000002] })}
        label="Key words"
        highlight={[1]}
      />,
    );
    const shown = items();
    expect(shown[1]?.classList.contains("words-view__item--in-use")).toBe(true);
    expect(shown[1]?.textContent).toContain("in use");
    expect(shown[0]?.textContent).not.toContain("in use");
  });
});
