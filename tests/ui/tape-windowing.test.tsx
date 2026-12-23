import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";
import type { TapePane } from "../../app/trace/types";
import {
  TapeWindow,
  WINDOW_THRESHOLD_LINES,
} from "../../app/ui/views/TapeWindow";

// A windowed tape (F2 with the coordinator's rules): the lines on screen are always drawn, the current line is
// drawn when it is off screen, the lines between drawn runs are spacers of the right height, and a tape of at
// most WINDOW_THRESHOLD_LINES lines draws every line. The invariant checked here is that no spacer covers the
// window's client rectangle, and that every drawn line that meets the client rectangle holds real cells. So a
// reader never sees a blank line where a line should be.

function values(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index % 256);
}

function Tape({
  cells,
  current,
  width,
  windowAboveLines,
}: {
  cells: readonly number[];
  current: number | null;
  width: number;
  windowAboveLines?: number;
}) {
  const pane: TapePane = {
    kind: "tape",
    id: "stream",
    label: "keystream bytes",
    role: "cipher",
    format: "hex",
    cells,
  };
  return (
    <div style={{ width }}>
      <TapeWindow
        panes={[pane]}
        currentCell={current}
        lineSize={16}
        windowAboveLines={windowAboveLines}
      />
    </div>
  );
}

function tapeRoot(): HTMLElement {
  const root = document.querySelector<HTMLElement>(".tape-window");
  if (root === null) throw new Error("the tape window is not rendered");
  return root;
}

// Two frames, so a scroll event and the state it sets have been handled.
function frames(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(resolve, 0)),
    ),
  );
}

// The problems the reader would see: a spacer that covers the client rectangle, and a drawn line in the
// client rectangle with no cells. An empty list is the expected result.
function blankProblems(root: HTMLElement): string[] {
  const box = root.getBoundingClientRect();
  const top = box.top + root.clientTop;
  const bottom = top + root.clientHeight;
  const problems: string[] = [];
  for (const spacer of root.querySelectorAll<HTMLElement>(
    ':scope > [aria-hidden="true"]',
  )) {
    const rect = spacer.getBoundingClientRect();
    const overlap = Math.min(rect.bottom, bottom) - Math.max(rect.top, top);
    if (overlap > 1) {
      problems.push(
        `a spacer of ${rect.height.toFixed(1)}px covers ${overlap.toFixed(1)}px of the window`,
      );
    }
  }
  for (const block of root.querySelectorAll<HTMLElement>(
    ":scope > .tape__block",
  )) {
    const rect = block.getBoundingClientRect();
    const overlap = Math.min(rect.bottom, bottom) - Math.max(rect.top, top);
    if (overlap > 1) {
      const cells = block.querySelectorAll<HTMLElement>("[data-cell-index]");
      const empty = Array.from(cells).filter(
        (cell) => (cell.textContent ?? "") === "",
      ).length;
      if (cells.length === 0 || empty > 0) {
        problems.push(
          `line ${block.dataset.lineIndex} is in view with ${cells.length} cells, ${empty} empty`,
        );
      }
    }
  }
  return problems;
}

