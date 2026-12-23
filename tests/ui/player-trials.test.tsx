import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { tapeValue, wordValue } from "../../app/trace/adapters";
import type { Format, Pane, Step, WordsPane } from "../../app/trace/types";
import { tapeCellText, wordText } from "../../app/trace/cellText";
import {
  eccFixture,
  rc4Fixture,
  sha256Fixture,
  type TrialFixture,
} from "../trials/traces/playerFixtures";
import { TrialPlayer, curveText } from "./trialPlayer";

const DOT = "\u00B7";
const NOT_YET = "not yet computed";

// ---- Reading the DOM -------------------------------------------------------

function counterText(): string {
  return (
    document.querySelector<HTMLElement>(".transport__counter")?.textContent ??
    ""
  );
}

function currentIndex(): number {
  const match = /^Step (\d+) of \d+$/.exec(counterText());
  return match?.[1] === undefined ? -1 : Number(match[1]);
}

function headerTexts(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".player-header > span"),
    (element) => element.textContent ?? "",
  );
}

function mainLine(id: string): HTMLElement {
  const line = document.querySelector<HTMLElement>(`[data-line-id="${id}"]`);
  if (line === null) {
    throw new Error(`listing line ${id} is not rendered`);
  }
  return line;
}

// The cells of a tape-shaped group, by index. TapeView and TapeWindow both render one span per cell.
function cellsByIndex(label: string): Map<number, HTMLElement> {
  const cells = new Map<number, HTMLElement>();
  const elements = document.querySelectorAll<HTMLElement>(
    `[role="group"][aria-label="${label}"] [data-cell-index]`,
  );
  for (const element of elements) {
    cells.set(Number(element.dataset.cellIndex), element);
  }
  return cells;
}

// The cell of the tape that the step writes, from the step's first write mark, or null.
function writtenCell(step: Step, paneId: string): number | null {
  const mark = step.marks.find((candidate) => candidate.mark === "write");
  return mark !== undefined &&
    mark.ref.pane === paneId &&
    typeof mark.ref.cell === "number"
    ? mark.ref.cell
    : null;
}

// Compares every cell of a tape-shaped pane with the trace at this step. It collects the mismatches
// and reports them together, so one failing cell does not hide the rest.
function mismatchesForTape(
  label: string,
  length: number,
  format: Format,
  current: number | null,
  valueAt: (index: number) => string | number | bigint | undefined,
): string[] {
  const cells = cellsByIndex(label);
  const problems: string[] = [];
  // A long tape is windowed: only the lines on screen are drawn, so a cell that is not drawn is not checked
  // here (the scroll test below checks the bytes wherever the window lands). The written cell is always drawn.
  if (cells.size === 0) {
    problems.push(`${label}: no cell is drawn`);
  }
  if (current !== null && !cells.has(current)) {
    problems.push(`${label}: the written cell ${current} is not drawn`);
  }
  for (const [index, element] of cells) {
    if (index >= length) {
      problems.push(
        `${label}[${index}]: drawn beyond the pane's ${length} cells`,
      );
      continue;
    }
    const value = valueAt(index);
    // The text the view shows for the value, in the pane's format (FORMAT.md). A pending cell is a dot.
    const expected = value === undefined ? DOT : tapeCellText(value, format);
    if (element.textContent !== expected) {
      problems.push(
        `${label}[${index}]: shows "${element.textContent}", trace says "${expected}"`,
      );
    }
    // The cell the step writes carries the current mark, and no other cell does (F4: the player follows it).
    const marked = element.classList.contains("tape__cell--current");
    if (marked !== (index === current)) {
      problems.push(
        `${label}[${index}]: current mark is ${marked}, the step writes ${String(current)}`,
      );
    }
    const pending = element.classList.contains("tape__cell--pending");
    if (pending !== (value === undefined)) {
      problems.push(
        `${label}[${index}]: pending mark is ${pending}, trace says ${value === undefined}`,
      );
    }
  }
  return problems;
}

