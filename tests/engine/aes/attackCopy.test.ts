import { describe, expect, it } from "vitest";
import {
  cancelledSentence,
  noKeyRecoveredSentence,
} from "../../../app/algorithms/aes/ui/attackCopy";

// W-6: the cancel sentence names the set the run was in when it stopped. At exactly 256 plaintexts set 1 is
// complete, so the run is after set 1, not during it. W-7: a run that recovered no key never says a key is shown.

describe("the cancel sentence (W-6)", () => {
  it("says before any set when no plaintext was sent or no progress came", () => {
    expect(cancelledSentence(null)).toBe(
      "Cancelled before any set finished. No key recovered yet.",
    );
    expect(cancelledSentence(0)).toBe(
      "Cancelled before any set finished. No key recovered yet.",
    );
  });

  it("says during set 1 below 256", () => {
    expect(cancelledSentence(255)).toBe(
      "Cancelled during set 1 of 2. No key recovered yet.",
    );
  });

  it("says after set 1 at exactly 256", () => {
    expect(cancelledSentence(256)).toBe(
      "Cancelled after set 1 of 2. No key recovered yet.",
    );
  });

  it("says during set 2 above 256", () => {
    expect(cancelledSentence(257)).toBe(
      "Cancelled during set 2 of 2. No key recovered yet.",
    );
  });

  it("says after set 2 at 512, when both sets are sent and the check block is not", () => {
    expect(cancelledSentence(512)).toBe(
      "Cancelled after set 2 of 2. No key recovered yet.",
    );
  });
});

describe("the no-key sentence (W-7)", () => {
  it("names the reason and says no key is shown, and never that a key is shown", () => {
    const reasons = [
      "no guess survives both sets for some byte of round key 4",
      "no candidate round key 4 reproduced the check block",
      "4096 combinations is the most the run verifies, and the sets left more",
    ];
    for (const reason of reasons) {
      const sentence = noKeyRecoveredSentence(reason);
      expect(sentence).toBe(`No key recovered: ${reason}. No key is shown.`);
      expect(sentence).not.toContain("is shown as a candidate");
    }
  });
});
