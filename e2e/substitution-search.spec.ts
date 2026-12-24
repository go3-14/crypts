// The substitution search on the built site (plan 03-24). The worker fetches the quadgram table from the same
// origin, under the /crypts/ base, and only when a search first runs. A page visit alone must not fetch it,
// and the page must log no error, such as a Content-Security-Policy block on the worker or the table.
import { expect, test } from "@playwright/test";

test("the table loads through the worker on the first Run, from the same origin, and the page logs no error", async ({
  page,
}) => {
  const tableRequests: string[] = [];
  page.context().on("request", (request) => {
    if (request.url().includes(".q8")) tableRequests.push(request.url());
  });
  const problems: string[] = [];
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(message.text());
  });

  await page.goto("ciphers/substitution");
  // The catalogue keeps the page planned until its entry is marked available. Until then the built site shows
  // the planned notice, and this check has no page to run on. It is reported as skipped, not as passed.
  const planned = await page
    .getByText("This page is planned and not built yet.")
    .isVisible();
  test.skip(
    planned,
    "the substitution page is not available in the catalogue yet",
  );
  await expect(
    page.getByRole("heading", { level: 2, name: "How it breaks" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Run search" })).toBeEnabled();
  expect(tableRequests).toEqual([]);

  await page.getByRole("button", { name: "Run search" }).click();
  await expect(page.getByText("Finished.", { exact: false })).toBeVisible({
    timeout: 30_000,
  });

  expect(tableRequests).toHaveLength(1);
  const [url] = tableRequests;
  expect(url).toMatch(/\/crypts\/assets\/english-quadgrams-[^/]+\.q8$/);
  expect(new URL(url ?? "").origin).toBe(new URL(page.url()).origin);
  expect(problems).toEqual([]);
});

test("the replay follows the results: it stays while they stay, and goes when the source changes", async ({
  page,
}) => {
  await page.goto("ciphers/substitution");
  test.skip(
    await page.getByText("This page is planned and not built yet.").isVisible(),
    "the substitution page is not available in the catalogue yet",
  );
  await page.getByRole("button", { name: "Run search" }).click();
  const replay = page.getByRole("region", { name: "Replay the best restart" });
  await expect(replay).toBeVisible({ timeout: 30_000 });
  await replay.getByRole("button", { name: "Step forward" }).click();
  await expect(replay.getByText(/^Swap 1 of /)).toBeVisible();

  // The practice ciphertext does not depend on the input, so an edit there clears nothing.
  await page.locator("#text-input").fill("A different text");
  await expect(replay.getByText(/^Swap 1 of /)).toBeVisible();

  // A new run starts the replay again.
  await page.getByRole("button", { name: "Run search" }).click();
  await expect(replay.getByText(/^Swap 0 of /)).toBeVisible({
    timeout: 30_000,
  });

  await page.getByRole("button", { name: "Ciphertext from the input" }).click();
  await expect(replay).toHaveCount(0);
});