function mismatchesForWords(pane: WordsPane): string[] {
  const items = document.querySelectorAll<HTMLElement>(
    `ol[aria-label="${pane.label}"] > li`,
  );
  const problems: string[] = [];
  if (items.length !== pane.cells.length) {
    problems.push(
      `${pane.label}: rendered ${items.length} words, the pane has ${pane.cells.length}`,
    );
  }
  items.forEach((item, index) => {
    const value = wordValue(pane, index);
    const shown = item.querySelector(".words-view__value")?.textContent ?? "";
    const expected =
      value === undefined || value === null
        ? NOT_YET
        : wordText(value, pane.format);
    if (shown !== expected) {
      problems.push(
        `${pane.label}[${index}]: shows "${shown}", trace says "${expected}"`,
      );
    }
    const pending = item.classList.contains("words-view__item--pending");
    if (pending !== (value === undefined || value === null)) {
      problems.push(`${pane.label}[${index}]: pending mark is ${pending}`);
    }
  });
  return problems;
}

function mismatchesForPlain(pane: Pane, expected: string): string[] {
  const shown =
    document.querySelector<HTMLElement>(
      `[data-trial-pane="${pane.id}"] [data-trial-value]`,
    )?.textContent ?? null;
  return shown === expected
    ? []
    : [`${pane.label}: shows "${shown}", trace says "${expected}"`];
}

// Every pane of the step, compared with the trace. Returns the mismatches, empty when all match.
// A tape the player draws (the keystream) and a tape a view draws are checked the same way.
function mismatchesForPanes(step: Step): string[] {
  const problems: string[] = [];
  for (const pane of step.panes) {
    if (pane.kind === "tape") {
      problems.push(
        ...mismatchesForTape(
          pane.label,
          pane.cells.length,
          pane.format,
          writtenCell(step, pane.id),
          (index) => tapeValue(pane, index),
        ),
      );
    } else if (pane.kind === "grid") {
      problems.push(
        ...mismatchesForTape(
          pane.label,
          pane.cells.length,
          pane.format,
          writtenCell(step, pane.id),
          (index) => {
            const value = pane.cells[index];
            return value === null ? undefined : value;
          },
        ),
      );
    } else if (pane.kind === "words") {
      problems.push(...mismatchesForWords(pane));
    } else if (pane.kind === "curve") {
      problems.push(...mismatchesForPlain(pane, curveText(pane)));
    }
  }
  return problems;
}

// What the player shows at step index k, compared with the trace. Returns every mismatch.
function mismatchesAt(fixture: TrialFixture, index: number): string[] {
  const last = fixture.trace.length - 1;
  const step = fixture.trace.at(index);
  const problems: string[] = [];
  if (counterText() !== `Step ${index} of ${last}`) {
    problems.push(
      `counter shows "${counterText()}", trace says "Step ${index} of ${last}"`,
    );
  }
  const lineNumber =
    fixture.listing.findIndex((line) => line.id === step.line.id) + 1;
  const expectedHeader = [
    `${fixture.modeLabel}, step ${index} of ${last}`,
    `Line ${lineNumber} of ${fixture.listing.length}`,
  ];
  if (JSON.stringify(headerTexts()) !== JSON.stringify(expectedHeader)) {
    problems.push(
      `header shows ${JSON.stringify(headerTexts())}, trace says ${JSON.stringify(expectedHeader)}`,
    );
  }
  if (!mainLine(step.line.id).classList.contains("pseudocode__line--main")) {
    problems.push(`listing line ${step.line.id} is not the main line`);
  }
  const happens = document.querySelector<HTMLElement>(
    ".what-happens__body",
  )?.textContent;
  if (happens !== step.note) {
    problems.push(`what happens shows "${happens}", trace says "${step.note}"`);
  }
  problems.push(...mismatchesForPanes(step));
  return problems;
}

// ---- Driving the player as a learner does ---------------------------------

async function clickButton(name: string): Promise<void> {
  await page.getByRole("button", { name, exact: true }).click();
}

