// The analysis timing decision (plan 04-45, Open Item 7). The page runs the analysis on the main thread when the
// measured median is 100 ms or less, and the worker path exists only for a worker decision. The test reads the
// decision from timing.json and checks that the path the page takes matches it.
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";
import timing from "../../app/lab/identify/timing.json";

const TARGET_MS = 100;
const WORKER_FILE = fileURLToPath(
  new URL("../../app/lab/identify/identify.worker.ts", import.meta.url),
);

describe("identification timing decision", () => {
  test("the decision follows the measured median against the 100 ms target", () => {
    expect(timing.medianMs).toBeLessThanOrEqual(timing.maxMs);
    const expected = timing.medianMs <= TARGET_MS ? "main thread" : "worker";
    expect(timing.decision).toBe(expected);
  });

  test("the page takes the path the decision names: a worker file exists only for a worker decision", () => {
    expect(existsSync(WORKER_FILE)).toBe(timing.decision === "worker");
  });

  test("the file holds no absolute path and no corpus text", () => {
    const text = readFileSync(
      fileURLToPath(
        new URL("../../app/lab/identify/timing.json", import.meta.url),
      ),
      "utf8",
    );
    expect(text).not.toMatch(/\/home\//);
    expect(text).not.toMatch(/gsd-handoff/);
  });
});
