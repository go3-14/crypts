// Runs scripts/gen-bigram-table.mjs on a small text, the way a maintainer does, and reads its JSON.
// The text is written to a temporary directory, never into the repository.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/gen-bigram-table.mjs", import.meta.url),
);

const workDir = mkdtempSync(join(tmpdir(), "bigram-"));

afterAll(() => {
  rmSync(workDir, { recursive: true, force: true });
});

interface BigramFile {
  letters: number;
  pairs: number;
  counts: number[][];
}

function generate(
  name: string,
  body: string,
): {
  status: number | null;
  data: BigramFile | null;
} {
  const input = join(workDir, `${name}.txt`);
  const output = join(workDir, `${name}.json`);
  writeFileSync(
    input,
    `Header line\n*** START OF THE TEST\n${body}\n*** END OF THE TEST\n`,
    "utf8",
  );
  const run = spawnSync(process.execPath, [SCRIPT, input, output], {
    encoding: "utf8",
  });
  if (run.status !== 0) {
    return { status: run.status, data: null };
  }
  return {
    status: run.status,
    data: JSON.parse(readFileSync(output, "utf8")) as BigramFile,
  };
}

const letter = (ch: string): number => ch.charCodeAt(0) - 65;

describe("gen-bigram-table: which letters are counted", () => {
  it("counts ASCII letters in either case, and pairs them across spaces and punctuation as before", () => {
    const result = generate("ascii", "ab, Ab!");
    expect(result.status).toBe(0);
    expect(result.data?.letters).toBe(4);
    expect(result.data?.pairs).toBe(3);
    expect(result.data?.counts[letter("A")]?.[letter("B")]).toBe(2);
    expect(result.data?.counts[letter("B")]?.[letter("A")]).toBe(1);
  });

  it("does not count non-ASCII letters that uppercase to ASCII: dotless i and long s", () => {
    // U+0131 uppercases to I, and U+017F uppercases to S, so an uppercase-first filter counts them.
    const result = generate("non-ascii", "ab \u0131 \u017f Ab");
    expect(result.status).toBe(0);
    expect(result.data?.letters).toBe(4);
    expect(result.data?.pairs).toBe(3);
    const total = result.data?.counts.flat().reduce((sum, n) => sum + n, 0);
    expect(total).toBe(3);
    expect(result.data?.counts[letter("I")]?.every((n) => n === 0)).toBe(true);
    expect(result.data?.counts[letter("S")]?.every((n) => n === 0)).toBe(true);
  });

  it("exits non-zero when a marker is missing", () => {
    const input = join(workDir, "no-markers.txt");
    const output = join(workDir, "no-markers.json");
    writeFileSync(input, "no markers here\n", "utf8");
    const run = spawnSync(process.execPath, [SCRIPT, input, output], {
      encoding: "utf8",
    });
    expect(run.status).not.toBe(0);
  });
});
