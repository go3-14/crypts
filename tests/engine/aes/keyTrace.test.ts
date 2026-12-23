import { describe, expect, it } from "vitest";
import {
  AES_KEY_LISTING,
  assertRconPart,
  buildAesKeyTrace,
  rconWordOf,
  subWord,
} from "../../../app/algorithms/aes/keyTrace";
import {
  keyRowSentence,
  keyScheduleExplainFor,
  keyTempFormula,
  roundKeySentence,
} from "../../../app/algorithms/aes/copy";
import { segmentAt, segmentStartFor } from "../../../app/trace/segments";
import { traceViolations } from "../../../app/trace/index";
import type { Pane, Step, Trace, WordsPane } from "../../../app/trace/types";

// FIPS 197 Appendix A.1 and B: the key 2b7e1516 28aed2a6 abf71588 09cf4f3c.
const APPENDIX_B_KEY = "2b7e151628aed2a6abf7158809cf4f3c";

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

function keyOf(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => i);
}

const LINE_IDS = new Set(AES_KEY_LISTING.map((line) => line.id));

function paneOf(step: Step, id: string): Pane | undefined {
  return step.panes.find((pane) => pane.id === id);
}

// The value of the one cell of a one-word arithmetic pane, as a hex word.
function wordOf(step: Step, id: string): string | null {
  const pane = paneOf(step, id);
  if (pane === undefined || pane.kind !== "words") {
    return null;
  }
  const value = pane.cells[0];
  return value === null || value === undefined
    ? null
    : value.toString(16).padStart(8, "0");
}

function wordsOf(trace: Trace, index: number): readonly (number | null)[] {
  const pane = paneOf(trace.at(index), "words") as WordsPane;
  return pane.cells;
}

const SIZES = [16, 24, 32] as const;

describe("key schedule trace shape", () => {
  it.each([
    [16, 41, 40],
    [24, 47, 46],
    [32, 53, 52],
  ])(
    "AES key of %i bytes has %i steps, last index %i",
    (keyLength, length, last) => {
      const trace = buildAesKeyTrace(keyOf(keyLength));
      expect(trace.length).toBe(length);
      expect(trace.length - 1).toBe(last);
    },
  );

  for (const keyLength of SIZES) {
    it(`has no well-formedness violation for AES-${keyLength * 8}`, () => {
      const trace = buildAesKeyTrace(keyOf(keyLength));
      expect(traceViolations(trace, LINE_IDS)).toEqual([]);
    });

    it(`uses only words panes for AES-${keyLength * 8}`, () => {
      const trace = buildAesKeyTrace(keyOf(keyLength));
      for (let index = 0; index < trace.length; index++) {
        for (const pane of trace.at(index).panes) {
          expect(pane.kind).toBe("words");
        }
      }
    });

    it(`keeps the step ids key/start and key/w{i} for AES-${keyLength * 8}`, () => {
      const trace = buildAesKeyTrace(keyOf(keyLength));
      expect(trace.find("key/start")).toBe(0);
      expect(trace.find(`key/w${trace.length + keyLength / 4 - 2}`)).toBe(
        trace.length - 1,
      );
    });
  }
});

