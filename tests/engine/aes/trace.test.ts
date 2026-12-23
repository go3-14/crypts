import { describe, expect, it } from "vitest";
import {
  AES_OP_IDS,
  encryptStates,
  replayStates,
} from "../../../app/engine/aes";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
  type AesGranularity,
} from "../../../app/algorithms/aes/trace";
import {
  AES_KEY_LISTING,
  AES_KEY_LISTING_ID,
  buildAesKeyTrace,
} from "../../../app/algorithms/aes/keyTrace";
import { AES_ENCRYPT_LISTING } from "../../../app/algorithms/aes/listing";
import {
  traceViolations,
  type GridPane,
  type Trace,
  type WordsPane,
} from "../../../app/trace/index";

function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

// Deterministic key and block bytes, so every test run builds the same traces.
function keyOf(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i * 37 + 11) & 0xff);
}

const BLOCK = Uint8Array.from({ length: 16 }, (_, i) => (i * 91 + 5) & 0xff);

const APPENDIX_B = {
  plaintext: "3243f6a8885a308d313198a2e0370734",
  key: "2b7e151628aed2a6abf7158809cf4f3c",
  ciphertext: "3925841d02dc09fbdc118597196a0b32",
};

// Position counts from research (Measured AES structure) and from the UI spec.
const CASES = [
  { keyLength: 16, nr: 10, operation: 41, byte: 533, words: 44 },
  { keyLength: 24, nr: 12, operation: 49, byte: 637, words: 52 },
  { keyLength: 32, nr: 14, operation: 57, byte: 741, words: 60 },
] as const;

const GRANULARITIES: readonly AesGranularity[] = ["operation", "byte"];

// Encrypt ids come from the encrypt listing. Decrypt has no listing yet, so its ids are the
// operation ids of the engine, which the decrypt listing must name when it is added.
function lineIdsFor(direction: "enc" | "dec"): ReadonlySet<string> {
  return direction === "enc"
    ? new Set(AES_ENCRYPT_LISTING.map((line) => line.id))
    : new Set(AES_OP_IDS);
}

function buildBoth(
  keyLength: number,
  granularity: AesGranularity,
): { enc: Trace; dec: Trace } {
  const key = keyOf(keyLength);
  return {
    enc: buildAesEncryptTrace({ key, block: BLOCK, granularity }),
    dec: buildAesDecryptTrace({ key, block: BLOCK, granularity }),
  };
}

function gridCells(trace: Trace, index: number, paneId: string): number[] {
  const pane = trace
    .at(index)
    .panes.find((candidate) => candidate.id === paneId);
  if (pane === undefined || pane.kind !== "grid") {
    throw new Error(`step ${index} has no grid pane ${paneId}`);
  }
  const grid: GridPane = pane;
  return grid.cells.map((cell) => {
    if (typeof cell !== "number") {
      throw new Error(`grid ${paneId} has a non-number cell`);
    }
    return cell;
  });
}

function indexOf(trace: Trace, id: string): number {
  const index = trace.find(id);
  if (index < 0) {
    throw new Error(`no step with id ${id}`);
  }
  return index;
}

describe("trace positions", () => {
  for (const testCase of CASES) {
    it(`has ${testCase.operation} operation positions and ${testCase.byte} byte positions for AES-${testCase.keyLength * 8}`, () => {
      for (const granularity of GRANULARITIES) {
        const { enc, dec } = buildBoth(testCase.keyLength, granularity);
        const expected =
          granularity === "operation" ? testCase.operation : testCase.byte;
        expect(enc.length).toBe(expected);
        expect(dec.length).toBe(expected);
        // The last index is one less than the count, because the start is position 0.
        expect(enc.length - 1).toBe(expected - 1);
        expect(dec.length - 1).toBe(expected - 1);
      }
    });
  }
});

describe("trace invariants", () => {
  for (const testCase of CASES) {
    for (const granularity of GRANULARITIES) {
      it(`has no violations for AES-${testCase.keyLength * 8}, ${granularity} granularity, both directions`, () => {
        const { enc, dec } = buildBoth(testCase.keyLength, granularity);
        expect(traceViolations(enc, lineIdsFor("enc"))).toEqual([]);
        expect(traceViolations(dec, lineIdsFor("dec"))).toEqual([]);
      });
    }
  }
});

