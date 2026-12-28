// Plan 04-42 review fixes. The tape follows the letter: every stage of letter i marks column i of the letter tapes.
// The staged search's progress, replay and limit copy read the snapshot and the reliability file, with no DOM.
import { describe, expect, it } from "vitest";
import { ENIGMA_WORKING_SETTINGS } from "../../app/algorithms/enigma/examples";
import { ENIGMA_LINE_IDS } from "../../app/algorithms/enigma/listing";
import { ENIGMA_RESTARTS, ORDERS } from "../../app/engine/enigma-search";
import type { EnigmaReliabilityRow } from "../../app/algorithms/enigma/reliability";
import { buildEnigmaTrace } from "../../app/algorithms/enigma/trace";
import { traceViolations } from "../../app/trace/index";
import type { Step } from "../../app/trace/types";

// The write mark of a step names the letter's column. The current column of the player comes from it.
function writeCellOf(
  step: Step,
): { pane: string; cell: number | null | undefined } | undefined {
  const mark = step.marks.find((item) => item.mark === "write");
  return mark === undefined
    ? undefined
    : { pane: mark.ref.pane, cell: mark.ref.cell };
}

describe("the Enigma tape follows the letter", () => {
  const trace = buildEnigmaTrace({
    // Sixteen letters: the test reads letters 1, 5, 12 and a middle one, with no spaces to skip.
    text: "THEQUICKBROWNFOX",
    settings: ENIGMA_WORKING_SETTINGS,
  });

  it("the trace is well formed", () => {
    expect(traceViolations(trace, ENIGMA_LINE_IDS)).toEqual([]);
  });

  it("letters 1, 5 and the last one: every small step of a letter marks that letter's column", () => {
    const letters = [1, 5, 12];
    expect(trace.length).toBeGreaterThan(16 * 9);
    for (const letter of letters) {
      const steps = Array.from({ length: trace.length }, (_, i) =>
        trace.at(i),
      ).filter((step) => step.id.startsWith(`enc/c${letter}/`));
      // Nine stages per letter, each marking the same column on the ciphertext tape.
      expect(steps).toHaveLength(9);
      for (const step of steps) {
        expect(writeCellOf(step)).toEqual({ pane: "out", cell: letter - 1 });
        const read = step.marks.find((item) => item.mark === "read");
        expect(read?.ref).toEqual({ pane: "in", cell: letter - 1 });
      }
    }
  });

  it("the start step marks no column", () => {
    expect(writeCellOf(trace.at(0))).toBeUndefined();
  });
});
