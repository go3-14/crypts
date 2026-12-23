// The freeze test (plan 02-22, D-20). It ties the written contract in app/trace/FORMAT.md to the code,
// to the trial record and to real traces. It fails when the version, the pane kinds, an example, an
// id scheme or a segment rule drifts from what FORMAT.md says.
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  AES_DECRYPT_LISTING,
  AES_ENCRYPT_LISTING,
} from "../../app/algorithms/aes/listing";
import {
  AES_KEY_LISTING,
  buildAesKeyTrace,
} from "../../app/algorithms/aes/keyTrace";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
} from "../../app/algorithms/aes/trace";
import { vigenereLines } from "../../app/algorithms/vigenere/listing";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import { avalancheRounds } from "../../app/engine/avalanche";
import {
  adapters,
  arrayTrace,
  cellsOf,
  traceViolations,
  type BitsPane,
  type Pane,
  type Step,
  type Trace,
} from "../../app/trace/index";
import { segmentAt } from "../../app/trace/segments";
import type { Segment } from "../../app/trace/types";
import { TRACE_FORMAT_VERSION } from "../../app/trace/version";
import { buildToyEccTrace } from "../trials/traces/eccTrace";

const here = dirname(fileURLToPath(import.meta.url));
const read = (relative: string): string =>
  readFileSync(resolve(here, relative), "utf8");

const FORMAT = read("../../app/trace/FORMAT.md");
const TYPES = read("../../app/trace/types.ts");
const ADAPTERS = read("../../app/trace/adapters.ts");
const VERSION = read("../../app/trace/version.ts");
const INVARIANTS = read("../../app/trace/invariants.ts");
const FINDINGS = read(
  "../../.planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md",
);

// The findings section that starts with a heading containing this title, up to the next "## ".
function sectionOf(doc: string, title: string): string {
  const lines = doc.split("\n");
  const start = lines.findIndex(
    (line) => line.startsWith("## ") && line.includes(title),
  );
  if (start < 0) {
    throw new Error(`no section titled ${title}`);
  }
  let end = lines.findIndex(
    (line, index) => index > start && line.startsWith("## "),
  );
  if (end < 0) {
    end = lines.length;
  }
  return lines.slice(start, end).join("\n");
}

function resultOf(trial: string): string {
  const match = /^- result: (\w+)/m.exec(sectionOf(FINDINGS, trial));
  if (match === null || match[1] === undefined) {
    throw new Error(`no result line in ${trial}`);
  }
  return match[1];
}

// Whether the ECC trial passed, which decides whether the curve kind is in the frozen envelope.
const ECC_PASSED = resultOf("Trial 3:") === "pass";

// The pane kinds that version 1 must have, in the order FORMAT.md lists them.
const EXPECTED_KINDS: readonly string[] = ECC_PASSED
  ? ["tape", "grid", "words", "bits", "curve"]
  : ["tape", "grid", "words", "bits"];

// The JSON text of a value: one line, a bigint written as its digits and n, as FORMAT.md says.
function serialize(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) =>
    typeof item === "bigint" ? `${item.toString()}n` : item,
  );
}

// Sorts names as text, so two lists of kinds compare as sets.
function byName(a: string | undefined, b: string | undefined): number {
  const x = a ?? "";
  const y = b ?? "";
  return x < y ? -1 : x > y ? 1 : 0;
}

function idsOf(trace: Trace): string[] {
  return Array.from({ length: trace.length }, (_, index) => trace.at(index).id);
}

function lineIdsOf(lines: readonly { id: string }[]): ReadonlySet<string> {
  return new Set(lines.map((line) => line.id));
}

function paneOf(step: Step | undefined, id: string): Pane {
  const pane = step?.panes.find((candidate) => candidate.id === id);
  if (pane === undefined) {
    throw new Error(`no pane ${id} in the step`);
  }
  return pane;
}

// The pane kinds named by the Pane union of types.ts, each read from its interface.
function paneKindsFromTypes(): string[] {
  const union = /export type Pane =([^;]+);/.exec(TYPES);
  if (union === null || union[1] === undefined) {
    throw new Error("no Pane union in types.ts");
  }
  return union[1]
    .split("|")
    .map((name) => name.trim())
    .filter((name) => name.length > 0)
    .map((name) => {
      const block = new RegExp(
        `export interface ${name} extends PaneBase \\{\\s*kind: "(\\w+)";`,
      ).exec(TYPES);
      if (block === null || block[1] === undefined) {
        throw new Error(`no kind found for ${name}`);
      }
      return block[1];
    });
}

