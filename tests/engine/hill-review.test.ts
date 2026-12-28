// Review fixes for the Hill page (plan 04-40). A row step marks the output line only when its block completes,
// and the exploits text of the known-plaintext row has a real superscript that reads the same as the text.
import { describe, expect, it } from "vitest";
import { HILL_ATTACK_ROWS } from "../../app/algorithms/hill/attack-rows";
import { findEntry } from "../../app/catalogue/catalogue";
import { HILL_WORKING_KEY } from "../../app/algorithms/hill/examples";
import { buildHillTrace } from "../../app/algorithms/hill/trace";
import type { Trace } from "../../app/trace/types";

function ranById(trace: Trace, id: string): readonly string[] | undefined {
  for (let i = 0; i < trace.length; i += 1) {
    const step = trace.at(i);
    if (step.id === id) return step.ran;
  }
  return undefined;
}

describe("row steps of the Hill trace", () => {
  // Two blocks of two letters, so the first block has rows 1 and 2.
  const trace = buildHillTrace({ text: "ITIS", key: HILL_WORKING_KEY });

  it("does not mark the output line on row 1 of a block", () => {
    expect(ranById(trace, "enc/b1/r1")).toEqual(["loop", "multiply"]);
  });

  it("marks the output line on the last row of a block, when the block is output", () => {
    expect(ranById(trace, "enc/b1/r2")).toEqual(["loop", "multiply", "emit"]);
    expect(ranById(trace, "enc/b2/r2")).toEqual(["loop", "multiply", "emit"]);
  });
});

describe("Hill attack map rows", () => {
  it("gives the known-plaintext exploits a superscript that reads the same as the text", () => {
    const row = HILL_ATTACK_ROWS.find((item) => item.id === "known-plaintext");
    expect(row?.exploitsParts).toBeDefined();
    const joined = (row?.exploitsParts ?? [])
      .map((part) => (typeof part === "string" ? part : part.sup))
      .join("");
    expect(joined).toBe(row?.exploits);
    expect(row?.exploits).toContain("K = C P-1");
    expect(row?.exploitsParts).toContainEqual({ sup: "-1" });
  });

  it("leaves the demo words to the legend for both rows", () => {
    for (const row of HILL_ATTACK_ROWS) {
      expect(row.demoNote).toBe("");
    }
    expect(HILL_ATTACK_ROWS.map((row) => row.demo)).toEqual([
      "live-below",
      "text-only",
    ]);
  });
});

describe("Hill review fixes, part A", () => {
  it("the catalogue has a hill entry, so the page reads its date without a runtime throw (review A-12)", () => {
    expect(findEntry("hill")).toBeDefined();
  });
});
