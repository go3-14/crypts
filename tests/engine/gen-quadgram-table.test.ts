// Runs scripts/gen-quadgram-table.mjs on small texts, the way a maintainer does, and checks the
// committed table, its meta record and the quadgram scoring built on it. Generated files go to a
// temporary directory, never into the repository.
import { spawnSync } from "node:child_process";
import {
  readFileSync,
  rmSync,
  mkdtempSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import {
  dequantise,
  dequantiseTable,
  quadgramScore,
  QUADGRAM_TABLE_SIZE,
} from "../../app/analysis/ngram";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/gen-quadgram-table.mjs", import.meta.url),
);
const COMMITTED_BINARY = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

const workDir = mkdtempSync(join(tmpdir(), "quadgram-"));

afterAll(() => {
  rmSync(workDir, { recursive: true, force: true });
});

interface MetaFile {
  source: {
    title: string;
    author: string;
    publisher: string;
    url: string;
    licence: string;
    retrieved: string;
    sha256: string;
  };
  letters: number;
  windows: number;
  byteLength: number;
  floor: number;
  quantisation: { levels: number; lo: number; hi: number };
}

function generate(name: string, body: string, retrieved = "2026-12-24") {
  const input = join(workDir, `${name}.txt`);
  const binary = join(workDir, `${name}.q8`);
  const metaPath = join(workDir, `${name}.meta.json`);
  writeFileSync(
    input,
    `Header line\n*** START OF THE TEST\n${body}\n*** END OF THE TEST\n`,
    "utf8",
  );
  const run = spawnSync(
    process.execPath,
    [SCRIPT, input, binary, metaPath, retrieved],
    { encoding: "utf8" },
  );
  return {
    status: run.status,
    binary,
    metaPath,
    meta:
      run.status === 0
        ? (JSON.parse(readFileSync(metaPath, "utf8")) as MetaFile)
        : null,
  };
}

// Letters in the test body, read the way the generator reads them.
function streamOf(body: string): string {
  return body.replace(/[^A-Za-z]/g, "").toUpperCase();
}

describe("gen-quadgram-table: reruns and inputs", () => {
  it("writes byte-identical output when run twice on the same text", () => {
    const body = "The quick brown fox jumps over the lazy dog, twice over.";
    const first = generate("rerun", body);
    expect(first.status).toBe(0);
    const bytesFirst = readFileSync(first.binary);
    const metaFirst = readFileSync(first.metaPath, "utf8");

    const second = generate("rerun", body);
    expect(second.status).toBe(0);
    expect(readFileSync(second.binary).equals(bytesFirst)).toBe(true);
    expect(readFileSync(second.metaPath, "utf8")).toBe(metaFirst);
  });

  it("writes one byte per quadgram, 456976 in all", () => {
    const run = generate("size", "abcdefghijklmnopqrstuvwxyz abcdefgh");
    expect(run.status).toBe(0);
    expect(statSync(run.binary).size).toBe(QUADGRAM_TABLE_SIZE);
    expect(run.meta?.byteLength).toBe(QUADGRAM_TABLE_SIZE);
  });

  it("takes the retrieved date from the argument and rejects a malformed one", () => {
    const dated = generate("dated", "abcdefgh", "2030-02-03");
    expect(dated.status).toBe(0);
    expect(dated.meta?.source.retrieved).toBe("2030-02-03");

    const malformed = generate("malformed", "abcdefgh", "24/12/2026");
    expect(malformed.status).not.toBe(0);
  });

  it("exits non-zero when a marker is missing or there are too few letters", () => {
    const input = join(workDir, "no-markers.txt");
    writeFileSync(input, "no markers here\n", "utf8");
    const missing = spawnSync(
      process.execPath,
      [
        SCRIPT,
        input,
        join(workDir, "nm.q8"),
        join(workDir, "nm.json"),
        "2026-12-24",
      ],
      { encoding: "utf8" },
    );
    expect(missing.status).not.toBe(0);

    const short = generate("short", "abc");
    expect(short.status).not.toBe(0);
  });
});

