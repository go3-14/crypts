import { describe, expect, it } from "vitest";
import reliability from "../../app/algorithms/enigma/attacks/reliability.json";
import facts from "../../app/algorithms/enigma/facts.json";
import {
  ENIGMA_FACTS,
  reliabilityFor,
} from "../../app/algorithms/enigma/reliability";

type Row = (typeof reliability.rows)[number];

function rowOf(group: string, pairs: number, letters: number): Row | undefined {
  return reliability.rows.find(
    (row) =>
      row.group === group && row.pairs === pairs && row.letters === letters,
  );
}

describe("Enigma staged search measurement (plan 04-20)", () => {
  it("the committed file holds the eleven cells of the plan", () => {
    expect(reliability.rows).toHaveLength(11);
  });

  it("every rate equals its successes over its texts, to three decimals", () => {
    for (const row of reliability.rows) {
      expect(row.rate).toBe(
        Math.round((row.successes / row.texts) * 1000) / 1000,
      );
      expect(row.successes).toBeLessThanOrEqual(row.texts);
    }
  });

  it("the four-pairs rows exist at 100, 200, 300 and 500 letters with 20 texts each", () => {
    for (const letters of [100, 200, 300, 500]) {
      const row = rowOf("four-pairs", 4, letters);
      expect(row, `four-pairs at ${letters}`).toBeDefined();
      expect(row?.texts).toBe(20);
    }
  });

  it("the more-pairs rows exist for 6, 8 and 10 pairs at 300 and 500 letters, so the page can state the limit", () => {
    for (const pairs of [6, 8, 10]) {
      for (const letters of [300, 500]) {
        const row = rowOf("more-pairs", pairs, letters);
        expect(row, `${pairs} pairs at ${letters}`).toBeDefined();
        expect(row?.texts).toBe(20);
      }
    }
  });

  it("the random-rings row exists at 4 pairs and 300 letters with 30 texts", () => {
    const row = rowOf("random-rings", 4, 300);
    expect(row).toBeDefined();
    expect(row?.texts).toBe(30);
  });

  it("the facts file holds a self-map count of 0 and the press sequence BDZGO from the engine", () => {
    expect(facts.selfMapCount).toBe(0);
    expect(facts.pressFiveA).toBe("BDZGO");
    expect(ENIGMA_FACTS.selfMapCount).toBe(0);
  });

  it("the facts file gives the repeat of A within the first 26 presses", () => {
    expect(facts.repeatOfA.first).toBeLessThan(facts.repeatOfA.second);
    expect(facts.repeatOfA.second).toBeLessThanOrEqual(26);
  });

  it("reliabilityFor returns a band and rate for a measured row", () => {
    const result = reliabilityFor("four-pairs", 4, 300);
    expect(result.status).toBe("measured");
    if (result.status !== "measured") return;
    expect(result.rate).toBe(rowOf("four-pairs", 4, 300)?.rate);
    expect(["usually-works", "marginal", "often-fails"]).toContain(result.band);
  });

  it("reliabilityFor returns not-measured for 7 pairs, with the note and no rate", () => {
    const result = reliabilityFor("four-pairs", 7, 300);
    expect(result).toEqual({
      status: "not-measured",
      band: "not-measured",
      note: "Not measured for 7 pairs at 300 letters.",
    });
  });
});