describe("key schedule arithmetic panes", () => {
  const trace = buildAesKeyTrace(fromHex(APPENDIX_B_KEY));

  it("gives step 1 the RotWord, SubWord, Rcon and new word values of FIPS 197", () => {
    const step = trace.at(1);
    expect(step.id).toBe("key/w4");
    expect(wordOf(step, "prev")).toBe("09cf4f3c");
    expect(wordOf(step, "rot")).toBe("cf4f3c09");
    expect(wordOf(step, "sub")).toBe("8a84eb01");
    expect(wordOf(step, "rcon")).toBe("8b84eb01");
    expect(wordOf(step, "back")).toBe("2b7e1516");
    expect(wordOf(step, "new")).toBe("a0fafe17");
  });

  it("holds the Rcon value 01 as the difference between the SubWord and the rcon pane", () => {
    const step = trace.at(1);
    const sub = Number.parseInt(wordOf(step, "sub") ?? "0", 16);
    const rcon = Number.parseInt(wordOf(step, "rcon") ?? "0", 16);
    expect((sub ^ rcon) >>> 0).toBe(0x01000000);
  });

  it("gives the FIPS 197 words for round key 1", () => {
    const expected = ["a0fafe17", "88542cb1", "23a33939", "2a6c7605"];
    expected.forEach((value, offset) => {
      const cells = wordsOf(trace, 1 + offset);
      expect(cells[4 + offset]?.toString(16).padStart(8, "0")).toBe(value);
    });
  });

  it("has no arithmetic panes on an ordinary word, only the XOR inputs", () => {
    const step = trace.at(2);
    expect(step.id).toBe("key/w5");
    expect(paneOf(step, "rot")).toBeUndefined();
    expect(paneOf(step, "sub")).toBeUndefined();
    expect(paneOf(step, "rcon")).toBeUndefined();
    expect(wordOf(step, "prev")).toBe("a0fafe17");
    expect(wordOf(step, "new")).toBe("88542cb1");
  });

  it("gives AES-256 word 12 a SubWord with no RotWord and no Rcon", () => {
    const aes256 = buildAesKeyTrace(keyOf(32));
    const step = aes256.at(5);
    expect(step.id).toBe("key/w12");
    expect(paneOf(step, "rot")).toBeUndefined();
    expect(paneOf(step, "rcon")).toBeUndefined();
    // Word 11 is the word before word 12, and it is known at step 4.
    const prev = wordsOf(aes256, 4)[11];
    expect(prev).toBeTypeOf("number");
    expect(wordOf(step, "sub")).toBe(
      subWord(prev as number)
        .toString(16)
        .padStart(8, "0"),
    );
  });

  it("gives AES-256 word 8 the RotWord, SubWord and Rcon steps", () => {
    const aes256 = buildAesKeyTrace(keyOf(32));
    const step = aes256.at(1);
    expect(step.id).toBe("key/w8");
    expect(paneOf(step, "rot")).toBeDefined();
    expect(paneOf(step, "sub")).toBeDefined();
    expect(paneOf(step, "rcon")).toBeDefined();
  });

  it("applies RotWord at the multiples of Nk in AES-192", () => {
    const aes192 = buildAesKeyTrace(keyOf(24));
    // Word 6 is generated at step 1, and it is a multiple of Nk = 6.
    expect(paneOf(aes192.at(1), "rot")).toBeDefined();
    expect(paneOf(aes192.at(2), "rot")).toBeUndefined();
    // Word 12 is a multiple of Nk, so it has RotWord, SubWord and Rcon.
    expect(paneOf(aes192.at(7), "rot")).toBeDefined();
    expect(paneOf(aes192.at(7), "sub")).toBeDefined();
    expect(paneOf(aes192.at(7), "rcon")).toBeDefined();
  });
});

describe("round constants are compared with Rcon[i / Nk] (FIPS 197, Section 5.2)", () => {
  it("gives the constant in the top byte of each multiple of Nk, from the table", () => {
    expect(rconWordOf(4, 4)).toBe(0x01000000);
    expect(rconWordOf(8, 4)).toBe(0x02000000);
    expect(rconWordOf(12, 4)).toBe(0x04000000);
    expect(rconWordOf(32, 4)).toBe(0x80000000);
    expect(rconWordOf(36, 4)).toBe(0x1b000000);
    expect(rconWordOf(40, 4)).toBe(0x36000000);
    expect(rconWordOf(8, 8)).toBe(0x01000000);
    expect(rconWordOf(16, 8)).toBe(0x02000000);
    expect(rconWordOf(48, 6)).toBe(0x80000000);
  });

  it("throws for an index that has no round constant", () => {
    expect(() => rconWordOf(44, 4)).toThrow(RangeError);
  });

  it("accepts the right constant, and refuses a wrong top byte and a stray low bit", () => {
    expect(() => assertRconPart(4, 4, 0x01000000)).not.toThrow();
    expect(() => assertRconPart(4, 4, 0x02000000)).toThrow(/Rcon\[1\]/);
    expect(() => assertRconPart(4, 4, 0x01000001)).toThrow(/Rcon\[1\]/);
    expect(() => assertRconPart(4, 4, 0)).toThrow(/Rcon\[1\]/);
  });

  it("finds the same constant in each real trace: the rcon pane and SubWord differ by Rcon[i / Nk]", () => {
    for (const key of [keyOf(16), keyOf(24), keyOf(32)]) {
      const trace = buildAesKeyTrace(key);
      const nk = key.length / 4;
      for (let index = 0; index < trace.length; index++) {
        const step = trace.at(index);
        const match = /^key\/w(\d+)$/.exec(step.id);
        if (match === null || match[1] === undefined) continue;
        const word = Number(match[1]);
        if (word % nk !== 0) continue;
        const sub = Number.parseInt(wordOf(step, "sub") ?? "", 16);
        const rcon = Number.parseInt(wordOf(step, "rcon") ?? "", 16);
        expect((sub ^ rcon) >>> 0, `word ${word} for ${key.length} bytes`).toBe(
          rconWordOf(word, nk),
        );
      }
    }
  });
});

