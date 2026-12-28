import { describe, expect, it } from "vitest";
import { columnarReliabilityCopy } from "../../app/algorithms/columnar-transposition/reliability";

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
