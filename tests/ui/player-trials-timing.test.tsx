import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { cdp, userEvent } from "vitest/browser";
import type { Trace } from "../../app/trace/types";
import { rc4Fixture, type TrialFixture } from "../trials/traces/playerFixtures";
import { TrialPlayer } from "./trialPlayer";

// Responsiveness of the step player on the long trial trace (RC4 with 3000 keystream bytes, 3258 steps).
// Two kinds of check. The ordinary assertions do not depend on machine speed: the number of trace reads
// and of DOM writes per move, and the number of cells each tape draws, compared between a short trace and
// the long one. The timings are logged, not asserted, because they depend on the machine. They are the
// numbers recorded in the Freeze gate of 02-TRIAL-FINDINGS.md.

const settle = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

function button(label: string): HTMLButtonElement {
  const element = document.querySelector<HTMLButtonElement>(
    `button[aria-label="${label}"]`,
  );
  if (element === null) {
    throw new Error(`the ${label} button is not rendered`);
  }
  return element;
}

function playerRoot(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".player");
  if (element === null) {
    throw new Error("the player is not rendered");
  }
  return element;
}

function counterText(): string {
  return (
    document.querySelector<HTMLElement>(".transport__counter")?.textContent ??
    ""
  );
}

function cellCount(label: string): number {
  return document.querySelectorAll(
    `[role="group"][aria-label="${label}"] [data-cell-index]`,
  ).length;
}

// Counts the trace reads the player makes. The trace itself is unchanged.
function countedTrace(trace: Trace, counter: { reads: number }): Trace {
  return {
    length: trace.length,
    segments: trace.segments,
    at(index: number) {
      counter.reads += 1;
      return trace.at(index);
    },
    find(stepId: string) {
      return trace.find(stepId);
    },
  };
}

interface MoveTiming {
  // The time the synchronous click takes, on the main thread.
  syncMs: number;
  // The time until the page has settled: the click, the React render and the DOM commit, and the
  // next task. This is the time a learner waits for a move.
  settleMs: number;
  // DOM writes the move made under the player (records from a MutationObserver).
  domWrites: number;
  changed: boolean;
}

// Times one move from a transport button on the main thread.
async function timeMove(label: string): Promise<MoveTiming> {
  let domWrites = 0;
  const observer = new MutationObserver((records) => {
    domWrites += records.length;
  });
  observer.observe(playerRoot(), {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  const before = counterText();
  const t0 = performance.now();
  button(label).click();
  const syncMs = performance.now() - t0;
  await settle();
  const settleMs = performance.now() - t0;
  await settle();
  observer.disconnect();
  return {
    syncMs,
    settleMs,
    domWrites,
    changed: counterText() !== before,
  };
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
    : (sorted[middle] ?? 0);
}

function percentile(values: readonly number[], fraction: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.ceil(fraction * sorted.length) - 1,
  );
  return sorted[Math.max(0, index)] ?? 0;
}

const round = (value: number) => Math.round(value * 10) / 10;

interface CountReport {
  readsPerMove: number;
  domWritesPerMove: number;
  stateCells: number;
  keystreamCells: number;
}

// The machine-independent counts for one trace length: reads and DOM writes per Step forward, and the
// cells the state and keystream tapes draw.
async function countsFor(
  fixture: TrialFixture,
  reads: { reads: number },
): Promise<CountReport> {
  const view = await render(
    <TrialPlayer
      fixture={fixture}
      trace={countedTrace(fixture.trace, reads)}
    />,
  );
  // Mounting reads every step once (the letter steps and the cell map), so count the moves only.
  reads.reads = 0;
  const moves = 5;
  let domWrites = 0;
  for (let i = 0; i < moves; i++) {
    const timing = await timeMove("Step forward");
    domWrites += timing.domWrites;
    expect(timing.changed).toBe(true);
  }
  const counts = {
    readsPerMove: reads.reads / moves,
    domWritesPerMove: domWrites / moves,
    stateCells: cellCount("state S, 256 cells"),
    keystreamCells: cellCount("keystream bytes"),
  };
  // One player at a time: the page queries find the first player mounted.
  await view.unmount();
  return counts;
}

// The timing measurements of one trace: steps, one jump to the end and back, and a scrub.
async function measureTrace(
  fixture: TrialFixture,
  label: string,
): Promise<Record<string, number | string>> {
  const longTasks: number[] = [];
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      longTasks.push(entry.duration);
    }
  });
  observer.observe({ type: "longtask", buffered: false });

  const view = await render(<TrialPlayer fixture={fixture} />);
  const steps: MoveTiming[] = [];
  for (let i = 0; i < 30; i++) {
    steps.push(await timeMove("Step forward"));
  }
  const toEnd = await timeMove("Go to end");
  const toStart = await timeMove("Go to start");
  const scrub = await scrubAcross(60);
  observer.disconnect();
  await view.unmount();
  const stepTimes = steps.map((step) => step.settleMs);
  const report: Record<string, number | string> = {
    trace: label,
    steps: stepTimes.length,
    stepMedianMs: round(median(stepTimes)),
    stepP95Ms: round(percentile(stepTimes, 0.95)),
    stepMaxMs: round(Math.max(...stepTimes)),
    stepSyncMedianMs: round(median(steps.map((step) => step.syncMs))),
    jumpToEndMs: round(toEnd.settleMs),
    jumpToStartMs: round(toStart.settleMs),
    scrubMoves: scrub.moves,
    scrubDistinctSteps: scrub.distinct,
    scrubLatencyMedianMs: round(median(scrub.latencies)),
    scrubLatencyP95Ms: round(percentile(scrub.latencies, 0.95)),
    scrubLatencyMaxMs: round(Math.max(...scrub.latencies)),
    longTasksOver50ms: longTasks.length,
    longTaskMaxMs: round(longTasks.length === 0 ? 0 : Math.max(...longTasks)),
  };
  console.log(`[responsiveness] ${JSON.stringify(report)}`);
  return report;
}

