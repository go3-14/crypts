import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { ENIGMA_ATTACK_MAP } from "../app/algorithms/enigma/attack-map";
import { NO_PUBLISHED_CLAIM } from "../app/algorithms/enigma/checks";
import { ENIGMA_PRACTICE } from "../app/algorithms/enigma/practice";
import { ENIGMA_WORKING_SETTINGS } from "../app/algorithms/enigma/examples";
import { enigmaEncrypt } from "../app/engine/enigma";
import { decodeShare } from "../app/share/codec";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const ADDRESS = "ciphers/enigma";
// The check button and its result sentence. The staged view module is not loaded here, because its imports
// reach a JSON file that Node loads only with an import attribute.
const CHECK_LABEL = "Check the top settings";
const CHECK_MATCH = "Matches the practice settings.";
const HEADING = "Enigma machine";
const BLOCKING = new Set(["serious", "critical"]);

// The anchor each attack row is reached by: the live demo anchor for a live row, else the row anchor.
const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);
const ANCHORS = ENIGMA_ATTACK_MAP.map((row) =>
  LIVE.has(row.demo) ? `demo-${row.id}` : `attack-${row.id}`,
);

// The bottom of the sticky header, in CSS pixels. A target must sit below it to be read.
async function headerBottom(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.querySelector(".site-header")?.getBoundingClientRect().bottom ??
      0,
  );
}

test("the Enigma page loads with its heading and no console or page error", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible({ timeout: 60_000 });
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

test("the Enigma page has no horizontal page scroll at 320 pixels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(ADDRESS);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow, "pixels of sideways page scroll").toBeLessThanOrEqual(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no serious or critical violation on the Enigma page in ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript((choice) => {
      localStorage.setItem("crypts-theme", choice);
    }, theme);
    await page.goto(ADDRESS);
    await expect(
      page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
    ).toBeVisible();
    await expect(
      page.locator('.hydration-gate[data-hydrated="false"]'),
    ).toHaveCount(0);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const blocking = results.violations
      .filter((violation) => BLOCKING.has(violation.impact ?? ""))
      .map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(" ")),
      }));
    expect(blocking).toEqual([]);
  });
}

test("each attack anchor of the Enigma page scrolls its target into view below the header", async ({
  page,
}) => {
  const failures: string[] = [];
  for (const anchor of ANCHORS) {
    await page.goto(`${ADDRESS}#${anchor}`);
    await page.waitForLoadState("load");
    const element = page.locator(`[id="${anchor}"]`);
    await expect(element, anchor).toHaveCount(1);
    // The page scrolls to the target after it hydrates, so wait for the target to sit below the header.
    let landed = false;
    for (let attempt = 0; attempt < 50 && !landed; attempt += 1) {
      const box = await element.boundingBox();
      const top = await headerBottom(page);
      const viewport = page.viewportSize()?.height ?? 800;
      landed =
        box !== null && box.y >= top - 1 && box.y < viewport && box.height > 0;
      if (!landed) await page.waitForTimeout(100);
    }
    if (!landed)
      failures.push(`${anchor}: target not in view below the header`);
  }
  expect(failures).toEqual([]);
});

test("the Enigma page says it claims no published full-machine test vector, in its About the checks note", async ({
  page,
}) => {
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  // The sentence sits in a closed note, so the note is opened first, as a learner would.
  await page
    .getByRole("button", { name: "About the checks", exact: true })
    .click();
  await expect(page.getByText(NO_PUBLISHED_CLAIM).first()).toBeVisible();
});

test("the staged search finds the practice settings, and the check says they match, with the settings hidden before", async ({
  page,
}) => {
  test.setTimeout(180_000);
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  // The practice settings are not in the page source before a match or a confirmed give-up.
  expect(await page.content()).not.toContain(
    ENIGMA_PRACTICE.hiddenSettingsForm,
  );
  await page
    .getByRole("button", { name: "Run the staged search", exact: true })
    .first()
    .click();
  // The search finishes, and then the check of the top settings is offered.
  await expect(
    page.getByRole("button", { name: CHECK_LABEL, exact: true }).first(),
  ).toBeEnabled({ timeout: 150_000 });
  await page
    .getByRole("button", { name: CHECK_LABEL, exact: true })
    .first()
    .click();
  await expect(page.getByText(CHECK_MATCH).first()).toBeVisible({
    timeout: 30_000,
  });
});

test("the share link of the Enigma page carries the ciphertext, and opens on a fresh page with it in the text field", async ({
  page,
}) => {
  // The copied link is captured by a stub in this page, so no other test sharing the clipboard can change it.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          (window as unknown as { __copied: string }).__copied = text;
        },
      },
    });
  });
  const typed = "ROUND TRIP TEXT";
  // The window letters the learner sets, so the settings differ from the working example in the window only.
  const settings = { ...ENIGMA_WORKING_SETTINGS, window: "ABC" };
  const ciphertext = enigmaEncrypt(typed, settings);
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  await page.locator("#text-input").fill(typed);
  await page.getByLabel("Window, left", { exact: true }).fill("A");
  await page.getByLabel("Window, middle", { exact: true }).fill("B");
  await page.getByLabel("Window, right", { exact: true }).fill("C");
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  const link = await page.evaluate(
    () => (window as unknown as { __copied: string }).__copied,
  );
  const match = /s1=(v1\.[^&]+)/.exec(link);
  expect(match, "a version 1 share link").not.toBeNull();
  const decoded = decodeShare(match?.[1] ?? "");
  expect(decoded.ok).toBe(true);
  if (!decoded.ok) return;
  expect(decoded.payload.a).toBe("enigma");
  expect(decoded.payload.i).toBe(ciphertext);
  // Leave the page first, so the fields are read from the link alone.
  await page.goto("about:blank");
  await page.goto(`${ADDRESS}#${match?.[1] ? `s1=${match[1]}` : ""}`);
  await expect(page.locator("#text-input")).toHaveValue(ciphertext, {
    timeout: 60_000,
  });
});
