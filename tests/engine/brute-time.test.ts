import { describe, expect, it } from "vitest";
import { formatKeyCount } from "../../app/algorithms/vigenere/bruteTime";

// The key counts for lengths the page offers. 26 to the power of 12 is above 2^53, so the count
// must be a BigInt to keep every digit.
describe("formatKeyCount for 26 to the power of m", () => {
  it("writes 26 to the power of 1 exactly", () => {
    expect(formatKeyCount(BigInt(26) ** BigInt(1))).toBe("26");
  });

  it("writes 26 to the power of 5 exactly", () => {
    expect(formatKeyCount(BigInt(26) ** BigInt(5))).toBe("11,881,376");
  });

  it("writes 26 to the power of 11 exactly", () => {
    expect(formatKeyCount(BigInt(26) ** BigInt(11))).toBe(
      "3,670,344,486,987,776",
    );
  });

  it("writes 26 to the power of 12 exactly", () => {
    expect(formatKeyCount(BigInt(26) ** BigInt(12))).toBe(
      "95,428,956,661,682,176",
    );
  });

  it("keeps the number form for counts that are safe integers", () => {
    expect(formatKeyCount(456976)).toBe("456,976");
    expect(formatKeyCount(999)).toBe("999");
  });
});