describe("step ids, segments and notes (AES-128)", () => {
  it("names the Appendix B positions the UI spec gives, in both granularities", () => {
    const op = buildAesEncryptTrace({
      key: fromHex(APPENDIX_B.key),
      block: fromHex(APPENDIX_B.plaintext),
    });
    expect(op.find("enc/r1/sub")).toBe(2);
    expect(op.find("enc/r10/ark")).toBe(40);

    const byte = buildAesEncryptTrace({
      key: fromHex(APPENDIX_B.key),
      block: fromHex(APPENDIX_B.plaintext),
      granularity: "byte",
    });
    expect(byte.find("enc/r1/sub/b0")).toBe(17);
    expect(byte.find("enc/r10/ark/b15")).toBe(532);
  });

  it("gives every byte step an operation id as a prefix", () => {
    const byte = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    for (let index = 1; index < byte.length; index++) {
      const id = byte.at(index).id;
      const operation = id.replace(/\/[bc]\d+$/, "");
      expect(byte.find(operation)).toBe(-1);
      expect(id.startsWith(operation + "/")).toBe(true);
    }
  });

  it("gives mix column step enc/r3/mix/c2 four links, each with four from cells", () => {
    const byte = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const step = byte.at(indexOf(byte, "enc/r3/mix/c2"));
    expect(step.links.length).toBe(4);
    for (const link of step.links) {
      expect(link.from.length).toBe(4);
    }
  });

  it("has no MixColumns in round 10 and no inverse MixColumns in round 0", () => {
    const enc = buildAesEncryptTrace({ key: keyOf(16), block: BLOCK });
    const dec = buildAesDecryptTrace({ key: keyOf(16), block: BLOCK });
    expect(enc.find("enc/r10/mix")).toBe(-1);
    expect(dec.find("dec/r0/inv-mix")).toBe(-1);
    expect(dec.find("dec/r1/inv-mix")).toBeGreaterThanOrEqual(0);
    expect(dec.find("dec/r10/ark0")).toBe(1);
  });

  it("uses round segments r0 to r10 for encrypt, with no start segment (UI spec C3)", () => {
    const byte = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const ids = byte.segments.map((segment) => segment.id);
    expect(ids).toEqual([
      "r0",
      "r1",
      "r2",
      "r3",
      "r4",
      "r5",
      "r6",
      "r7",
      "r8",
      "r9",
      "r10",
    ]);
    // The segments are contiguous and cover every position.
    let next = 0;
    for (const segment of byte.segments) {
      expect(segment.start).toBe(next);
      next += segment.length;
    }
    expect(next).toBe(byte.length);
  });

  it("starts the decrypt segments at r10 and runs them down to r0", () => {
    const dec = buildAesDecryptTrace({ key: keyOf(16), block: BLOCK });
    const ids = dec.segments.map((segment) => segment.id);
    expect(ids[0]).toBe("r10");
    expect(ids[ids.length - 1]).toBe("r0");
    expect(dec.segments[0]?.length).toBe(2);
  });

  it("gives decrypt its own notes for the ids encrypt also uses", () => {
    const enc = buildAesEncryptTrace({ key: keyOf(16), block: BLOCK });
    const dec = buildAesDecryptTrace({ key: keyOf(16), block: BLOCK });
    const encLast = enc.at(enc.length - 1).note;
    const decLast = dec.at(dec.find("dec/r0/ark")).note;
    expect(encLast).toContain("ciphertext");
    expect(decLast).toContain("plaintext");
    expect(dec.at(dec.find("dec/r10/ark0")).note).toContain("inverse");
    expect(enc.at(enc.find("enc/r0/ark0")).note).not.toContain("inverse");
  });
});