describe("gen-quadgram-table: quantisation round trip", () => {
  it("keeps every dequantised value within half a level of the exact log10 value", () => {
    const body =
      "Its first duty is to see that the text has enough letters to fill every window, and the window count is what sets the probability.";
    const run = generate("round-trip", body);
    expect(run.status).toBe(0);
    const bytes = readFileSync(run.binary);
    const { lo, hi } = run.meta?.quantisation ?? { lo: 0, hi: 0 };
    const halfLevel = (hi - lo) / 510;

    const stream = streamOf(body);
    const windows = stream.length - 3;
    expect(run.meta?.windows).toBe(windows);

    const counts = new Map<number, number>();
    const code = (ch: string) => ch.charCodeAt(0) - 65;
    for (let i = 0; i < windows; i++) {
      const index =
        ((code(stream[i] ?? "A") * 26 + code(stream[i + 1] ?? "A")) * 26 +
          code(stream[i + 2] ?? "A")) *
          26 +
        code(stream[i + 3] ?? "A");
      counts.set(index, (counts.get(index) ?? 0) + 1);
    }

    let worstError = 0;
    for (let index = 0; index < QUADGRAM_TABLE_SIZE; index++) {
      const exact = Math.log10(
        Math.max(counts.get(index) ?? 0, 0.01) / windows,
      );
      const stored = dequantise(bytes[index] ?? 0, lo, hi);
      worstError = Math.max(worstError, Math.abs(stored - exact));
    }
    expect(worstError).toBeLessThanOrEqual(halfLevel + 1e-9);
  });
});

describe("gen-quadgram-table: the committed table", () => {
  it("is 456976 bytes, the size the lab and the search expect", () => {
    expect(statSync(COMMITTED_BINARY).size).toBe(456976);
  });

  it("carries the source record, the floor and the quantisation range", () => {
    expect(meta.source.title).toBe("Moby-Dick; or, The Whale");
    expect(meta.source.author).toBe("Herman Melville");
    expect(meta.source.publisher).toBe("Project Gutenberg, eBook 2701");
    expect(meta.source.url).toBe("https://www.gutenberg.org/ebooks/2701");
    expect(meta.source.licence).toBe("Public domain in the United States");
    expect(meta.source.retrieved).toBe("2026-12-24");
    expect(meta.source.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(meta.floor).toBe(0.01);
    expect(meta.quantisation.levels).toBe(256);
    expect(meta.quantisation.lo).toBeLessThan(meta.quantisation.hi);
    expect(meta.letters).toBe(955169);
    expect(meta.windows).toBe(955166);
    expect(meta.byteLength).toBe(QUADGRAM_TABLE_SIZE);
  });

  it("uses the full byte range, so the lowest entry is 0 and the floor value", () => {
    const bytes = readFileSync(COMMITTED_BINARY);
    let lowest = 255;
    for (let i = 0; i < bytes.length; i++) {
      lowest = Math.min(lowest, bytes[i] ?? 255);
    }
    expect(lowest).toBe(0);
  });

  it("scores English above a shuffle of the same letters", () => {
    const table = dequantiseTable(
      readFileSync(COMMITTED_BINARY),
      meta.quantisation.lo,
      meta.quantisation.hi,
    );
    const plain =
      "THEQUICKBROWNFOXJUMPSOVERTHELAZYDOGANDTHENRANAWAYFROMTHEHUNTERBECAUSEITWASGETTINGLATE";
    // A fixed shuffle: a small seeded generator swaps letters, so the test is repeatable.
    const letters = plain.split("");
    let seed = 7;
    for (let i = letters.length - 1; i > 0; i--) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const j = seed % (i + 1);
      [letters[i], letters[j]] = [letters[j] ?? "", letters[i] ?? ""];
    }
    const shuffled = letters.join("");
    expect(shuffled).not.toBe(plain);

    const plainScore = quadgramScore(plain, table);
    const shuffledScore = quadgramScore(shuffled, table);
    expect(plainScore).not.toBeNull();
    expect(shuffledScore).not.toBeNull();
    expect(plainScore ?? 0).toBeGreaterThan(shuffledScore ?? 0);
  });
});
