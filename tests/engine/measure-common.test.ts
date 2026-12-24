// The measuring script refuses a bad corpus with a named message and writes nothing. Each case runs
// scripts/measure-caesar.mjs as a maintainer would. The temporary files live in a directory made here
// and removed afterwards, never in the repository.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/measure-caesar.mjs", import.meta.url),
);

let workDir = "";

beforeAll(() => {
  workDir = mkdtempSync(join(tmpdir(), "measure-common-"));
});

afterAll(() => {
  rmSync(workDir, { recursive: true, force: true });
});

// The arguments a run always passes. Only the corpus differs between the cases.
function runWith(corpusArgs: string[], env: NodeJS.ProcessEnv = {}) {
  const out = join(workDir, `out-${Math.random().toString(36).slice(2)}.json`);
  const result = spawnSync(
    process.execPath,
    [
      SCRIPT,
      ...corpusArgs,
      "--out",
      out,
      "--date",
      "2026-12-24",
      "--seed",
      "2026",
      "--texts",
      "1000",
    ],
    { encoding: "utf8", env: { ...envWithoutCorpus(), ...env } },
  );
  return { result, out };
}

// The environment without CORPUS_FILE, so a developer's own setting never reaches the cases.
function envWithoutCorpus(): NodeJS.ProcessEnv {
  const copy: NodeJS.ProcessEnv = { ...process.env };
  delete copy.CORPUS_FILE;
  return copy;
}

describe("measure-common corpus refusals", () => {
  it("refuses when no corpus path is given and CORPUS_FILE is unset", () => {
    const { result, out } = runWith([]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("corpus path is not set");
    expect(existsSync(out)).toBe(false);
  });

  it("refuses a corpus path that does not exist", () => {
    const missing = join(workDir, "no-such-file.txt");
    const { result, out } = runWith(["--corpus", missing]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("corpus file not found");
    expect(existsSync(out)).toBe(false);
  });

  it("refuses a corpus file smaller than 500000 bytes", () => {
    const small = join(workDir, "small.txt");
    writeFileSync(small, "x".repeat(1000));
    const { result, out } = runWith(["--corpus", small]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("corpus file is too small");
    expect(existsSync(out)).toBe(false);
  });

  it("refuses a corpus file with no START or END marker line", () => {
    const unmarked = join(workDir, "unmarked.txt");
    writeFileSync(unmarked, "hello\n".repeat(100000));
    const { result, out } = runWith(["--corpus", unmarked]);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toContain("corpus has no START or END marker");
    expect(existsSync(out)).toBe(false);
  });
});
