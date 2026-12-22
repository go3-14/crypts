import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

const run = promisify(execFile);
const smokeScript = fileURLToPath(
  new URL("../scripts/smoke-live.mjs", import.meta.url),
);

test("smoke: scripts/smoke-live.mjs passes against the local artifact server", async ({
  baseURL,
}) => {
  // execFile takes an argument array and no shell, so the base URL is never interpreted.
  const result = await run(process.execPath, [
    smokeScript,
    baseURL ?? "",
  ]).catch((error: { code?: number; stdout?: string }) => ({
    code: error.code,
    stdout: error.stdout ?? "",
  }));
  const stdout = "stdout" in result ? result.stdout : "";
  const code = "code" in result ? result.code : 0;
  expect(code, stdout).toBe(0);
  expect(stdout).not.toMatch(/^FAIL/m);
});
