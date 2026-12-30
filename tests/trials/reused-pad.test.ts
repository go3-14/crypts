// Checks the committed crib ranking figures against their own rules. They come from
// scripts/measure-reused-pad.mjs, which needs a local copy of the book. When CORPUS_FILE names that copy, the
// last test runs the script again and compares every count. Without it that test is skipped.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import quadgramMeta from "../../app/analysis/data/english-quadgrams.meta.json";
import data from "../../app/analysis/data/reused-pad-reliability.json";
import { PAD_BYTE_LIMIT } from "../../app/engine/limits";

const MESSAGE_BYTES = [60, 120, 240];
const CRIB_BYTES = [3, 4, 5, 6, 8, 10, 12];
const SCRIPT = fileURLToPath(
  new URL("../../scripts/measure-reused-pad.mjs", import.meta.url),
);

describe("committed reused-pad reliability", () => {
  it("has one row for each message length and crib length, in order", () => {
    expect(data.rows.map((row) => [row.messageBytes, row.cribBytes])).toEqual(
      MESSAGE_BYTES.flatMap((m) => CRIB_BYTES.map((c) => [m, c])),
    );
    expect(Math.max(...MESSAGE_BYTES)).toBeLessThanOrEqual(PAD_BYTE_LIMIT);
  });

  it("holds whole counts, and a first place always counts as a top five", () => {
    for (const row of data.rows) {
      expect(row.trials).toBe(1000);
      expect(Number.isInteger(row.first)).toBe(true);
      expect(Number.isInteger(row.topFive)).toBe(true);
      expect(row.first).toBeGreaterThanOrEqual(0);
      expect(row.topFive).toBeGreaterThanOrEqual(row.first);
      expect(row.topFive).toBeLessThanOrEqual(row.trials);
    }
  });

  it("was measured on the same copy of the book as the quadgram table", () => {
    expect(data.source.sha256).toBe(quadgramMeta.source.sha256);
  });

  it.skipIf(!process.env.CORPUS_FILE)(
    "is reproduced by the measuring script",
    { timeout: 60_000 },
    () => {
      const folder = mkdtempSync(join(tmpdir(), "reused-pad-"));
      const out = join(folder, "out.json");
      try {
        execFileSync(process.execPath, [
          SCRIPT,
          "--date",
          data.asOf,
          "--seed",
          String(data.seed),
          "--out",
          out,
        ]);
        expect(JSON.parse(readFileSync(out, "utf8"))).toEqual(data);
      } finally {
        rmSync(folder, { recursive: true, force: true });
      }
    },
  );
});