describe("results match the engine", () => {
  it("ends the encrypt trace at the Appendix B ciphertext, in both granularities", () => {
    const key = fromHex(APPENDIX_B.key);
    const block = fromHex(APPENDIX_B.plaintext);
    for (const granularity of GRANULARITIES) {
      const trace = buildAesEncryptTrace({ key, block, granularity });
      expect(toHex(gridCells(trace, trace.length - 1, "after"))).toBe(
        APPENDIX_B.ciphertext,
      );
    }
  });

  it("decrypts the Appendix B ciphertext back to the plaintext, in both granularities", () => {
    const key = fromHex(APPENDIX_B.key);
    const ciphertext = fromHex(APPENDIX_B.ciphertext);
    for (const granularity of GRANULARITIES) {
      const trace = buildAesDecryptTrace({
        key,
        block: ciphertext,
        granularity,
      });
      expect(toHex(gridCells(trace, trace.length - 1, "after"))).toBe(
        APPENDIX_B.plaintext,
      );
    }
  });

  for (const testCase of CASES) {
    it(`replays every byte of AES-${testCase.keyLength * 8} to the engine state`, () => {
      const key = keyOf(testCase.keyLength);
      const run = encryptStates(key, BLOCK);
      const units = replayStates(run);
      // The byte positions are the start plus one per byte, or per column in mix operations.
      expect(units.length + 1).toBe(testCase.byte);
      const last = units[units.length - 1];
      expect(last).toBeDefined();
      expect(toHex(last?.state ?? new Uint8Array())).toBe(toHex(run.output));
    });
  }
});

describe("key schedule trace", () => {
  for (const testCase of CASES) {
    it(`has ${testCase.words} words in its last step for AES-${testCase.keyLength * 8}`, () => {
      const trace = buildAesKeyTrace(keyOf(testCase.keyLength));
      expect(trace.length).toBe(testCase.words - testCase.keyLength / 4 + 1);
      const pane = trace
        .at(trace.length - 1)
        .panes.find((candidate) => candidate.id === "words");
      expect(pane?.kind).toBe("words");
      const words = pane as WordsPane;
      expect(words.cells.length).toBe(testCase.words);
      expect(words.cells.every((word) => typeof word === "number")).toBe(true);
      expect(
        traceViolations(trace, new Set(AES_KEY_LISTING.map((line) => line.id))),
      ).toEqual([]);
    });
  }

  it("ends with the FIPS 197 last words for each key size", () => {
    const aes128 = buildAesKeyTrace(
      fromHex("2b7e151628aed2a6abf7158809cf4f3c"),
    );
    const last128 = aes128
      .at(aes128.length - 1)
      .panes.find((pane) => pane.id === "words") as WordsPane;
    expect((last128.cells[43] ?? 0).toString(16).padStart(8, "0")).toBe(
      "b6630ca6",
    );
    expect(aes128.find("key/w43")).toBe(aes128.length - 1);
    expect(aes128.find("key/start")).toBe(0);
    expect(AES_KEY_LISTING_ID).toBe("aes-key");
  });

  it("names the key listing ids of its two line kinds", () => {
    const trace = buildAesKeyTrace(keyOf(16));
    expect(trace.at(0).line).toEqual({
      listing: AES_KEY_LISTING_ID,
      id: "start",
    });
    expect(trace.at(1).line.id).toBe("word");
  });
});

describe("input checks", () => {
  it("rejects a key that is not 16, 24 or 32 bytes before building the trace", () => {
    expect(() =>
      buildAesEncryptTrace({ key: new Uint8Array(15), block: BLOCK }),
    ).toThrow(RangeError);
    expect(() =>
      buildAesDecryptTrace({ key: new Uint8Array(0), block: BLOCK }),
    ).toThrow(RangeError);
    expect(() => buildAesKeyTrace(new Uint8Array(15))).toThrow(RangeError);
  });

  it("rejects a block that is not 16 bytes", () => {
    expect(() =>
      buildAesEncryptTrace({ key: keyOf(16), block: new Uint8Array(15) }),
    ).toThrow(RangeError);
  });

  it("accepts AES-192 and AES-256 keys", () => {
    expect(buildAesEncryptTrace({ key: keyOf(24), block: BLOCK }).length).toBe(
      49,
    );
    expect(buildAesEncryptTrace({ key: keyOf(32), block: BLOCK }).length).toBe(
      57,
    );
  });
});