function sliderControl(): HTMLElement {
  const control = document.querySelector<HTMLElement>(".slider-control");
  if (control === null) {
    throw new Error("the step slider is not rendered");
  }
  return control;
}

// Drags the slider across its width in `positions` pointer moves, and times each move as the gap between
// the pointer event and the counter's DOM change.
async function scrubAcross(positions: number) {
  const control = sliderControl();
  const { width, height } = control.getBoundingClientRect();
  const y = Math.round(height / 2);
  let lastMoveAt = 0;
  let lastCounterAt = 0;
  const onMove = () => {
    lastMoveAt = performance.now();
  };
  window.addEventListener("pointermove", onMove, { capture: true });
  const counterObserver = new MutationObserver(() => {
    lastCounterAt = performance.now();
  });
  const counter = document.querySelector(".transport__counter");
  if (counter !== null) {
    counterObserver.observe(counter, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  }
  const latencies: number[] = [];
  const seen = new Set<string>();
  try {
    await userEvent.pointer([
      { target: control, coords: { x: 0, y } },
      "[MouseLeft>]",
    ]);
    for (let i = 0; i < positions; i++) {
      const x = Math.min(
        Math.round((i / (positions - 1)) * (width - 1)),
        Math.round(width) - 1,
      );
      const before = counterText();
      await userEvent.pointer({ target: control, coords: { x, y } });
      // Wait until the counter has taken this move, so each latency is for one move.
      await settle();
      await settle();
      if (counterText() !== before) {
        latencies.push(lastCounterAt - lastMoveAt);
      }
      seen.add(counterText());
    }
  } finally {
    await userEvent.pointer("[/MouseLeft]");
    window.removeEventListener("pointermove", onMove, { capture: true });
    counterObserver.disconnect();
  }
  return { moves: positions, distinct: seen.size, latencies };
}

async function withCpuRate(
  rate: number,
  run: () => Promise<void>,
): Promise<void> {
  const session = cdp();
  await session.send("Emulation.setCPUThrottlingRate", { rate });
  try {
    await run();
  } finally {
    await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  }
}

describe("step player responsiveness on the trial traces", () => {
  test("per move, the player reads the same number of steps and writes the same DOM, short trace or long", async () => {
    const short = await countsFor(rc4Fixture(16), { reads: 0 });
    const long = await countsFor(rc4Fixture(3000), { reads: 0 });
    console.log(`[responsiveness] counts ${JSON.stringify({ short, long })}`);
    // Reads per move: the player reads the current step, and no other step, on every move.
    expect(long.readsPerMove).toBe(short.readsPerMove);
    expect(long.readsPerMove).toBeLessThanOrEqual(2);
    // DOM writes per move depend on what changed in the step, not on the trace length.
    expect(long.domWritesPerMove).toBe(short.domWritesPerMove);
    // The state grid draws its 256 cells at both lengths.
    expect(short.stateCells).toBe(256);
    expect(long.stateCells).toBe(256);
    // The keystream tape draws every cell at every step, so its cell count is the trace's keystream length.
    // This is the linear cost the timing numbers measure. The keystream cells are 16 and 3000.
    expect(short.keystreamCells).toBe(16);
    expect(long.keystreamCells).toBe(3000);
  });

  test("normal speed: a move, a jump to the end, and a scrub on the 3258-step RC4 trace", async () => {
    await measureTrace(rc4Fixture(16), "RC4, 16 keystream bytes");
    await measureTrace(rc4Fixture(3000), "RC4, 3000 keystream bytes");
  }, 180_000);

  test("4x CPU throttling: the same measurements on the 3258-step RC4 trace", async () => {
    await withCpuRate(4, async () => {
      await measureTrace(rc4Fixture(3000), "RC4, 3000 keystream bytes, 4x CPU");
    });
  }, 180_000);
});
