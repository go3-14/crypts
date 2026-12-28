import { describe, expect, it } from "vitest";
import {
  columnarReliabilityAt,
  columnarReliabilityCopy,
  columnarScorerComparison,
} from "../../app/algorithms/columnar-transposition/reliability";

// B-19: a text longer than the longest measured length is read against that longest length. The copy must not call
// it the next shorter length, because no longer measured length exists to be shorter than.
describe("columnar reliability copy above the measured lengths (B-19)", () => {
  it("says the longest measured length for a text over it", () => {
    const copy = columnarReliabilityCopy(5000);
    expect(copy.body).toContain(
      "the longest measured length, because this text has 5000 letters",
    );
    expect(copy.body).not.toContain("next shorter measured length");
  });

  it("keeps the next-shorter wording for a text between two measured lengths", () => {
    const copy = columnarReliabilityCopy(230);
    expect(copy.body).toContain(
      "the next shorter measured length, because this text has 230 letters",
    );
  });
});

// The letter pair figures come from their own committed file. The copy names the scorer, and the comparison is read
// from the two files, so it can only name the scorer with more runs.
describe("columnar reliability copy for letter pairs", () => {
  it("names letter pair scoring in the note and keeps the quadgram wording", () => {
    expect(columnarReliabilityCopy(200, "digram").body).toContain(
      "At 200 letters, with letter-pair scoring, the width was exact in ",
    );
    expect(columnarReliabilityCopy(200).body).toContain(
      "At 200 letters, the width was exact in ",
    );
    expect(columnarReliabilityCopy(200).body).not.toContain("letter-pair");
  });

  it("gives the counts of the letter pair file for the length", () => {
    const digram = columnarReliabilityAt(200, "digram");
    expect(digram?.texts).toBe(220);
    expect(columnarReliabilityCopy(200, "digram").body).toContain(
      `the order was exact in ${digram?.orderSuccesses} of 220 runs`,
    );
  });

  it("says which scorer found the order in more runs, from the two files", () => {
    for (const letters of [50, 100, 200, 400]) {
      const quadgram = columnarReliabilityAt(letters, "quadgram");
      const digram = columnarReliabilityAt(letters, "digram");
      const q = quadgram?.orderSuccesses ?? 0;
      const d = digram?.orderSuccesses ?? 0;
      const winner = q > d ? "Quadgrams" : "Letter pairs";
      const copy = columnarScorerComparison(letters);
      expect(copy).toBe(
        `At ${letters} letters, ${winner} found the order in more runs: ${Math.max(q, d)} of ${quadgram?.texts}, against ${Math.min(q, d)} of ${quadgram?.texts}.`,
      );
    }
  });

  it("names no width in the comparison", () => {
    expect(columnarScorerComparison(200)).not.toMatch(/width \d/);
  });

  it("gives no comparison below the shortest measured length", () => {
    expect(columnarScorerComparison(30)).toBeNull();
  });
});
