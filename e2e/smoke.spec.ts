import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { expect, test, type Page } from "@playwright/test";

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

// Backstop checks from UI-SPEC "Considerations" (the rows marked as backstop). Each runs on the built site.

// Counts the workers the page creates. The count is kept on the window, so the page sees no change.
async function countWorkers(page: Page) {
  await page.addInitScript(() => {
    const Native = window.Worker;
    (window as unknown as { __workers: number }).__workers = 0;
    window.Worker = class extends Native {
      constructor(scriptURL: string | URL, options?: WorkerOptions) {
        super(scriptURL, options);
        (window as unknown as { __workers: number }).__workers += 1;
      }
    } as typeof Worker;
  });
}

test("backstop: the affine mapping picture at 320 pixels has no horizontal page overflow", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("ciphers/affine");
  // The wide layout is hidden on a phone, so the picture measured is the one the phone shows.
  const picture = page.locator(".mapping-picture__svg:visible").first();
  await expect(picture).toBeVisible();
  const measured = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(measured.scrollWidth, "page width at 320 pixels").toBeLessThanOrEqual(
    measured.clientWidth,
  );
  const box = await picture.boundingBox();
  expect(box, "picture box").not.toBeNull();
  expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= 320).toBe(
    true,
  );
});

// The attack worker is created on mount, so Run never waits for the worker to load.
for (const { slug, run } of [
  { slug: "substitution", run: "Run search" },
  { slug: "affine", run: "Run attack" },
  { slug: "playfair", run: "Run the square search" },
  { slug: "columnar-transposition", run: "Run the width and order search" },
]) {
  test(`backstop: the ${slug} page creates its attack worker before Run is pressed`, async ({
    page,
  }) => {
    await countWorkers(page);
    await page.goto(`ciphers/${slug}`);
    await expect(
      page.getByRole("button", { name: run, exact: true }),
    ).toBeEnabled();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as unknown as { __workers: number }).__workers,
        ),
      )
      .toBeGreaterThanOrEqual(1);
  });
}

// The Autokey and Hill pages do not preload a worker, so the backstop above does not apply to them. Each page
// shows its run control, the one a learner presses to start its break.
for (const { slug, run } of [
  { slug: "autokey", run: "Run the primer search" },
  { slug: "hill", run: "Solve the key" },
  { slug: "enigma", run: "Run the staged search" },
]) {
  test(`backstop: the ${slug} page shows its run control, ${run}`, async ({
    page,
  }) => {
    await page.goto(`ciphers/${slug}`);
    await expect(
      page.getByRole("button", { name: run, exact: true }).first(),
    ).toBeVisible({ timeout: 60_000 });
  });
}

// A page whose Worker constructor throws. The search says the browser cannot run it, and Run stays disabled.
// The visuals on the page still render.
test("backstop: the substitution page shows the unavailable message and disables Run when Worker throws", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        throw new Error("Workers are not available in this test");
      }
    } as unknown as typeof Worker;
  });
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("ciphers/substitution");
  await expect(
    page.getByText(
      "This browser cannot run the attack in the background. The visuals still work.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Run search", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("heading", { level: 2, name: "How it breaks" }),
  ).toBeVisible();
  await expect(page.locator(".hand-board__field").first()).toBeVisible();
  expect(
    problems.filter(
      (message) => !message.includes("Workers are not available"),
    ),
  ).toEqual([]);
});

// The affine page does not disable Run when its worker cannot be made. It shows the same fallback copy once Run
// is pressed, and its visuals keep working.
test("backstop: the affine page shows the unavailable message after Run when Worker throws, and its visuals keep working", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.Worker = class {
      constructor() {
        throw new Error("Workers are not available in this test");
      }
    } as unknown as typeof Worker;
  });
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  await page.goto("ciphers/affine");
  await page.getByRole("button", { name: "Run attack", exact: true }).click();
  await expect(
    page.getByText(
      "This browser cannot run the attack in the background. The visuals still work.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 2, name: "How it breaks" }),
  ).toBeVisible();
  await expect(
    page.locator(".mapping-picture__svg:visible").first(),
  ).toBeVisible();
  expect(problems).toEqual([]);
});
