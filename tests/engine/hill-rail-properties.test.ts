// Phase 4 audit gaps for TRAN-02 and TRAN-03: a hand-worked Hill 2 by 2 vector, Hill and rail fence
// round trips and letter counts on random inputs. Written by the Nyquist audit; it must fail if the
// block arithmetic, the padding or the rail zigzag breaks.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  hillDecryptBlocks,
  hillEncryptBlocks,
  hillDeterminant,
} from "../../app/engine/hill";
import {
  RAIL_MAX,
  RAIL_MIN,
  railDecrypt,
  railEncrypt,
} from "../../app/engine/railfence";

function counts(text: string): string {
  return Array.from(text).sort().join("");
}

describe("Hill 2 by 2 hand vector", () => {
  it("encrypts HI with [[3,3],[2,5]] to TC, worked as 3*7+3*8=45=19 (T) and 2*7+5*8=54=2 (C)", () => {
    expect(
      hillEncryptBlocks("HI", [
        [3, 3],
        [2, 5],
      ]),
    ).toBe("TC");
    expect(
      hillDecryptBlocks("TC", [
        [3, 3],
        [2, 5],
      ]),
    ).toBe("HI");
  });

  it("decrypts to the padded plaintext for random invertible 2 by 2 keys and random text", () => {
    const letters = fc.stringMatching(/^[A-Z]{1,30}$/);
    const key = fc
      .tuple(
        fc.integer({ min: 0, max: 25 }),
        fc.integer({ min: 0, max: 25 }),
        fc.integer({ min: 0, max: 25 }),
        fc.integer({ min: 0, max: 25 }),
      )
      .filter(([a, b, c, d]) => {
        const det = hillDeterminant([
          [a, b],
          [c, d],
        ]);
        return [1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25].includes(
          ((det % 26) + 26) % 26,
        );
      })
      .map(([a, b, c, d]) => [
        [a, b],
        [c, d],
      ]);
    fc.assert(
      fc.property(letters, key, (text, k) => {
        const padded = text.length % 2 === 1 ? `${text}X` : text;
        const cipher = hillEncryptBlocks(text, k);
        expect(cipher).toHaveLength(padded.length);
        expect(hillDecryptBlocks(cipher, k)).toBe(padded);
      }),
      { numRuns: 300 },
    );
  });
});

describe("rail fence properties", () => {
  it("round-trips random text for every rail count from 2 to 10, and keeps the letter counts", () => {
    const letters = fc.stringMatching(/^[A-Z]{0,60}$/);
    fc.assert(
      fc.property(
        letters,
        fc.integer({ min: RAIL_MIN, max: RAIL_MAX }),
        (text, rails) => {
          const cipher = railEncrypt(text, rails);
          expect(counts(cipher)).toBe(counts(text));
          expect(railDecrypt(cipher, rails)).toBe(text);
        },
      ),
      { numRuns: 500 },
    );
  });
});
