import { describe, expect, it } from "vitest";
import { byteScore } from "../../app/analysis/byteScore";
import { seededRandom } from "../../app/engine/rng";

const bytes = (text: string) => new TextEncoder().encode(text);

function score(text: string): number {
  const value = byteScore(bytes(text));
  if (value === null) throw new Error(`no score for ${text}`);
  return value;
}

describe("byteScore", () => {
  it("scores English above random printable characters of the same length", () => {
    const random = seededRandom(5);
    const english = score("Meet me at the station at ten, and bring the map.");
    for (let run = 0; run < 50; run++) {
      const noise = Uint8Array.from(
        { length: 49 },
        () => 0x20 + Math.floor(random() * 95),
      );
      expect(english).toBeGreaterThan(byteScore(noise) ?? Infinity);
    }
  });

  it("gives upper and lower case the same score", () => {
    expect(score("MEET ME AT TEN")).toBe(score("meet me at ten"));
  });

  it("is a mean, so repeating a text does not change its score", () => {
    expect(score("the map".repeat(5))).toBeCloseTo(score("the map"), 10);
  });

  it("uses rates that add up to 1 over all printable characters, with the two cases of a letter as one", () => {
    let total = 0;
    for (let byte = 0x20; byte <= 0x7e; byte++) {
      const lowerCase = byte >= 0x61 && byte <= 0x7a;
      if (!lowerCase) total += Math.exp(byteScore(Uint8Array.of(byte)) ?? NaN);
    }
    expect(total).toBeCloseTo(1, 10);
  });

  it("accepts the first and last printable ASCII bytes", () => {
    expect(byteScore(Uint8Array.of(0x20, 0x7e))).not.toBeNull();
  });

  it.each([0x00, 0x0a, 0x1f, 0x7f, 0x80, 0xff])(
    "has no score when one byte is %i",
    (byte) => {
      expect(byteScore(Uint8Array.of(0x65, byte, 0x65))).toBeNull();
    },
  );

  it("has no score for an empty input", () => {
    expect(byteScore(new Uint8Array())).toBeNull();
  });
});