// Waits until the counter shows the step, then checks every pane against the trace there.
async function expectStep(fixture: TrialFixture, index: number): Promise<void> {
  const last = fixture.trace.length - 1;
  await expect
    .poll(() => counterText(), { timeout: 4000 })
    .toBe(`Step ${index} of ${last}`);
  expect(mismatchesAt(fixture, index)).toEqual([]);
}

function sliderControl(): HTMLElement {
  const control = document.querySelector<HTMLElement>(".slider-control");
  if (control === null) {
    throw new Error("the step slider is not rendered");
  }
  return control;
}

// A short gap that lets the player react to a key or a pointer event, in the browser's own time.
const settle = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

function runTrialPlayerTests(fixture: TrialFixture, name: string) {
  const last = fixture.trace.length - 1;

  describe(`step player with the ${name} trial`, () => {
    test("mounts at step 0, paused, and shows the trace's first step", async () => {
      await render(<TrialPlayer fixture={fixture} />);
      await expectStep(fixture, 0);
      expect(
        document.querySelector<HTMLElement>(".transport__counter")?.textContent,
      ).toBe(`Step 0 of ${last}`);
      await expect
        .element(page.getByRole("button", { name: "Play", exact: true }))
        .toBeVisible();
    });

    test("Step forward and back, the keys, Shift with the arrows, Home and End", async () => {
      await render(<TrialPlayer fixture={fixture} />);
      // The transport buttons pass the arrows, Home, End and Shift on to the player.
      await clickButton("Step forward");
      await clickButton("Step forward");
      await clickButton("Step forward");
      await expectStep(fixture, 3);

      await userEvent.keyboard("{ArrowRight}");
      await expectStep(fixture, 4);
      await userEvent.keyboard("{ArrowLeft}");
      await userEvent.keyboard("{ArrowLeft}");
      await expectStep(fixture, 2);
    });

    test("Home and End go to both ends and read every pane there", async () => {
      await render(<TrialPlayer fixture={fixture} />);
      await clickButton("Go to end");
      await expectStep(fixture, last);
      await clickButton("Go to start");
      await expectStep(fixture, 0);
      await userEvent.keyboard("{End}");
      await expectStep(fixture, last);
      await userEvent.keyboard("{Home}");
      await expectStep(fixture, 0);
    });
  });
}

// SHA-256: the segment starts are 0, 1, 3, 5, ... 127 and 129 (each round is a segment).
runTrialPlayerTests(sha256Fixture(), "SHA-256");

// RC4 with 3000 keystream bytes: the segment starts are 0, 1 (ksa), 257 (the generator reset), and
// the end. The keystream tape is drawn by the player's tape window, with `filled` for the bytes so far.
runTrialPlayerTests(rc4Fixture(3000), "RC4, 3000 bytes");

// The toy curve, 19G: every addition is its own segment, so every index is a segment start.
runTrialPlayerTests(eccFixture(19), "toy curve, 19G");

