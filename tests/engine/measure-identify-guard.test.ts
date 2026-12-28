// The test set of the identification lab is scored once (C-06). Assembling it again refuses to overwrite the
// committed accuracy file unless --rescore is given. The refusal comes before any corpus is read, so the test
// needs no book and writes nothing.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SCRIPT = fileURLToPath(
  new URL("../../scripts/measure-identify.mjs", import.meta.url),
);

function assemble(extra: string[]) {
  return spawnSync(
    process.execPath,
    [SCRIPT, "--set", "test", "--date", "2026-12-29", "--assemble", ...extra],
    { encoding: "utf8" },
  );
}

describe("measure-identify: the test set is scored once", () => {
  it("refuses to overwrite the committed accuracy file without --rescore", () => {
    const result = assemble([]);
    expect(result.status).not.toBe(0);
    expect(`${result.stdout}${result.stderr}`).toContain(
      "The test set is scored once",
    );
    expect(`${result.stdout}${result.stderr}`).toContain("--rescore");
  });
});
