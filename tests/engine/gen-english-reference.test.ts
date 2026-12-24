// Runs scripts/gen-english-reference.mjs on a fixture written by the author, the way a maintainer
// does, and checks the committed reference file. The fixture is a self-written passage, not text
// from either source book. Generated files go to a temporary directory, never into the repository.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import committed from "../../app/analysis/data/english-reference.json";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/gen-english-reference.mjs", import.meta.url),
);
const FIXTURE = fileURLToPath(
  new URL("./fixtures/english-fixture.txt", import.meta.url),
);

const workDir = mkdtempSync(join(tmpdir(), "english-ref-"));

afterAll(() => {
  rmSync(workDir, { recursive: true, force: true });
});

interface Reference {
  id: string;
  kind: string;
  letters: number;
  entropyBits: number;
  ioc: number;
  autocorrelation: number[];
  source: Record<string, unknown>;
}

interface ReferenceFile {
  lags: number;
  references: Reference[];
}

function run(
  moby: string,
  pride: string,
  name: string,
  retrieved = "2026-12-24",
): { status: number | null; data: ReferenceFile | null; out: string } {
  const out = join(workDir, `${name}.json`);
  const result = spawnSync(
    process.execPath,
    [SCRIPT, moby, pride, out, retrieved],
    { encoding: "utf8" },
  );
  return {
    status: result.status,
    data:
      result.status === 0
        ? (JSON.parse(readFileSync(out, "utf8")) as ReferenceFile)
        : null,
    out,
  };
}

describe("gen-english-reference: reruns and inputs", () => {
  it("writes byte-identical output when run twice on the same texts", () => {
    const first = run(FIXTURE, FIXTURE, "rerun");
    expect(first.status).toBe(0);
    const bytes = readFileSync(first.out);

    const second = run(FIXTURE, FIXTURE, "rerun");
    expect(second.status).toBe(0);
    expect(readFileSync(second.out).equals(bytes)).toBe(true);
  });

  it("gives every English and random reference an autocorrelation of 20 lags", () => {
    const result = run(FIXTURE, FIXTURE, "lags");
    expect(result.data?.lags).toBe(20);
    for (const reference of result.data?.references ?? []) {
      expect(reference.autocorrelation).toHaveLength(20);
    }
  });

  it("records the source sha256 and the retrieved date of each English text", () => {
    const result = run(FIXTURE, FIXTURE, "source");
    const digest = createHash("sha256")
      .update(readFileSync(FIXTURE))
      .digest("hex");
    const moby = result.data?.references.find((r) => r.id === "moby-dick");
    expect(moby?.source.sha256).toBe(digest);
    expect(moby?.source.retrieved).toBe("2026-12-24");
  });

  it("exits non-zero for a malformed date or a text without markers", () => {
    expect(run(FIXTURE, FIXTURE, "bad-date", "24 Dec 2026").status).not.toBe(0);
    const plain = join(workDir, "plain.txt");
    writeFileSync(plain, "no markers here\n", "utf8");
    expect(run(plain, FIXTURE, "no-markers").status).not.toBe(0);
  });
});

describe("gen-english-reference: measures", () => {
  it("gives the entropy of 26 equal letter counts as log2 of 26", () => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const equal = join(workDir, "equal.txt");
    writeFileSync(equal, `*** START\n${alphabet.repeat(4)}\n*** END\n`, "utf8");
    const result = run(equal, equal, "equal");
    expect(result.status).toBe(0);
    const moby = result.data?.references.find((r) => r.id === "moby-dick");
    expect(moby?.entropyBits).toBeCloseTo(Math.log2(26), 6);
  });

  it("gives the unbiased index of coincidence for a text with every letter once per block", () => {
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const equal = join(workDir, "ioc.txt");
    writeFileSync(equal, `*** START\n${alphabet.repeat(4)}\n*** END\n`, "utf8");
    const result = run(equal, equal, "ioc");
    const moby = result.data?.references.find((r) => r.id === "moby-dick");
    // Each letter appears 4 times in 104 letters: 26 * 4 * 3 / (104 * 103).
    expect(moby?.ioc).toBeCloseTo((26 * 4 * 3) / (104 * 103), 12);
  });
});

describe("gen-english-reference: committed file", () => {
  const references = committed.references as Reference[];

  it("holds Moby-Dick, Pride and Prejudice and the seeded random reference", () => {
    expect(references.map((r) => r.id)).toEqual([
      "moby-dick",
      "pride-and-prejudice",
      "uniform-random",
    ]);
    expect(committed.lags).toBe(20);
  });

  it("counts the letters of each English book and of the random reference", () => {
    const byId = new Map(references.map((r) => [r.id, r]));
    expect(byId.get("moby-dick")?.letters).toBe(955169);
    expect(byId.get("pride-and-prejudice")?.letters).toBe(563924);
    expect(byId.get("uniform-random")?.letters).toBe(955169);
  });

  it("gives each entry a source record, with a sha256 for the English texts", () => {
    for (const reference of references) {
      expect(reference.source).toBeDefined();
    }
    const english = references.filter((r) => r.kind === "english");
    expect(english).toHaveLength(2);
    for (const reference of english) {
      expect(String(reference.source.sha256)).toMatch(/^[0-9a-f]{64}$/);
    }
    expect(references[0]?.source.publisher).toBe(
      "Project Gutenberg, eBook 2701",
    );
    expect(references[1]?.source.publisher).toBe(
      "Project Gutenberg, eBook 1342",
    );
  });

  it("has an entropy near 4.18 bits for English and near log2 of 26 for random", () => {
    const byId = new Map(references.map((r) => [r.id, r]));
    expect(byId.get("moby-dick")?.entropyBits).toBeCloseTo(4.1758, 3);
    expect(byId.get("pride-and-prejudice")?.entropyBits).toBeCloseTo(4.1816, 3);
    expect(byId.get("uniform-random")?.entropyBits).toBeCloseTo(
      Math.log2(26),
      2,
    );
  });
});
