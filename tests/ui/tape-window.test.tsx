import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { useMemo } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import type { TapePane, Trace } from "../../app/trace/types";
import { Transport } from "../../app/ui/player/Transport";
import { PlayerProvider, usePlayer } from "../../app/ui/player/PlayerProvider";
import { TapeWindow, fitPerLine } from "../../app/ui/views/TapeWindow";

// Exactly 40 characters, 28 of them letters, with spaces and punctuation.
const TEXT = "ATTACK AT DAWN, THE LEMON KEY IS SET!!!!";
const KEY = "LEMON";

function WindowView({ trace }: { trace: Trace }) {
  const index = usePlayer((state) => state.index);
  const step = trace.at(index);
  const panes = step.panes.filter(
    (pane): pane is TapePane => pane.kind === "tape",
  );
  const write = step.marks.find(
    (mark) => mark.mark === "write" && mark.ref.pane === "out",
  );
  const currentCell =
    write !== undefined && typeof write.ref.cell === "number"
      ? write.ref.cell
      : null;
  return (
    <TapeWindow
      panes={panes}
      currentCell={currentCell}
      groupEvery={KEY.length}
      lineSize={16}
    />
  );
}

function Harness({
  width = 760,
  spacerAbove = 0,
}: {
  width?: number;
  spacerAbove?: number;
}) {
  const trace = useMemo(
    () => buildVigenereTrace({ mode: "encrypt", text: TEXT, key: KEY }),
    [],
  );
  return (
    <div>
      <div style={{ height: spacerAbove }} />
      <div style={{ width }}>
        <PlayerProvider lastIndex={trace.length - 1} lineSize={16}>
          <Transport />
          <WindowView trace={trace} />
        </PlayerProvider>
      </div>
      <div style={{ height: 1200 }} />
    </div>
  );
}

describe("aligned tape window", () => {
  test("stacks plaintext, key and ciphertext per line, then the next line", async () => {
    await render(<Harness />);
    const rows = Array.from(
      document.querySelectorAll<HTMLElement>(".tape-window [data-pane-id]"),
    );
    const order = rows.map((row) => {
      const block = row.closest<HTMLElement>("[data-line-index]");
      return `${block?.dataset.lineIndex}:${row.dataset.paneId}`;
    });
    expect(order).toEqual([
      "0:in",
      "0:key",
      "0:out",
      "1:in",
      "1:key",
      "1:out",
      "2:in",
      "2:key",
      "2:out",
    ]);
  });

  test("following the current line moves only the window's scrollTop, and the bar is drawn once", async () => {
    await page.viewport(800, 600);
    // The window sits below a spacer, so the page is scrolled and the window is fully in view.
    await render(<Harness spacerAbove={900} />);
    const windowElement = document.querySelector<HTMLElement>(".tape-window");
    if (windowElement === null) {
      throw new Error("tape window is not rendered");
    }
    window.scrollTo(0, 900);
    await expect.poll(() => window.scrollY).toBe(900);
    expect(document.documentElement.scrollHeight).toBeGreaterThan(
      window.innerHeight,
    );
    const pageY = window.scrollY;
    expect(windowElement.scrollTop).toBe(0);

    windowElement.focus();
    // Step 33 writes cell 32, which is on the third line of 16.
    for (let step = 0; step < 33; step++) {
      await userEvent.keyboard("{ArrowRight}");
    }
    await expect.element(page.getByText("Step 33 of 40")).toBeVisible();

    expect(windowElement.scrollTop).toBeGreaterThan(0);
    expect(window.scrollY).toBe(pageY);
    // One bar in the whole window, above the top row of the current line.
    const bars = windowElement.querySelectorAll(".tape__cell--bar");
    expect(bars.length).toBe(1);
    expect(
      bars[0]?.closest<HTMLElement>("[data-pane-id]")?.dataset.paneId,
    ).toBe("in");
    // The current column is outlined in every row.
    expect(windowElement.querySelectorAll(".tape__cell--current").length).toBe(
      3,
    );
  });

  test("key dividers fall before letter 6 and letter 11, counting letters only", async () => {
    await render(<Harness />);
    const keyRows = Array.from(
      document.querySelectorAll<HTMLElement>(
        '.tape-window [data-pane-id="key"]',
      ),
    );
    let letter = 0;
    const dividers: number[] = [];
    for (const row of keyRows) {
      for (const cell of row.querySelectorAll<HTMLElement>(
        "[data-cell-index]",
      )) {
        if (cell.classList.contains("tape__cell--unused")) {
          continue;
        }
        letter += 1;
        if (cell.classList.contains("tape__cell--group")) {
          dividers.push(letter);
        }
      }
    }
    expect(dividers.slice(0, 2)).toEqual([6, 11]);
  });

  test("a narrower panel holds fewer letters per line", async () => {
    await render(<Harness width={400} />);
    await expect
      .poll(() => document.querySelectorAll(".tape-window .tape__block").length)
      .toBe(4);
  });

  test("letters per line follow the measured width, between 8 and the maximum", () => {
    expect(fitPerLine(726, 16)).toBe(16);
    expect(fitPerLine(640, 16)).toBe(14);
    expect(fitPerLine(500, 16)).toBe(13);
    expect(fitPerLine(300, 16)).toBe(8);
  });
});