describe("a windowed tape never shows a blank line in view", () => {
  test("current on the first line, then scrolled to the middle and the end by scrollTop and by wheel", async () => {
    const cells = values(3000);
    await render(<Tape cells={cells} current={0} width={420} />);
    await frames();
    const root = tapeRoot();
    // At 420 px a line holds 10 letters, so 3000 letters are 300 lines. The window draws far fewer.
    expect(root.querySelectorAll(".tape__block").length).toBeLessThan(300);
    expect(blankProblems(root)).toEqual([]);

    root.scrollTop = Math.round(root.scrollHeight / 2);
    await frames();
    expect(blankProblems(root)).toEqual([]);

    root.scrollTop = root.scrollHeight;
    await frames();
    expect(blankProblems(root)).toEqual([]);

    root.scrollTop = 0;
    await frames();
    await userEvent.wheel(root, { direction: "down", times: 12 });
    await frames();
    expect(root.scrollTop).toBeGreaterThan(0);
    expect(blankProblems(root)).toEqual([]);
  });

  test("current on the last cell while scrolled to the top: the jump lands on it, and the first paint is not blank", async () => {
    const cells = values(3000);
    const view = await render(<Tape cells={cells} current={0} width={420} />);
    await frames();
    const root = tapeRoot();
    root.scrollTop = 0;
    await frames();
    await view.rerender(<Tape cells={cells} current={2999} width={420} />);
    // Right after the commit, before any frame: the lines on screen are already drawn.
    expect(blankProblems(root)).toEqual([]);
    await frames();
    expect(root.scrollTop).toBeGreaterThan(root.scrollHeight / 2);
    expect(blankProblems(root)).toEqual([]);
  });

  test("during playback, each step's current line is in view and nothing in view is blank", async () => {
    const cells = values(3000);
    const view = await render(<Tape cells={cells} current={0} width={420} />);
    for (let step = 1; step <= 40; step++) {
      await view.rerender(
        <Tape cells={cells} current={step * 57} width={420} />,
      );
      await frames();
      expect(blankProblems(tapeRoot())).toEqual([]);
    }
  });

  test("after a resize that changes the letters per line", async () => {
    const cells = values(3000);
    const view = await render(
      <Tape cells={cells} current={1500} width={420} />,
    );
    await frames();
    const before = tapeRoot().querySelectorAll(".tape__block").length;
    await view.rerender(<Tape cells={cells} current={1500} width={760} />);
    await frames();
    const after = tapeRoot().querySelectorAll(".tape__block").length;
    expect(after).not.toBe(before);
    expect(blankProblems(tapeRoot())).toEqual([]);
  });

  test("after the tape becomes shorter", async () => {
    const view = await render(
      <Tape cells={values(3000)} current={2900} width={420} />,
    );
    await frames();
    tapeRoot().scrollTop = tapeRoot().scrollHeight;
    await frames();
    await view.rerender(<Tape cells={values(700)} current={600} width={420} />);
    await frames();
    expect(blankProblems(tapeRoot())).toEqual([]);
  });

  test("the total height matches a window that draws every line, to within 1 px", async () => {
    const cells = values(3000);
    const windowed = await render(
      <Tape cells={cells} current={1200} width={420} />,
    );
    await frames();
    tapeRoot().scrollTop = 4000;
    await frames();
    const heightWindowed = tapeRoot().scrollHeight;
    await windowed.unmount();

    const full = await render(
      <Tape
        cells={cells}
        current={1200}
        width={420}
        windowAboveLines={Infinity}
      />,
    );
    await frames();
    // Every line, at 10 letters a line: 3000 letters are 300 lines.
    expect(tapeRoot().querySelectorAll(".tape__block").length).toBe(300);
    const heightFull = tapeRoot().scrollHeight;
    await full.unmount();

    expect(Math.abs(heightWindowed - heightFull)).toBeLessThanOrEqual(1);
  });
});

describe("only a long tape is windowed", () => {
  test("a 400 character text at 320 px draws every line, with no spacer", async () => {
    await render(<Tape cells={values(400)} current={100} width={320} />);
    await frames();
    const root = tapeRoot();
    const blocks = root.querySelectorAll(".tape__block").length;
    // 320 px gives 8 letters a line, so 400 letters are 50 lines: at or below the threshold.
    expect(blocks).toBe(50);
    expect(blocks).toBeLessThanOrEqual(WINDOW_THRESHOLD_LINES);
    // Spacers are the only direct children that are hidden. The row markers are hidden too, so count the direct ones.
    expect(root.querySelectorAll(':scope > [aria-hidden="true"]').length).toBe(
      0,
    );
  });
});