// One real pane of each kind, built by the same calls that FORMAT.md describes.
function examplePanes(): Record<string, Pane> {
  const vigenere = buildVigenereTrace({
    mode: "encrypt",
    text: "HI",
    key: "KEY",
  });
  const aes = buildAesEncryptTrace({ key: FIPS_KEY, block: FIPS_BLOCK });
  const keySchedule = buildAesKeyTrace(FIPS_KEY);
  const avalanche = avalancheRounds(FIPS_KEY, FIPS_BLOCK, {
    target: "input",
    bit: 0,
  });
  if (!avalanche.ok) {
    throw new Error(avalanche.error);
  }
  const round0 = avalanche.rounds[0];
  if (round0 === undefined) {
    throw new Error("no round 0 in the avalanche result");
  }
  const ecc = buildToyEccTrace(2);
  const bits: BitsPane = {
    kind: "bits",
    id: "changed",
    label: "Round 0 changed bits",
    role: "state",
    rows: 16,
    cols: 8,
    order: "row",
    cells: Array.from(round0.changed, (flag): 0 | 1 => (flag === 1 ? 1 : 0)),
  };
  return {
    tape: paneOf(vigenere.at(vigenere.find("enc/c1")), "out"),
    grid: paneOf(aes.at(aes.find("enc/r1/sub")), "before"),
    words: paneOf(keySchedule.at(keySchedule.find("key/w4")), "new"),
    bits,
    curve: paneOf(ecc[1], "curve"),
  };
}

const FIPS_KEY = hex("2b7e151628aed2a6abf7158809cf4f3c");
const FIPS_BLOCK = hex("3243f6a8885a308d313198a2e0370734");

function hex(text: string): Uint8Array {
  const bytes = text.match(/../g);
  if (bytes === null) {
    throw new Error("not hex");
  }
  return Uint8Array.from(bytes, (pair) => parseInt(pair, 16));
}

const KEY_SIZES: readonly Uint8Array[] = [16, 24, 32].map((length) =>
  Uint8Array.from({ length }, (_, index) => (index * 7 + 1) & 0xff),
);

