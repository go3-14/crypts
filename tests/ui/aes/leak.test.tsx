import { describe, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { renderToStaticMarkup } from "react-dom/server";
import { WhatItLeaks } from "../../../app/algorithms/aes/ui/WhatItLeaks";
import { leakSample } from "../../../app/algorithms/aes/analysis/leak";
import { chiSquared } from "../../../app/analysis/byteCounts";

// FIPS 197 Appendix B key. The page uses the key it is given; the test does not depend on a value.
const APPENDIX_B_KEY = hexBytes("2b7e151628aed2a6abf7158809cf4f3c");
const OTHER_KEY = hexBytes("00000000000000000000000000000000");
const TIMING_RUNS = 7;
// Captured before any spy is installed, so the helpers below never count their own waits.
const nativeSetTimeout = window.setTimeout.bind(window);

// Counts the zero-delay timer tasks the component has scheduled while the spy was installed.
function zeroDelayTasks(spy: {
  mock: { calls: ReadonlyArray<readonly unknown[]> };
}): number {
  return spy.mock.calls.filter((call) => call[1] === 0).length;
}

async function waitUntil(condition: () => boolean, limitMs = 10000) {
  const started = performance.now();
  while (!condition()) {
    if (performance.now() - started > limitMs) {
      throw new Error("the condition was not met in time");
    }
    await new Promise<void>((resolve) => nativeSetTimeout(resolve, 5));
  }
}

function hexBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

// Renders the page and waits until the sliced sample has finished and the charts are drawn.
async function renderSettled() {
  const screen = await render(
    <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
  );
  await waitUntil(() => screen.container.querySelector("output") === null);
  return screen;
}

describe("WhatItLeaks", () => {
  test("status line while pending: pre-rendered markup shows Computing the sample and no chart", () => {
    const html = renderToStaticMarkup(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
    expect(html).toContain("Computing the sample");
    expect(html).toContain("<output");
    expect(html).not.toContain("<svg");
    expect(html).toContain("What it leaks");
  });

  test("after mount the pending line is removed and the charts are drawn", async () => {
    const { container } = await renderSettled();
    await expect.poll(() => container.querySelector("output")).toBeNull();
    expect(container.querySelectorAll("svg").length).toBe(2);
    expect(container.querySelector("h2")?.textContent).toBe("What it leaks");
  });

  test("summary text and limits text are shown", async () => {
    const { container } = await renderSettled();
    const text = container.textContent ?? "";
    expect(text).toContain(
      "No statistic here is expected to reveal anything about AES. This is not a proof of security. Real leaks come from misuse and from implementations.",
    );
    expect(text).toContain("A flat histogram does not prove security.");
    expect(text).toContain(
      "Block modes leak more than the block cipher does, and the page for ECB mode is planned.",
    );
    expect(text).not.toMatch(/AES is secure|is proven secure/i);
  });

  test("reference label, and the output and input scale labels (1.2 and 100 percent)", async () => {
    const { container } = await renderSettled();
    const labels = Array.from(container.querySelectorAll("svg text")).map(
      (node) => node.textContent ?? "",
    );
    expect(labels).toContain("Scale 0 to 1.2% of bytes");
    expect(labels).toContain("Scale 0 to 100% of bytes");
    expect(labels).toContain("Uniform, 0.39% per value");
  });

  test("the chart titles match the UI spec", async () => {
    const { container } = await renderSettled();
    const titles = Array.from(container.querySelectorAll("figcaption")).map(
      (node) => node.textContent,
    );
    expect(titles).toEqual([
      "Output bytes, 4,096 blocks",
      "Input bytes, the counter",
    ]);
  });

  test("chi-squared line with 255 degrees of freedom and the average sentence are computed from the sample", async () => {
    const { container } = await renderSettled();
    const expected = chiSquared(
      leakSample(APPENDIX_B_KEY, 4096).outputCounts,
    ).toFixed(1);
    const text = container.textContent ?? "";
    expect(text).toContain(
      `Output bytes: chi-squared against uniform is ${expected} with 255 degrees of freedom.`,
    );
    expect(text).toContain("For uniform random bytes the average is 255.");
    expect(text).toContain("It does not show that the cipher is secure.");
  });

  test("the hidden input summary names 0 as the most common value, from the computed histogram", async () => {
    const { container } = await renderSettled();
    const summaries = Array.from(container.querySelectorAll("figure > p")).map(
      (node) => node.textContent,
    );
    expect(summaries).toContain("Input bytes: 0 is the most common value.");
    expect(summaries).toContain(
      "Output bytes: no value is much more common than the others.",
    );
  });

  test("sample timing in the browser, seven runs with median and range", () => {
    const times: number[] = [];
    for (let run = 0; run < TIMING_RUNS; run++) {
      const started = performance.now();
      leakSample(APPENDIX_B_KEY, 4096);
      times.push(performance.now() - started);
    }
    const middle = median(times);
    const low = Math.min(...times);
    const high = Math.max(...times);
    console.info(
      `LEAK_SAMPLE_TIMING_MS median=${middle.toFixed(1)} range=${low.toFixed(1)}-${high.toFixed(1)} runs=${times
        .map((t) => t.toFixed(1))
        .join(",")}`,
    );
    expect(times.every((t) => Number.isFinite(t) && t >= 0)).toBe(true);
  });

  test("the sample is built in at least 16 separate timer tasks, one per 256 blocks", async () => {
    const timers = vi.spyOn(window, "setTimeout");
    try {
      const { container } = await render(
        <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
      );
      await waitUntil(() => container.querySelector("output") === null);
      expect(zeroDelayTasks(timers)).toBeGreaterThanOrEqual(16);
    } finally {
      timers.mockRestore();
    }
  });

  test("a key change midway shows only the new key's sample, never the old one", async () => {
    const oldText = chiSquared(
      leakSample(APPENDIX_B_KEY, 4096).outputCounts,
    ).toFixed(1);
    const newText = chiSquared(
      leakSample(OTHER_KEY, 4096).outputCounts,
    ).toFixed(1);
    expect(newText).not.toBe(oldText);
    const timers = vi.spyOn(window, "setTimeout");
    try {
      const screen = await render(
        <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
      );
      // Three of the sixteen slices have run, so the old key's sample is still pending.
      await waitUntil(() => zeroDelayTasks(timers) >= 3);
      expect(screen.container.querySelector("output")).not.toBeNull();
      await screen.rerender(<WhatItLeaks keyBytes={OTHER_KEY} keySize={128} />);
      await waitUntil(() => screen.container.querySelector("output") === null);
      const text = screen.container.textContent ?? "";
      expect(text).toContain(
        `Output bytes: chi-squared against uniform is ${newText} with 255 degrees of freedom.`,
      );
      expect(text).not.toContain(
        `chi-squared against uniform is ${oldText} with 255`,
      );
    } finally {
      timers.mockRestore();
    }
  });

  test("unmounting midway clears the pending slice and schedules no more", async () => {
    const timers = vi.spyOn(window, "setTimeout");
    const clears = vi.spyOn(window, "clearTimeout");
    try {
      const screen = await render(
        <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
      );
      await waitUntil(() => zeroDelayTasks(timers) >= 3);
      // The most recent zero-delay timer is the slice still waiting to run.
      const pendingIndex = timers.mock.calls
        .map((call, index) => (call[1] === 0 ? index : -1))
        .filter((index) => index >= 0)
        .pop();
      const pendingId = timers.mock.results[pendingIndex ?? -1]?.value;
      const scheduled = zeroDelayTasks(timers);
      await screen.unmount();
      expect(clears.mock.calls.map((call) => call[0])).toContain(pendingId);
      await new Promise<void>((resolve) => nativeSetTimeout(resolve, 100));
      expect(zeroDelayTasks(timers)).toBe(scheduled);
    } finally {
      timers.mockRestore();
      clears.mockRestore();
    }
  });
});

// The uniform label must not touch a bar or a horizontal grid line. Checked on the drawn geometry, at a
// phone width and a desktop width, so the test is about the layout and not about the sample.
async function expectUniformLabelClear(width: number) {
  await page.viewport(width, 800);
  const screen = await renderSettled();
  const label = Array.from(screen.container.querySelectorAll("text")).find(
    (node) => (node.textContent ?? "").startsWith("Uniform,"),
  );
  expect(label, "the uniform label is drawn").toBeDefined();
  const box = label!.getBBox();
  const overlapsBox = (other: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) =>
    box.x < other.x + other.width &&
    other.x < box.x + box.width &&
    box.y < other.y + other.height &&
    other.y < box.y + box.height;
  const problems: string[] = [];
  for (const bar of Array.from(screen.container.querySelectorAll("rect"))) {
    if (overlapsBox(bar.getBBox()))
      problems.push(`touches a bar at x ${Math.round(bar.getBBox().x)}`);
  }
  for (const line of Array.from(screen.container.querySelectorAll("line"))) {
    const y1 = Number(line.getAttribute("y1"));
    const y2 = Number(line.getAttribute("y2"));
    if (y1 !== y2) continue;
    const x1 = Number(line.getAttribute("x1"));
    const x2 = Number(line.getAttribute("x2"));
    const crossesX =
      box.x < Math.max(x1, x2) && Math.min(x1, x2) < box.x + box.width;
    if (crossesX && y1 >= box.y - 1 && y1 <= box.y + box.height + 1) {
      problems.push(`touches a grid line at y ${Math.round(y1)}`);
    }
  }
  expect(problems).toEqual([]);
}

describe("the uniform label", () => {
  test("is clear of every bar and grid line at a phone width (320 px)", async () => {
    await expectUniformLabelClear(320);
  }, 60_000);

  test("is clear of every bar and grid line at a desktop width (1280 px)", async () => {
    await expectUniformLabelClear(1280);
  }, 60_000);
});
