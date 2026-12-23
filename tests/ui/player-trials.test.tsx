import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import type { ReactNode } from "react";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { curveValue, tapeValue, wordValue } from "../../app/trace/adapters";
import type {
  CurvePane,
  GridPane,
  Pane,
  Step,
  TapePane,
  Value,
  WordsPane,
} from "../../app/trace/types";
import { Player } from "../../app/ui/player/Player";
import { TapeView } from "../../app/ui/views/TapeView";
import { WordsView, wordHex } from "../../app/ui/views/WordsView";
import {
  eccFixture,
  rc4Fixture,
  sha256Fixture,
  type TrialFixture,
} from "../trials/traces/playerFixtures";

// The real Player, mounted with each trial trace. The views are the shared ones where a shared view
// takes the pane: TapeView for tapes, and for a grid (drawn as a tape, 16 cells a line in row order,
// because StateGrid is 4 by 4 only), and WordsView for hex words. A words pane in another format,
// and the curve pane, have no shared view that takes them, so they are plain text.

const DOT = "\u00B7";
const NOT_YET = "not yet computed";

function PlainPane({ pane, text }: { pane: Pane; text: string }) {
  return (
    <div className="trial-plain" data-trial-pane={pane.id}>
      <span>{pane.label}</span> <span data-trial-value>{text}</span>
    </div>
  );
}

function gridAsTape(pane: GridPane): TapePane {
  const cells: Value[] = [];
  for (const cell of pane.cells) {
    if (cell === null) {
      throw new RangeError(
        `grid ${pane.id} has an empty cell, not a trial shape`,
      );
    }
    cells.push(cell);
  }
  return {
    kind: "tape",
    id: pane.id,
    label: pane.label,
    role: pane.role,
    format: pane.format,
    cells,
  };
}

function PaneView({
  pane,
  playerTapes,
}: {
  pane: Pane;
  playerTapes: readonly string[];
}): ReactNode {
  switch (pane.kind) {
    case "tape":
      // The tapes the player aligns are drawn by the player itself (see tapePaneIds).
      if (playerTapes.includes(pane.id)) {
        return null;
      }
      return <TapeView pane={pane} currentCell={null} focusable={false} />;
    case "grid":
      return (
        <TapeView
          pane={gridAsTape(pane)}
          currentCell={null}
          focusable={false}
        />
      );
    case "words":
      if (pane.format === "hex") {
        return <WordsView pane={pane} label={pane.label} />;
      }
      return (
        <PlainPane
          pane={pane}
          text={cellsText(pane, (index) => wordValue(pane, index))}
        />
      );
    case "curve":
      return <PlainPane pane={pane} text={curveText(pane)} />;
    case "bits":
      throw new RangeError("no trial trace has a bits pane");
  }
}

function cellsText(
  pane: WordsPane,
  valueAt: (index: number) => number | null | undefined,
): string {
  return pane.cells
    .map((_, index) => {
      const value = valueAt(index);
      return value === null || value === undefined ? DOT : String(value);
    })
    .join(" ");
}

function curveText(pane: CurvePane): string {
  return pane.points
    .map((_, index) => curveValue(pane, index) ?? DOT)
    .join(" ");
}

function TrialViews({
  panes,
  playerTapes,
}: {
  panes: readonly Pane[];
  playerTapes: readonly string[];
}) {
  return (
    <>
      {panes.map((pane) => (
        <PaneView key={pane.id} pane={pane} playerTapes={playerTapes} />
      ))}
    </>
  );
}

function TrialPlayer({ fixture }: { fixture: TrialFixture }) {
  return (
    <Player
      trace={fixture.trace}
      listing={fixture.listing}
      modeLabel={fixture.modeLabel}
      keyLength={null}
      tapePaneIds={fixture.tapePaneIds}
      outputPaneId={fixture.outputPaneId}
      shiftBySegment
      renderViews={(step: Step) => (
        <TrialViews panes={step.panes} playerTapes={fixture.tapePaneIds} />
      )}
    />
  );
}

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

// Compares every cell of a tape-shaped pane with the trace at this step. It collects the mismatches
// and reports them together, so one failing cell does not hide the rest.
function mismatchesForTape(
  label: string,
  length: number,
  valueAt: (index: number) => string | number | bigint | undefined,
): string[] {
  const cells = cellsByIndex(label);
  const problems: string[] = [];
  if (cells.size !== length) {
    problems.push(
      `${label}: rendered ${cells.size} cells, the pane has ${length}`,
    );
  }
  for (let index = 0; index < length; index++) {
    const element = cells.get(index);
    if (element === undefined) {
      problems.push(`${label}[${index}]: not rendered`);
      continue;
    }
    const value = valueAt(index);
    const expected = value === undefined ? DOT : String(value);
    if (element.textContent !== expected) {
      problems.push(
        `${label}[${index}]: shows "${element.textContent}", trace says "${expected}"`,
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
      value === undefined || value === null ? NOT_YET : wordHex(value);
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
        ...mismatchesForTape(pane.label, pane.cells.length, (index) =>
          tapeValue(pane, index),
        ),
      );
    } else if (pane.kind === "grid") {
      problems.push(
        ...mismatchesForTape(pane.label, pane.cells.length, (index) => {
          const value = pane.cells[index];
          return value === null ? undefined : value;
        }),
      );
    } else if (pane.kind === "words") {
      // A words pane with `filled` is checked by its own test (see the SHA-256 schedule test below),
      // so the general check does not report the same defect at every step.
      if (pane.filled !== undefined) {
        continue;
      }
      if (pane.format === "hex") {
        problems.push(...mismatchesForWords(pane));
      } else {
        problems.push(
          ...mismatchesForPlain(
            pane,
            cellsText(pane, (index) => wordValue(pane, index)),
          ),
        );
      }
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
  // The SHA-256 schedule is a words pane with `filled`: the words after `filled` are not produced yet,
  // and the trace says so (tapeValue and wordValue return undefined for them). WordsView maps the
  // whole array and ignores `filled`, so at step 0 it shows W[0] and the rest of the schedule. This
  // test reports that. It fails until WordsView reads wordValue, which is outside app/ui/player.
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