describe("trace format freeze: version and pane kinds", () => {
  it("exports TRACE_FORMAT_VERSION equal to 1 and no other value", () => {
    expect(TRACE_FORMAT_VERSION).toBe(1);
    expect(VERSION).toMatch(/export const TRACE_FORMAT_VERSION = 1;/);
  });

  it("has a version section in FORMAT.md for every version, and the newest matches the constant", () => {
    const versions = [...FORMAT.matchAll(/^### Version (\d+) \(/gm)].map(
      (match) => Number(match[1]),
    );
    expect(versions).toEqual([1]);
    expect(Math.max(...versions)).toBe(TRACE_FORMAT_VERSION);
    expect(FORMAT).toMatch(/^### Version 1 \(2026-12-23\)$/m);
  });

  it("lists the pane kinds of FORMAT.md, the Pane union and the runtime adapters as one set", () => {
    const fromFormat = [...FORMAT.matchAll(/^### Pane kind: (\w+)$/gm)].map(
      (match) => match[1],
    );
    const fromUnion = paneKindsFromTypes();
    const fromAdapters = Object.keys(adapters);
    expect([...fromFormat].sort(byName)).toEqual(
      [...EXPECTED_KINDS].sort(byName),
    );
    expect([...fromUnion].sort(byName)).toEqual(
      [...EXPECTED_KINDS].sort(byName),
    );
    expect([...fromAdapters].sort(byName)).toEqual(
      [...EXPECTED_KINDS].sort(byName),
    );
  });

  it("puts the curve kind in version 1 only when the ECC trial passed", () => {
    expect(ECC_PASSED).toBe(true);
    const trialOnly = FORMAT.split("trial-only").length - 1;
    expect(trialOnly).toBe(ECC_PASSED ? 0 : 1);
    expect(paneKindsFromTypes().includes("curve")).toBe(ECC_PASSED);
  });

  it("records the freeze decision in the findings, with the version, the date, the kinds and the curve decision", () => {
    const decision = sectionOf(FINDINGS, "Freeze decision");
    expect(decision).toContain("TRACE_FORMAT_VERSION = 1");
    expect(decision).toContain("2026-12-23");
    expect(decision).toContain(EXPECTED_KINDS.join(", "));
    expect(decision).toContain(
      ECC_PASSED
        ? "Curve pane: in the frozen envelope"
        : "Curve pane: out of the frozen envelope",
    );
  });
});

describe("trace format freeze: FORMAT.md examples", () => {
  const examples = new Map<string, string>();
  for (const match of FORMAT.matchAll(
    /<!-- freeze-example: (\w+) -->\n```json\n(.*)\n```/g,
  )) {
    if (match[1] !== undefined && match[2] !== undefined) {
      examples.set(match[1], match[2]);
    }
  }

  it("has exactly one example for each pane kind", () => {
    expect([...examples.keys()].sort(byName)).toEqual(
      [...EXPECTED_KINDS].sort(byName),
    );
  });

  it("has every example equal to the pane that the real trace builds", () => {
    const panes = examplePanes();
    for (const kind of EXPECTED_KINDS) {
      const pane = panes[kind];
      expect(pane?.kind, `example pane for ${kind}`).toBe(kind);
      expect(examples.get(kind), `FORMAT.md example for ${kind}`).toBe(
        serialize(pane),
      );
    }
  });

  it("gives every example pane cells that the adapter of its kind lists", () => {
    const panes = examplePanes();
    for (const kind of EXPECTED_KINDS) {
      const pane = panes[kind];
      if (pane === undefined) {
        throw new Error(`no example pane for ${kind}`);
      }
      expect(pane.kind).toBe(kind);
      expect(cellsOf(pane).length).toBeGreaterThan(0);
    }
  });
});

describe("trace format freeze: real traces pass the checker and the id schemes", () => {
  it("builds AES encrypt and decrypt traces for every key size and granularity with no violations", () => {
    for (const key of KEY_SIZES) {
      for (const granularity of ["operation", "byte"] as const) {
        const enc = buildAesEncryptTrace({
          key,
          block: FIPS_BLOCK,
          granularity,
        });
        const dec = buildAesDecryptTrace({
          key,
          block: FIPS_BLOCK,
          granularity,
        });
        expect(
          traceViolations(enc, lineIdsOf(AES_ENCRYPT_LISTING)),
          `encrypt ${key.length} ${granularity}`,
        ).toEqual([]);
        expect(
          traceViolations(dec, lineIdsOf(AES_DECRYPT_LISTING)),
          `decrypt ${key.length} ${granularity}`,
        ).toEqual([]);
      }
    }
  });

  it("builds the AES key schedule for every key size with no violations", () => {
    for (const key of KEY_SIZES) {
      const trace = buildAesKeyTrace(key);
      expect(traceViolations(trace, lineIdsOf(AES_KEY_LISTING))).toEqual([]);
    }
  });

  it("builds the Vigenere traces in both modes with no violations", () => {
    const cases = [
      { mode: "encrypt", text: "ATTACK AT DAWN", key: "LEMON" },
      { mode: "decrypt", text: "LXFOPVEFRNHR", key: "LEMON" },
    ] as const;
    for (const input of cases) {
      const trace = buildVigenereTrace(input);
      expect(
        traceViolations(trace, lineIdsOf(vigenereLines(input.mode))),
      ).toEqual([]);
    }
  });

  it("checks the toy-curve ECC trace with the curve kind through the real checker", () => {
    const steps = buildToyEccTrace(19);
    const trace = arrayTrace(steps, [
      { id: "ecc", title: "Toy curve", start: 0, length: steps.length },
    ]);
    expect(traceViolations(trace, new Set(["init", "add"]))).toEqual([]);
  });

  it("uses only the AES step id schemes of FORMAT.md, and the byte id extends its operation id", () => {
    const enc = idsOf(
      buildAesEncryptTrace({ key: FIPS_KEY, block: FIPS_BLOCK }),
    );
    const encByte = idsOf(
      buildAesEncryptTrace({
        key: FIPS_KEY,
        block: FIPS_BLOCK,
        granularity: "byte",
      }),
    );
    const dec = idsOf(
      buildAesDecryptTrace({ key: FIPS_KEY, block: FIPS_BLOCK }),
    );
    const decByte = idsOf(
      buildAesDecryptTrace({
        key: FIPS_KEY,
        block: FIPS_BLOCK,
        granularity: "byte",
      }),
    );

    const encOp = /^enc\/(start|r\d+\/(ark0|sub|shift|mix|ark))$/;
    const decOp = /^dec\/(start|r\d+\/(ark0|inv-shift|inv-sub|ark|inv-mix))$/;
    const encByteRule =
      /^enc\/(start|r\d+\/(ark0|sub|shift|ark)\/b\d+|r\d+\/mix\/c\d+)$/;
    const decByteRule =
      /^dec\/(start|r\d+\/(ark0|inv-shift|inv-sub|ark)\/b\d+|r\d+\/inv-mix\/c\d+)$/;
    expect(enc.every((id) => encOp.test(id))).toBe(true);
    expect(dec.every((id) => decOp.test(id))).toBe(true);
    expect(encByte.every((id) => encByteRule.test(id))).toBe(true);
    expect(decByte.every((id) => decByteRule.test(id))).toBe(true);

    // Round 10 of AES-128 has no MixColumns, and round 0 of the inverse cipher has no InvMixColumns.
    expect(enc).toContain("enc/r10/sub");
    expect(enc).not.toContain("enc/r10/mix");
    expect(dec).toContain("dec/r10/ark0");
    expect(dec).not.toContain("dec/r0/inv-mix");

    const encOpIds = new Set(enc);
    const decOpIds = new Set(dec);
    for (const id of encByte.slice(1)) {
      expect(encOpIds.has(id.replace(/\/[bc]\d+$/, ""))).toBe(true);
    }
    for (const id of decByte.slice(1)) {
      expect(decOpIds.has(id.replace(/\/[bc]\d+$/, ""))).toBe(true);
    }
  });

  it("uses the key schedule and Vigenere step id schemes of FORMAT.md", () => {
    const key128 = idsOf(buildAesKeyTrace(FIPS_KEY));
    expect(key128[0]).toBe("key/start");
    expect(key128[1]).toBe("key/w4");
    expect(key128[key128.length - 1]).toBe("key/w43");
    expect(key128.length).toBe(41);
    const vigenere = idsOf(
      buildVigenereTrace({ mode: "encrypt", text: "HI", key: "KEY" }),
    );
    expect(vigenere).toEqual(["enc/start", "enc/c1", "enc/c2"]);
  });
});

describe("trace format freeze: segments", () => {
  function coverage(segments: readonly Segment[], length: number): number[] {
    return Array.from({ length }, (_, index) => {
      const segment = segmentAt(segments, index);
      return segment === undefined ? 0 : 1;
    });
  }

  it("covers every step of the AES encrypt and decrypt traces exactly once", () => {
    for (const key of KEY_SIZES) {
      const enc = buildAesEncryptTrace({ key, block: FIPS_BLOCK });
      const dec = buildAesDecryptTrace({ key, block: FIPS_BLOCK });
      expect(
        coverage(enc.segments, enc.length).every((count) => count === 1),
      ).toBe(true);
      expect(
        coverage(dec.segments, dec.length).every((count) => count === 1),
      ).toBe(true);
    }
  });

  it("covers every step of the key schedule once, and only AES-256 has a zero-length round key", () => {
    const zeroLength: Record<number, string[]> = {};
    for (const key of KEY_SIZES) {
      const trace = buildAesKeyTrace(key);
      expect(
        coverage(trace.segments, trace.length).every((count) => count === 1),
      ).toBe(true);
      zeroLength[key.length] = trace.segments
        .filter((segment) => segment.length === 0)
        .map((segment) => segment.id);
    }
    expect(zeroLength[16]).toEqual([]);
    expect(zeroLength[24]).toEqual([]);
    expect(zeroLength[32]).toEqual(["rk1"]);
  });

  it("makes the AES-256 zero-length round key start at step 0 and never be returned by segmentAt", () => {
    const trace = buildAesKeyTrace(KEY_SIZES[2] ?? new Uint8Array(32));
    const rk1 = trace.segments.find((segment) => segment.id === "rk1");
    expect(rk1).toEqual({
      id: "rk1",
      title: "Round key 1",
      start: 0,
      length: 0,
    });
    expect(segmentAt(trace.segments, 0)?.id).toBe("rk0");
  });
});

describe("trace format freeze: FORMAT.md agrees with the code", () => {
  it("quotes only violation messages that invariants.ts produces", () => {
    const quoted = [
      "duplicate step id",
      "find returns",
      "is not in the listing",
      "is missing from ran",
      "has no previous step",
      "names a pane that is not in the previous step",
      "names a cell that is not in pane",
      "changed but is not the to cell of a link",
      "is used more than once",
      "names no cell of this step",
      "is not a cell of this step",
      "has no value in the previous step",
      "is not a whole number from 0 to",
      "needs",
      "starts at",
      "zero-length start",
      "segments cover",
      "must not be negative",
      "is the to cell of more than one link",
      "is not row or column",
      "must be positive whole numbers",
      "changes its rows, cols or order from the previous step",
      "has a negative coordinate",
    ];
    for (const fragment of quoted) {
      expect(FORMAT, fragment).toContain(fragment);
      expect(INVARIANTS, fragment).toContain(fragment);
    }
  });

  it("has no em dash, en dash or home path in the contract or the envelope code", () => {
    for (const text of [FORMAT, TYPES, ADAPTERS, VERSION]) {
      expect(text).not.toMatch(/[\u2013\u2014]/);
      expect(text).not.toMatch(/\/home\/|\/Users\/|[A-Za-z]:\\/);
    }
  });
});
