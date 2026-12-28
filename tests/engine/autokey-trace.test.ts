import { describe, expect, it } from "vitest";
import {
  AUTOKEY_LISTING_ID,
  autokeyLines,
} from "../../app/algorithms/autokey/listing";
import { buildAutokeyTrace } from "../../app/algorithms/autokey/trace";
import { AutokeyPrimerError } from "../../app/engine/autokey";
import { PLAYER_CHAR_LIMIT } from "../../app/engine/limits";
import { traceViolations } from "../../app/trace/invariants";
import type { Pane, Step, TapePane, Trace } from "../../app/trace/types";

const LINE_IDS = new Set(autokeyLines().map((line) => line.id));

function tape(step: Step, id: string): TapePane {
  const pane = step.panes.find((candidate: Pane) => candidate.id === id);
  if (pane === undefined || pane.kind !== "tape") {
    throw new Error(`no tape ${id} in ${step.id}`);
  }
  return pane;
}

// The cells of a tape that have a value at this step.
function shown(step: Step, id: string): string {
  const pane = tape(step, id);
  return pane.cells.slice(0, pane.filled ?? pane.cells.length).join("");
}

function linksTo(trace: Trace, paneId: string): number {
  let total = 0;
  for (let index = 0; index < trace.length; index++) {
    total += trace
      .at(index)
      .links.filter((link) => link.to.pane === paneId).length;
  }
  return total;
}

describe("autokey encrypt trace", () => {
  it("passes traceViolations for the ATTACKATDAWN vector", () => {
    const trace = buildAutokeyTrace({
      text: "ATTACKATDAWN",
      primer: "QUEENLY",
    });
    expect(traceViolations(trace, LINE_IDS)).toEqual([]);
  });

  it("names the listing and uses only listing ids the checker knows", () => {
    const trace = buildAutokeyTrace({
      text: "ATTACKATDAWN",
      primer: "QUEENLY",
    });
    for (let index = 0; index < trace.length; index++) {
      const step = trace.at(index);
      expect(step.line.listing).toBe(AUTOKEY_LISTING_ID);
      for (const id of step.ran) {
        expect(LINE_IDS.has(id)).toBe(true);
      }
    }
  });

  it("ends with the full ciphertext QNXEPVYTWTWP and no key letter past the key stream", () => {
    const trace = buildAutokeyTrace({
      text: "ATTACKATDAWN",
      primer: "QUEENLY",
    });
    const last = trace.at(trace.length - 1);
    expect(shown(last, "out")).toBe("QNXEPVYTWTWP");
    expect(shown(last, "key")).toBe("QUEENLYATTAC");
  });

  it("has exactly one link per key-stream letter after the primer", () => {
    // The text has 12 letters and the primer 7, so 5 key letters come from the plaintext.
    const trace = buildAutokeyTrace({
      text: "ATTACKATDAWN",
      primer: "QUEENLY",
    });
    expect(linksTo(trace, "key")).toBe(12 - 7);
  });

  it("links each derived key letter to the plaintext letter that produced it", () => {
    const trace = buildAutokeyTrace({
      text: "ATTACKATDAWN",
      primer: "QUEENLY",
    });
    for (let index = 1; index < trace.length; index++) {
      const step = trace.at(index);
      for (const link of step.links) {
        if (link.to.pane !== "key") continue;
        const cell = link.to.cell;
        expect(cell).toBeGreaterThanOrEqual(7);
        expect(link.from).toEqual([{ pane: "in", cell: cell - 7 }]);
      }
    }
  });

  it("shows the primer letters from the start, and never links them", () => {
    const trace = buildAutokeyTrace({
      text: "ATTACKATDAWN",
      primer: "QUEENLY",
    });
    expect(shown(trace.at(0), "key")).toBe("QUEENLY");
    for (let index = 0; index < trace.length; index++) {
      for (const link of trace.at(index).links) {
        if (link.to.pane === "key") {
          expect(link.to.cell).toBeGreaterThanOrEqual(7);
        }
      }
    }
  });

  it("passes the checker for an empty text, with one start step", () => {
    const trace = buildAutokeyTrace({ text: "", primer: "QUEENLY" });
    expect(trace.length).toBe(1);
    expect(traceViolations(trace, LINE_IDS)).toEqual([]);
  });

  it("passes the checker for a text shorter than the primer", () => {
    const trace = buildAutokeyTrace({ text: "HI", primer: "QUEENLY" });
    expect(traceViolations(trace, LINE_IDS)).toEqual([]);
    expect(shown(trace.at(trace.length - 1), "out")).toBe("XC");
    expect(linksTo(trace, "key")).toBe(0);
  });

  it("refuses a primer outside 1 to 12 letters and builds no trace", () => {
    expect(() => buildAutokeyTrace({ text: "ATTACK", primer: "" })).toThrow(
      AutokeyPrimerError,
    );
    expect(() =>
      buildAutokeyTrace({ text: "ATTACK", primer: "ABCDEFGHIJKLM" }),
    ).toThrow(AutokeyPrimerError);
  });

  it("caps the trace at the player character limit", () => {
    const long = "A".repeat(PLAYER_CHAR_LIMIT + 50);
    const trace = buildAutokeyTrace({ text: long, primer: "QUEENLY" });
    expect(trace.length).toBe(PLAYER_CHAR_LIMIT + 1);
    expect(traceViolations(trace, LINE_IDS)).toEqual([]);
  });
});
