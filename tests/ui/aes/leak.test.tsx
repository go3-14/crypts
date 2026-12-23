import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { renderToStaticMarkup } from "react-dom/server";
import { WhatItLeaks } from "../../../app/algorithms/aes/ui/WhatItLeaks";
import {
  chiSquared,
  leakSample,
} from "../../../app/algorithms/aes/analysis/leak";

// FIPS 197 Appendix B key. The page uses the key it is given; the test does not depend on a value.
const APPENDIX_B_KEY = hexBytes("2b7e151628aed2a6abf7158809cf4f3c");
const TIMING_RUNS = 7;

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
    const { container } = await render(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
    await expect.poll(() => container.querySelector("output")).toBeNull();
    expect(container.querySelectorAll("svg").length).toBe(2);
    expect(container.querySelector("h2")?.textContent).toBe("What it leaks");
  });

  test("summary text and limits text are shown", async () => {
    const { container } = await render(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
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
    const { container } = await render(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
    const labels = Array.from(container.querySelectorAll("svg text")).map(
      (node) => node.textContent ?? "",
    );
    expect(labels).toContain("Scale 0 to 1.2% of bytes");
    expect(labels).toContain("Scale 0 to 100% of bytes");
    expect(labels).toContain("Uniform, 0.39% per value");
  });

  test("the chart titles match the UI spec", async () => {
    const { container } = await render(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
    const titles = Array.from(container.querySelectorAll("figcaption")).map(
      (node) => node.textContent,
    );
    expect(titles).toEqual([
      "Output bytes, 4,096 blocks",
      "Input bytes, the counter",
    ]);
  });

  test("chi-squared line with 255 degrees of freedom and the average sentence are computed from the sample", async () => {
    const { container } = await render(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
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
    const { container } = await render(
      <WhatItLeaks keyBytes={APPENDIX_B_KEY} keySize={128} />,
    );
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
});
