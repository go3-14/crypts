// Reference accessors for the text lab. The values are read from the committed file, so the tests
// compare the accessors with that file and with the research figures, not with numbers typed here.
import { describe, expect, it } from "vitest";
import committed from "../../app/analysis/data/english-reference.json";
import {
  ENGLISH_IOC_REFERENCE,
  RANDOM_IOC_REFERENCE,
  REFERENCE_LAGS,
  englishReferences,
  parseReferenceFile,
  randomReference,
  referenceById,
} from "../../app/lab/reference";

describe("lab reference accessors", () => {
  it("returns the Moby-Dick and Pride and Prejudice English references from the committed file", () => {
    const english = englishReferences();
    expect(english.map((r) => r.id)).toEqual([
      "moby-dick",
      "pride-and-prejudice",
    ]);
    for (const reference of english) {
      const raw = committed.references.find((r) => r.id === reference.id);
      expect(raw).toBeDefined();
      expect(reference.entropyBits).toBe(raw?.entropyBits);
      expect(reference.ioc).toBe(raw?.ioc);
      expect(reference.letters).toBe(raw?.letters);
      expect([...reference.autocorrelation]).toEqual(raw?.autocorrelation);
    }
  });

  it("matches the research entropy and index of coincidence for the two English books", () => {
    const moby = referenceById("moby-dick");
    const pride = referenceById("pride-and-prejudice");
    expect(moby.entropyBits).toBeCloseTo(4.176, 3);
    expect(pride.entropyBits).toBeCloseTo(4.182, 3);
    expect(moby.ioc).toBeCloseTo(0.0653, 4);
    expect(pride.ioc).toBeCloseTo(0.0654, 4);
  });

  it("returns the random reference from the same file, with the maximum entropy for 26 letters", () => {
    const random = randomReference();
    expect(random.id).toBe("uniform-random");
    expect(random.kind).toBe("random");
    expect(random.letters).toBe(referenceById("moby-dick").letters);
    expect(random.entropyBits).toBeCloseTo(Math.log2(26), 3);
    expect(random.ioc).toBeCloseTo(1 / 26, 3);
  });

  it("gives an autocorrelation array with one value per lag from 1 to the file's lag count", () => {
    expect(REFERENCE_LAGS).toBe(20);
    for (const reference of [...englishReferences(), randomReference()]) {
      expect(reference.autocorrelation).toHaveLength(REFERENCE_LAGS);
    }
  });

  it("keeps the English and random index of coincidence constants from the app", () => {
    expect(ENGLISH_IOC_REFERENCE).toBe(0.0667);
    expect(RANDOM_IOC_REFERENCE).toBe(0.0385);
  });

  it("throws for an id that is not in the file", () => {
    expect(() => referenceById("no-such-text")).toThrow(RangeError);
  });

  it("rejects a file whose English entry has no source record", () => {
    const broken = structuredClone(committed) as unknown as {
      references: Record<string, unknown>[];
    };
    const moby = broken.references[0];
    if (moby) {
      delete moby.source;
    }
    expect(() => parseReferenceFile(broken)).toThrow(RangeError);
  });

  it("rejects a file with the wrong number of autocorrelation values", () => {
    const broken = structuredClone(committed) as unknown as {
      references: { autocorrelation: number[] }[];
    };
    const moby = broken.references[0];
    if (moby) {
      moby.autocorrelation = moby.autocorrelation.slice(0, 19);
    }
    expect(() => parseReferenceFile(broken)).toThrow(RangeError);
  });

  it("rejects input that is not a reference file at all", () => {
    expect(() => parseReferenceFile(undefined)).toThrow(RangeError);
    expect(() => parseReferenceFile({ lags: 20, references: [] })).toThrow(
      RangeError,
    );
  });
});