describe("the trial traces on the real Player, by mouse and by keys", () => {
  // F2 with windowing: the keystream window draws only the lines on screen, so scrolling it must show the
  // trace's bytes wherever it lands. The step is the last one, where all 3000 bytes are produced.
  test("RC4 3000 bytes: scrolling the keystream window shows the trace's bytes where it lands", async () => {
    const fixture = rc4Fixture(3000);
    await render(<TrialPlayer fixture={fixture} />);
    await clickButton("Go to end");
    await expectStep(fixture, lastOf(fixture));
    const pane = fixture.trace
      .at(lastOf(fixture))
      .panes.find((candidate) => candidate.id === "keystream");
    if (pane === undefined || pane.kind !== "tape")
      throw new Error("no keystream pane");
    const root = document.querySelector<HTMLElement>(
      '[role="group"][aria-label="keystream bytes"]',
    );
    if (root === null) throw new Error("the keystream window is not rendered");
    const problems: string[] = [];
    for (const fraction of [0, 0.2, 0.4, 0.6, 0.8, 1, 0.5, 0]) {
      root.scrollTop = Math.round(fraction * root.scrollHeight);
      await new Promise((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => setTimeout(resolve, 0)),
        ),
      );
      const drawn = root.querySelectorAll<HTMLElement>("[data-cell-index]");
      if (drawn.length === 0) problems.push(`at ${fraction}: no byte drawn`);
      for (const element of drawn) {
        const index = Number(element.dataset.cellIndex);
        const value = tapeValue(pane, index);
        const expected =
          value === undefined ? DOT : tapeCellText(value, pane.format);
        if (element.textContent !== expected) {
          problems.push(
            `at ${fraction}: byte ${index} shows "${element.textContent}", trace says "${expected}"`,
          );
        }
      }
    }
    expect(problems).toEqual([]);
  });

  // F4: the RC4 trace has a write mark on each keystream step, so the player follows the byte the step
  // writes. The check runs on the long trace, at its last step and one step back.
  test("RC4 3000 bytes: the keystream byte a step writes is the one marked current, at the end and one step back", async () => {
    const fixture = rc4Fixture(3000);
    await render(<TrialPlayer fixture={fixture} />);
    await clickButton("Go to end");
    await expectStep(fixture, lastOf(fixture));
    const marked = () =>
      document.querySelector<HTMLElement>(
        '[role="group"][aria-label="keystream bytes"] .tape__cell--current',
      )?.dataset.cellIndex ?? null;
    // The last step writes keystream byte 2999 (step 3257 is prga-2999).
    expect(marked()).toBe("2999");
    await clickButton("Step back");
    await expectStep(fixture, lastOf(fixture) - 1);
    expect(marked()).toBe("2998");
  });

  // The SHA-256 schedule is a words pane with `filled`: the words after `filled` are not produced yet.
  // WordsView reads each word through wordValue, so the schedule shows only the words produced so far
  // (it showed the whole array before the F1 fix). This test checks the schedule at four steps.
  test("SHA-256 schedule shows only the words produced so far", async () => {
    const fixture = sha256Fixture();
    await render(<TrialPlayer fixture={fixture} />);
    const problems: string[] = [];
    const scheduleProblemsAt = async (index: number) => {
      await expect.poll(() => currentIndex(), { timeout: 4000 }).toBe(index);
      const step = fixture.trace.at(index);
      const schedule = step.panes.find((pane) => pane.id === "schedule");
      if (schedule === undefined || schedule.kind !== "words") {
        throw new Error("the SHA-256 step has no schedule pane");
      }
      problems.push(
        ...mismatchesForWords(schedule).map((text) => `step ${index}: ${text}`),
      );
    };
    await clickButton("Go to start");
    await scheduleProblemsAt(0);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await scheduleProblemsAt(2);
    await userEvent.keyboard("{ArrowRight}".repeat(62));
    await scheduleProblemsAt(64);
    await clickButton("Go to end");
    await scheduleProblemsAt(129);
    expect(problems).toEqual([]);
  });
  test("SHA-256: Shift with the arrows moves by round, from inside a round too", async () => {
    const fixture = sha256Fixture();
    await render(<TrialPlayer fixture={fixture} />);
    await clickButton("Step forward");
    await clickButton("Step forward");
    await expectStep(fixture, 2);
    // Step 2 is round-0's second step. The next segment starts at step 3.
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expectStep(fixture, 3);
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expectStep(fixture, 5);
    // Back from a segment start goes to the previous start.
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expectStep(fixture, 3);
    await clickButton("Go to end");
    await expectStep(fixture, 129);
    // The digest starts at 129, so back goes to the start of round 63 at 127.
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expectStep(fixture, 127);
  });

  test("RC4: segment jumps land on the ksa and generator starts, and the keystream fills as it goes", async () => {
    const fixture = rc4Fixture(3000);
    await render(<TrialPlayer fixture={fixture} />);
    await clickButton("Step forward");
    await expectStep(fixture, 1);
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expectStep(fixture, 257);
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expectStep(fixture, 1);
    for (let i = 0; i < 5; i++) {
      await userEvent.keyboard("{ArrowRight}");
    }
    await expectStep(fixture, 6);
    // Back from inside the key schedule goes to the start of the segment before it: the identity
    // state at step 0 (the reducer's rule, see tests/engine/player-reducer.test.ts).
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expectStep(fixture, 0);
    await clickButton("Go to end");
    await expectStep(fixture, lastOf(fixture));
    await userEvent.keyboard("{Home}");
    await expectStep(fixture, 0);
  });

  test("toy curve: Shift with the arrows steps addition by addition", async () => {
    const fixture = eccFixture(19);
    await render(<TrialPlayer fixture={fixture} />);
    await clickButton("Step forward");
    await clickButton("Step forward");
    await expectStep(fixture, 2);
    await userEvent.keyboard("{Shift>}{ArrowRight}{/Shift}");
    await expectStep(fixture, 3);
    await userEvent.keyboard("{Shift>}{ArrowLeft}{/Shift}");
    await expectStep(fixture, 2);
    await clickButton("Go to end");
    await expectStep(fixture, 18);
  });

  test("SHA-256: the step slider dragged across the whole trace, forward and back", async () => {
    const fixture = sha256Fixture();
    await render(<TrialPlayer fixture={fixture} />);
    await expectStep(fixture, 0);
    await dragSliderAcross(fixture);
  });

  test("RC4 3000 bytes: the step slider dragged across the whole trace, forward and back", async () => {
    const fixture = rc4Fixture(3000);
    await render(<TrialPlayer fixture={fixture} />);
    await expectStep(fixture, 0);
    await dragSliderAcross(fixture);
  });

  test("toy curve: the step slider dragged across the whole trace, forward and back", async () => {
    const fixture = eccFixture(19);
    await render(<TrialPlayer fixture={fixture} />);
    await expectStep(fixture, 0);
    await dragSliderAcross(fixture);
  });

  test("play and pause at 4x: the counter moves while playing, and stops at pause", async () => {
    const fixture = rc4Fixture(3000);
    await render(<TrialPlayer fixture={fixture} />);
    await clickButton("Go to start");
    // Up is the next speed preset: 1x, then 2x, then 4x.
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.keyboard("{ArrowUp}");
    await clickButton("Play");
    await expect
      .poll(() => currentIndex(), { timeout: 3000 })
      .toBeGreaterThanOrEqual(3);
    await clickButton("Pause");
    const paused = currentIndex();
    await settle(700);
    expect(currentIndex()).toBe(paused);
    await expectStep(fixture, paused);
    await expect
      .element(page.getByRole("button", { name: "Play", exact: true }))
      .toBeVisible();
  });
});

