// The logic behind the reused-pad tool. The functions see two ciphertexts and what the learner typed, never
// a pad or a hidden message. The tests hold the messages and the pad, and check what the functions reveal.
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import {
  flipBit,
  placeCrib,
  rankPositions,
  xorOverlap,
} from "../../app/attacks/reusedPad";
import { PAD_BYTE_LIMIT } from "../../app/engine/limits";

const bytes = (text: string) => new TextEncoder().encode(text);
const text = (data: Uint8Array) => new TextDecoder().decode(data);

// The test's own encryption, written apart from the code under test.
const encrypt = (message: Uint8Array, pad: Uint8Array) =>
  message.map((byte, i) => byte ^ (pad[i] ?? 0));

const byteArray = (min: number, max: number) =>
  fc.uint8Array({ minLength: min, maxLength: max });

// Two messages of one length, and one pad for both.
const reusedPad = fc
  .integer({ min: 1, max: 64 })
  .chain((n) => fc.tuple(byteArray(n, n), byteArray(n, n), byteArray(n, n)));

describe("limits", () => {
  it("allows messages of up to 256 bytes", () => {
    expect(PAD_BYTE_LIMIT).toBe(256);
  });
});

describe("xorOverlap", () => {
  it("cancels the pad, so the result is the XOR of the two messages", () => {
    fc.assert(
      fc.property(reusedPad, ([a, b, pad]) => {
        expect(xorOverlap(encrypt(a, pad), encrypt(b, pad))).toEqual(
          a.map((byte, i) => byte ^ (b[i] ?? 0)),
        );
      }),
    );
  });

  it("covers only the shorter ciphertext, whichever side it is on", () => {
    const long = Uint8Array.of(1, 2, 3, 4);
    const short = Uint8Array.of(1, 1);
    expect(xorOverlap(long, short)).toEqual(Uint8Array.of(0, 3));
    expect(xorOverlap(short, long)).toEqual(Uint8Array.of(0, 3));
    expect(xorOverlap(long, new Uint8Array())).toEqual(new Uint8Array());
  });
});

describe("placeCrib", () => {
  it("reveals the other message when the crib is at its true position", () => {
    fc.assert(
      fc.property(reusedPad, fc.nat(), fc.nat(), ([a, b, pad], from, size) => {
        const position = from % a.length;
        const end = position + 1 + (size % (a.length - position));
        const xor = xorOverlap(encrypt(a, pad), encrypt(b, pad));
        expect(placeCrib(xor, a.slice(position, end), position)).toEqual({
          status: "ok",
          revealed: b.slice(position, end),
        });
        expect(placeCrib(xor, b.slice(position, end), position)).toEqual({
          status: "ok",
          revealed: a.slice(position, end),
        });
      }),
    );
  });

  it("accepts the last position that fits and refuses the next one", () => {
    const xor = new Uint8Array(5);
    expect(placeCrib(xor, bytes("abc"), 2).status).toBe("ok");
    expect(placeCrib(xor, bytes("abc"), 3)).toEqual({
      status: "refused",
      reason: "out-of-range",
    });
  });

  it.each([-1, 0.5, Number.NaN])("refuses position %s", (position) => {
    expect(placeCrib(new Uint8Array(5), bytes("abc"), position)).toEqual({
      status: "refused",
      reason: "out-of-range",
    });
  });

  it("refuses an empty crib", () => {
    expect(placeCrib(new Uint8Array(5), new Uint8Array(), 0)).toEqual({
      status: "refused",
      reason: "empty-crib",
    });
  });

  it("refuses a crib longer than the overlap", () => {
    expect(placeCrib(new Uint8Array(2), bytes("abc"), 0)).toEqual({
      status: "refused",
      reason: "too-long",
    });
  });
});

describe("flipBit", () => {
  const pad = Uint8Array.of(0x9c, 0x03, 0xff, 0x51, 0x2a, 0x00, 0xe7);
  const ciphertext = encrypt(bytes("PAY 100"), pad);

  it("turns PAY 100 into PAY 900 with one flipped ciphertext bit", () => {
    expect(text(encrypt(flipBit(ciphertext, 4, 3), pad))).toBe("PAY 900");
  });

  it("does not change its input", () => {
    const before = ciphertext.slice();
    flipBit(ciphertext, 4, 3);
    expect(ciphertext).toEqual(before);
  });

  it("returns the original bytes when the same bit is flipped twice", () => {
    fc.assert(
      fc.property(
        byteArray(1, 32),
        fc.nat(),
        fc.integer({ min: 0, max: 7 }),
        (data, at, bit) => {
          const index = at % data.length;
          const once = flipBit(data, index, bit);
          expect(once).not.toEqual(data);
          expect(flipBit(once, index, bit)).toEqual(data);
        },
      ),
    );
  });

  it.each([
    [-1, 0],
    [7, 0],
    [0.5, 0],
    [0, -1],
    [0, 8],
    [0, 1.5],
  ])("throws for byte %s, bit %s", (byteIndex, bitIndex) => {
    expect(() => flipBit(ciphertext, byteIndex, bitIndex)).toThrow(RangeError);
  });
});

describe("rankPositions", () => {
  const a = bytes("Meet me at the station at ten, and bring the map.");
  const b = bytes("The train is late, so wait near the ticket office");
  const pad = Uint8Array.from(a, (_, i) => (i * 73 + 41) % 256);
  const xor = xorOverlap(encrypt(a, pad), encrypt(b, pad));

  it("puts the true position of a 10-letter crib first", () => {
    const { ranked } = rankPositions(xor, bytes("he station"));
    expect(ranked[0]?.position).toBe(12);
    expect(text(ranked[0]?.revealed ?? new Uint8Array())).toBe(" late, so ");
  });

  it("accounts for every position, as ranked or ruled out", () => {
    const { ranked, ruledOut } = rankPositions(xor, bytes("station"));
    expect(ranked.length + ruledOut).toBe(xor.length - "station".length + 1);
    expect(ruledOut).toBeGreaterThan(0);
    const positions = new Set(ranked.map((entry) => entry.position));
    expect(positions.size).toBe(ranked.length);
  });

  it("lists the best score first", () => {
    const scores = rankPositions(xor, bytes("the")).ranked.map((e) => e.score);
    expect(scores).toEqual([...scores].sort((x, y) => y - x));
  });

  it("rules out a position that reveals a byte outside printable ASCII", () => {
    // Position 0 reveals "e", and position 1 reveals 0x80 xor 0x65.
    const { ranked, ruledOut } = rankPositions(
      Uint8Array.of(0, 0x80),
      bytes("e"),
    );
    expect(ranked.map((entry) => entry.position)).toEqual([0]);
    expect(ruledOut).toBe(1);
  });

  it("keeps position order when scores are equal", () => {
    const { ranked } = rankPositions(new Uint8Array(6), bytes("at"));
    expect(ranked.map((entry) => entry.position)).toEqual([0, 1, 2, 3, 4]);
  });

  it("gives the same list on every run", () => {
    expect(rankPositions(xor, bytes("the"))).toEqual(
      rankPositions(xor, bytes("the")),
    );
  });

  it("has no positions for an empty crib or one that does not fit", () => {
    const none = { ranked: [], ruledOut: 0 };
    expect(rankPositions(xor, new Uint8Array())).toEqual(none);
    expect(rankPositions(new Uint8Array(2), bytes("the"))).toEqual(none);
  });
});
