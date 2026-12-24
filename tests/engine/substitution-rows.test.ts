// The simple substitution attack map rows (plan 03-25, UI-SPEC "Attack map rows for substitution", Choice C54).
import { describe, expect, test } from "vitest";
import { SUBSTITUTION_ATTACK_MAP } from "../../app/algorithms/substitution/attack-map";

describe("the substitution attack map", () => {
  test("has exactly three rows with the ids frequency, language-score-search and known-plaintext", () => {
    expect(SUBSTITUTION_ATTACK_MAP.map((row) => row.id)).toEqual([
      "frequency",
      "language-score-search",
      "known-plaintext",
    ]);
  });

  test("has no brute-force row, as Choice C54 requires", () => {
    for (const row of SUBSTITUTION_ATTACK_MAP) {
      expect(row.id).not.toMatch(/brute/);
      expect(row.technique.id).not.toMatch(/brute/);
      expect(row.name).not.toMatch(/brute/i);
    }
  });

  test("each row carries its technique id and the name used on the other pages", () => {
    const techniques = SUBSTITUTION_ATTACK_MAP.map((row) => [
      row.technique.id,
      row.technique.name,
    ]);
    expect(techniques).toEqual([
      ["frequency-analysis", "Letter frequency analysis"],
      ["language-score-search", "Language score search"],
      ["known-plaintext", "Known plaintext"],
    ]);
  });

  test("the language-score-search row has the UI-SPEC cause and feasibility, and no typed reliability number", () => {
    const row = SUBSTITUTION_ATTACK_MAP.find(
      (item) => item.id === "language-score-search",
    );
    expect(row).toBeDefined();
    expect(row?.cause).toBe("algorithm");
    expect(row?.causeNote).toBe("fixed substitution");
    expect(row?.feasibility).toBe("practical");
    expect(row?.feasibilityNote).toBe(
      "Practical for texts long enough, see the reliability note",
    );
    // Rates come from the stored measurement on the page, never from the rows.
    expect(JSON.stringify(SUBSTITUTION_ATTACK_MAP)).not.toMatch(
      /[0-9]+\.[0-9]+ ?%|[0-9]+ percent/,
    );
  });

  test("the frequency row is live below and the known-plaintext row is text only", () => {
    const frequency = SUBSTITUTION_ATTACK_MAP.find(
      (item) => item.id === "frequency",
    );
    const known = SUBSTITUTION_ATTACK_MAP.find(
      (item) => item.id === "known-plaintext",
    );
    expect(frequency?.demo).toBe("live-below");
    expect(known?.demo).toBe("text-only");
  });
});