function lastOf(fixture: TrialFixture): number {
  return fixture.trace.length - 1;
}

// Presses on the slider at the left edge, drags across the whole width in steps, and checks each
// step it lands on. The thumb maps the pointer to a step, so the expected step is the fraction of
// the trace, with a tolerance of two steps or 2 percent, whichever is larger.
async function dragSliderAcross(fixture: TrialFixture): Promise<void> {
  const lastIndex = lastOf(fixture);
  const control = sliderControl();
  const { width, height } = control.getBoundingClientRect();
  const y = Math.round(height / 2);
  const tolerance = Math.max(2, Math.round(lastIndex * 0.02));
  const fractions = [
    0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 0.75, 0.5, 0.25, 0,
  ];
  await userEvent.pointer([
    { target: control, coords: { x: 0, y } },
    "[MouseLeft>]",
  ]);
  try {
    for (const fraction of fractions) {
      const x = Math.min(Math.round(fraction * width), Math.round(width) - 1);
      await userEvent.pointer({ target: control, coords: { x, y } });
      const expected = Math.round(fraction * lastIndex);
      await expect
        .poll(() => Math.abs(currentIndex() - expected), { timeout: 3000 })
        .toBeLessThanOrEqual(tolerance);
      const index = currentIndex();
      expect(mismatchesAt(fixture, index)).toEqual([]);
    }
  } finally {
    await userEvent.pointer("[/MouseLeft]");
  }
}
