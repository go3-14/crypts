// English and random reference values for the text lab. The measures come from the committed file
// app/analysis/data/english-reference.json (plan 03-02), which is validated when this module loads,
// so a missing or malformed file fails loudly. The index of coincidence constants come from
// app/analysis/english.ts. Pure functions and data, no DOM, no network.
import referenceFile from "../analysis/data/english-reference.json";
import { ENGLISH_IOC, RANDOM_IOC } from "../analysis/english";

export type ReferenceKind = "english" | "random";

export type LabReference = {
  id: string;
  kind: ReferenceKind;
  // The source title for an English text, or the generator name for the random text.
  sourceName: string;
  letters: number;
  entropyBits: number;
  ioc: number;
  // Index k - 1 holds the autocorrelation at distance k, for k from 1 to the file's lag count.
  autocorrelation: readonly number[];
};

export type ReferenceFile = {
  lags: number;
  references: readonly LabReference[];
};

// Reference values that are typed in app/analysis/english.ts (decision C68). They are labelled as
// reference values on every page, and the measured corpora stay in the committed file.
export const ENGLISH_IOC_REFERENCE: number = ENGLISH_IOC;
export const RANDOM_IOC_REFERENCE: number = RANDOM_IOC;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function fail(message: string): never {
  throw new RangeError(`english-reference.json: ${message}`);
}

function parseSourceName(kind: ReferenceKind, source: unknown): string {
  if (!isRecord(source)) {
    fail("a reference has no source record");
  }
  if (kind === "english") {
    if (typeof source.title !== "string" || typeof source.sha256 !== "string") {
      fail("an English reference needs a source title and a sha256");
    }
    return source.title;
  }
  if (typeof source.generator !== "string") {
    fail("the random reference needs a generator name");
  }
  return source.generator;
}

function parseReference(raw: unknown, lags: number): LabReference {
  if (!isRecord(raw)) {
    fail("a reference entry is not an object");
  }
  const { id, kind, letters, entropyBits, ioc, autocorrelation } = raw;
  if (typeof id !== "string") {
    fail("a reference has no id");
  }
  if (kind !== "english" && kind !== "random") {
    fail(`reference ${String(id)} has an unknown kind`);
  }
  if (
    typeof letters !== "number" ||
    typeof entropyBits !== "number" ||
    typeof ioc !== "number"
  ) {
    fail(`reference ${id} has a measure that is not a number`);
  }
  if (
    !Array.isArray(autocorrelation) ||
    autocorrelation.length !== lags ||
    !autocorrelation.every((v) => typeof v === "number")
  ) {
    fail(`reference ${id} needs ${lags} autocorrelation values`);
  }
  return {
    id,
    kind,
    sourceName: parseSourceName(kind, raw.source),
    letters,
    entropyBits,
    ioc,
    autocorrelation: autocorrelation as number[],
  };
}

// Validates the parsed JSON. Throws a RangeError on any missing or malformed field.
export function parseReferenceFile(raw: unknown): ReferenceFile {
  if (!isRecord(raw)) {
    fail("the file is not an object");
  }
  const { lags, references } = raw;
  if (typeof lags !== "number" || !Number.isInteger(lags) || lags < 1) {
    fail("the lag count is missing");
  }
  if (!Array.isArray(references) || references.length === 0) {
    fail("the file has no references");
  }
  return {
    lags,
    references: references.map((entry) => parseReference(entry, lags)),
  };
}

export const REFERENCE_FILE: ReferenceFile = parseReferenceFile(referenceFile);

export const REFERENCE_LAGS: number = REFERENCE_FILE.lags;

export function referenceById(id: string): LabReference {
  const found = REFERENCE_FILE.references.find((r) => r.id === id);
  if (!found) {
    throw new RangeError(`no reference with id ${id}`);
  }
  return found;
}

// The English texts in the file, in file order.
export function englishReferences(): LabReference[] {
  return REFERENCE_FILE.references.filter((r) => r.kind === "english");
}

// The seeded uniform random text, with the same letter count as the Moby-Dick reference.
export function randomReference(): LabReference {
  const found = REFERENCE_FILE.references.find((r) => r.kind === "random");
  if (!found) {
    throw new RangeError("the reference file has no random reference");
  }
  return found;
}
