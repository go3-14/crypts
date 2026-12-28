// Plan 04-42 review fixes: the staged search's progress count, its replay copy and the limit sentences. Pure
// functions over the reliability file and the job snapshot, so they run here in the browser project with no DOM.
import { describe, expect, test } from "vitest";
import type { EnigmaReliabilityRow } from "../../app/algorithms/enigma/reliability";
import {
  highPairSentences,
  replayBoardText,
  stageBarOf,
  stageOneProgress,
  stageTwoTried,
  STAGE_ONE_ORDERS,
  STAGE_TWO_CANDIDATES,
} from "../../app/algorithms/enigma/ui/breaks/stagedView";
import { ENIGMA_RESTARTS, ORDERS } from "../../app/engine/enigma-search";

describe("the staged search copy and bar read the same count", () => {
  test("stage 1 counts the rotor orders, and the bar uses the same count", () => {
    expect(STAGE_ONE_ORDERS).toBe(ORDERS.length);
    expect(stageOneProgress(12)).toBe("Stage 1: 12 of 60 rotor orders tried.");
    expect(stageBarOf({ stage: 1, orderIndex: 12 })).toEqual({
      done: 12,
      total: 60,
    });
  });

  test("stage 2 counts candidates: a candidate counts once its last restart reports", () => {
    // Candidate 1 is still on restart 19: none tried yet.
    expect(
      stageTwoTried({ stage: 2, candidate: 1, restart: 19, bestScore: 0 }),
    ).toBe(0);
    // Its last restart reports: one candidate tried.
    expect(
      stageTwoTried({ stage: 2, candidate: 1, restart: ENIGMA_RESTARTS }),
    ).toBe(1);
    // The job's own count after candidate 3 wins over the restart reading.
    expect(stageTwoTried({ stage: 2, candidate: 3, candidatesTried: 3 })).toBe(
      3,
    );
    expect(stageTwoTried(null)).toBe(0);
    expect(stageTwoTried({ stage: 1, orderIndex: 4 })).toBe(0);
  });

  test("the stage 2 bar is candidates out of 20, and matches its text", () => {
    expect(stageBarOf({ stage: 2, candidate: 1, restart: 5 })).toEqual({
      done: 0,
      total: STAGE_TWO_CANDIDATES,
    });
    expect(stageBarOf({ stage: 2, candidate: 6, candidatesTried: 5 })).toEqual({
      done: 5,
      total: 20,
    });
    expect(stageBarOf(null)).toBeNull();
  });

  test("the start of a restart with no pairs says so; a later board names its pairs", () => {
    expect(replayBoardText(0, { pairs: "", score: -3618.4321 })).toBe(
      "Start of this restart: no pairs yet. Score -3618.432.",
    );
    expect(replayBoardText(0, { pairs: "BD EZ", score: -3000 })).toBe(
      "Start of this restart: pairs BD EZ. Score -3000.000.",
    );
    expect(replayBoardText(2, { pairs: "", score: -10 })).toBe(
      "Pairs: none. Score -10.000.",
    );
    expect(replayBoardText(2, { pairs: "AB CD", score: 1 })).toBe(
      "Pairs: AB CD. Score 1.000.",
    );
  });
});

describe("the limit sentences for 6, 8 and 10 pairs", () => {
  const row = (
    pairs: number,
    letters: number,
    successes: number,
  ): { pairs: number; row: EnigmaReliabilityRow | null } => ({
    pairs,
    row: {
      id: `more-pairs-p${pairs}-l${letters}`,
      group: "more-pairs",
      pairs,
      letters,
      rings: "AAA",
      texts: 20,
      successes,
      rate: successes / 20,
      medianMs: 0,
    },
  });

  test("one sentence when the three longest rows agree", () => {
    expect(
      highPairSentences([row(6, 500, 0), row(8, 500, 0), row(10, 500, 0)]),
    ).toEqual([
      "The search tries at most 4 pairs. With 6, 8 or 10 pairs it recovered 0 of 20 messages each at 500 letters.",
    ]);
  });

  test("each count gets its own sentence when the rows differ", () => {
    const sentences = highPairSentences([
      row(6, 500, 4),
      row(8, 500, 0),
      row(10, 500, 0),
    ]);
    expect(sentences).toHaveLength(3);
    expect(sentences[0]).toContain("6 pairs");
    expect(sentences[1]).toContain("8 pairs");
    expect(sentences[2]).toContain("At 10 plugboard pairs");
  });

  test("a missing row is not measured, and the others still read", () => {
    const sentences = highPairSentences([
      row(6, 500, 0),
      { pairs: 8, row: null },
      row(10, 500, 0),
    ]);
    expect(sentences).toHaveLength(3);
    expect(sentences[1]).toBe("Not measured at 8 pairs.");
  });
});