describe("round key segments", () => {
  const trace = buildAesKeyTrace(fromHex(APPENDIX_B_KEY));

  it("starts rk0 at the start step with length 1", () => {
    expect(segmentStartFor(trace.segments, "rk0")).toBe(0);
    expect(trace.segments.find((segment) => segment.id === "rk0")?.length).toBe(
      1,
    );
  });

  it("starts rk2 of AES-128 at step 5, the step of word 8", () => {
    expect(segmentStartFor(trace.segments, "rk2")).toBe(5);
    expect(trace.at(5).id).toBe("key/w8");
  });

  it("gives AES-128 round key 10 steps 37 to 40", () => {
    expect(segmentStartFor(trace.segments, "rk10")).toBe(37);
    expect(segmentAt(trace.segments, 40)?.id).toBe("rk10");
  });

  for (const keyLength of SIZES) {
    it(`partitions the AES-${keyLength * 8} steps exactly once`, () => {
      const built = buildAesKeyTrace(keyOf(keyLength));
      const total = built.segments.reduce(
        (sum, segment) => sum + segment.length,
        0,
      );
      expect(total).toBe(built.length);
      for (let index = 0; index < built.length; index++) {
        const holders = built.segments.filter(
          (segment) =>
            segment.start <= index && index < segment.start + segment.length,
        );
        expect(holders).toHaveLength(1);
      }
    });
  }

  it("gives AES-256 round key 1 length 0 at step 0", () => {
    const aes256 = buildAesKeyTrace(keyOf(32));
    const rk1 = aes256.segments.find((segment) => segment.id === "rk1");
    expect(rk1).toEqual({
      id: "rk1",
      title: "Round key 1",
      start: 0,
      length: 0,
    });
    expect(segmentAt(aes256.segments, 0)?.id).toBe("rk0");
  });

  it("starts AES-192 round key 1 at step 1, where word 6 is generated", () => {
    const aes192 = buildAesKeyTrace(keyOf(24));
    expect(segmentStartFor(aes192.segments, "rk1")).toBe(1);
    expect(
      aes192.segments.find((segment) => segment.id === "rk1")?.length,
    ).toBe(2);
  });
});

describe("key schedule copy", () => {
  it("names the start step with Nk and Nr filled in", () => {
    const start = keyScheduleExplainFor(null, 4, 10);
    expect(start.happens).toBe(
      "Your cipher key is the first 4 words, w0 to w3. It is copied without change.",
    );
    expect(start.purpose).toBe(
      "AES needs a separate 16-byte key for the start and for every round. The key schedule stretches your 16-byte key into 11 round keys.",
    );
    expect(keyScheduleExplainFor(null, 8, 14).purpose).toContain(
      "32-byte key into 15 round keys",
    );
  });

  it("gives the reason for each kind of word, computed from the kind", () => {
    expect(keyScheduleExplainFor(4, 4, 10, "rotate").purpose).toBe(
      "RotWord, SubWord and Rcon make this word hard to predict from a simple pattern. Without them, every round key would be a plain XOR mix of the cipher key.",
    );
    expect(keyScheduleExplainFor(12, 8, 14, "sbox").purpose).toBe(
      "AES-256 has a longer key, so it adds one more S-box pass halfway through each group of 8 words.",
    );
    expect(keyScheduleExplainFor(5, 4, 10, "plain").purpose).toBe(
      "The XOR passes the change on, so one changed word affects the words after it.",
    );
  });

  it("gives the temp formula for each kind of word", () => {
    expect(keyTempFormula(4, 4, "rotate")).toBe(
      "temp = SubWord(RotWord(w3)) XOR Rcon[1]",
    );
    expect(keyTempFormula(12, 8, "sbox")).toBe("temp = SubWord(w11)");
    expect(keyTempFormula(5, 4, "plain")).toBe("temp = w4");
  });

  it("gives the round key sentences, with D-34 for round 0", () => {
    expect(roundKeySentence(0)).toBe(
      "Round key 0 is the first four words of the cipher key, copied without change.",
    );
    expect(roundKeySentence(1)).toBe(
      "Round key 1 is used by AddRoundKey in round 1.",
    );
  });

  it("writes no em dash and no en dash in the row sentences", () => {
    const rows = [
      "cipher",
      "temp",
      "input",
      "rot",
      "sub",
      "sub-only",
      "rcon",
      "back",
      "new",
    ] as const;
    for (const row of rows) {
      expect(keyRowSentence(row, 4, 4)).not.toMatch(/[\u2013\u2014]/);
    }
  });
});
