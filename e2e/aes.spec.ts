import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { AES_DEFAULT_EXAMPLE } from "../app/algorithms/aes/examples";
import { buildAesPayload } from "../app/algorithms/aes/share";
import { encodeShare } from "../app/share/codec";
import {
  SHARE_PARAM,
  writeFragmentParams,
} from "../app/share/useFragmentState";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const AUDIT_PATH = fileURLToPath(
  new URL(
    "../.planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md",
    import.meta.url,
  ),
);
const LOCAL_SCHEMES = ["data:", "blob:"];
const BLOCKING = new Set(["serious", "critical"]);
const KEY_HEX = AES_DEFAULT_EXAMPLE.keyHex;
const BLOCK_HEX = AES_DEFAULT_EXAMPLE.plaintextHex;
const KEY_256 = "00".repeat(32);

// The four lines of the attack's finished result, as the page writes them.
const FINISHED_LINE =
  /^The attack used 513 chosen plaintexts and took .+ in this browser\.$/;
const KEY_MATCH_LINE = "Recovered the cipher key. It matches the key you used.";

// The cipher player's transport is the first of the two on the page (the key schedule has its own).
function cipherTransport(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true }).first();
}

// The bytes of one state grid, read in index order as two hex digits each.
async function gridBytes(grid: Locator): Promise<string> {
  return grid.evaluate((node) => {
    const cells = [...node.querySelectorAll<HTMLElement>("[data-index]")];
    cells.sort((a, b) => Number(a.dataset.index) - Number(b.dataset.index));
    return cells
      .map((cell) =>
        (cell.querySelector(".state-grid__value")?.textContent ?? "").trim(),
      )
      .join("");
  });
}

async function runAttack(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Run attack", exact: true }).click();
}

// Test one: the default example is Appendix B and it encrypts to the published ciphertext.
test("Test one, default example encrypts Appendix B to the published ciphertext", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-plaintext")).toHaveValue(/^32 43 f6 a8/);
  await expect(page.locator("#aes-key")).toHaveValue(/^2b 7e 15 16/);
  await expect(
    page.getByText("FIPS 197 Appendix B, AES-128 (default)").first(),
  ).toBeVisible();
  await cipherTransport(page, "Go to end").click();
  const output = page
    .locator('[aria-label^="State after AddRoundKey, round 10"]')
    .first();
  await expect(output).toBeVisible();
  expect(await gridBytes(output)).toBe(AES_DEFAULT_EXAMPLE.ciphertextHex);
});

// Test two: the last step names the last round, and the counter reads the operation count.
test("Test two, header at the last step", async ({ page }) => {
  await page.goto("ciphers/aes");
  await cipherTransport(page, "Go to end").click();
  await expect(
    page.getByText("Encrypt, round 10 of 10, AddRoundKey").first(),
  ).toBeVisible();
});

test("Test two, counter at the last step", async ({ page }) => {
  await page.goto("ciphers/aes");
  await cipherTransport(page, "Go to end").click();
  await expect(page.getByText("Step 40 of 40").first()).toBeVisible();
});

// Test three: the live attack finishes with the recovered key, and the learner can step its stages.
test("Test three, finished line", async ({ page }) => {
  await page.goto("ciphers/aes");
  await runAttack(page);
  await expect(page.getByText(FINISHED_LINE)).toBeVisible({ timeout: 60_000 });
});

test("Test three, the recovered key matches the page key and the four stages can be stepped", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await runAttack(page);
  await expect(page.getByText(FINISHED_LINE)).toBeVisible({ timeout: 60_000 });
  await expect(page.getByText(KEY_MATCH_LINE)).toBeVisible();

  const stages = page.locator(".aes-attacks__stages");
  const titles = [
    "Stages of the run, 1 of 4: Before any set",
    "Stages of the run, 2 of 4: After set 1",
    "Stages of the run, 3 of 4: After set 2",
    "Stages of the run, 4 of 4: The check block",
  ];
  await expect(stages.getByRole("heading", { name: titles[0] })).toBeVisible();
  for (const title of titles.slice(1)) {
    await stages.getByRole("button", { name: "Next", exact: true }).click();
    await expect(stages.getByRole("heading", { name: title })).toBeVisible();
  }
  await expect(
    stages.getByRole("button", { name: "Next", exact: true }),
  ).toBeDisabled();
  for (const title of [...titles].reverse().slice(1)) {
    await stages.getByRole("button", { name: "Back", exact: true }).click();
    await expect(stages.getByRole("heading", { name: title })).toBeVisible();
  }
});

// Test four: a link this version cannot read leaves the learner on the example, with the banner.
test("Test four, unknown-version link shows the banner and the Appendix B example", async ({
  page,
}) => {
  await page.goto("ciphers/aes#s1=v9.abc");
  await expect(page.locator(".bad-link-banner")).toBeVisible();
  await expect(page.locator(".bad-link-banner")).toContainText(
    "a version of this page that cannot read it",
  );
  await expect(page.locator("#aes-key")).toHaveValue(/^2b 7e 15 16/);
});

// Test five: the mount audit. The test reads the audit file itself, so a row cannot drift from it.
// Text is compared after normalising spacing, line wraps, quote marks and superscript markers.
interface AuditRow {
  id: string;
  element: string;
  shownWhen: string;
  visibleText: string;
  proving: string;
}

function normalise(text: string): string {
  return text
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\u00A0/g, " ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\^/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function readAesAuditRows(): AuditRow[] {
  const rows: AuditRow[] = [];
  for (const line of readFileSync(AUDIT_PATH, "utf8").split("\n")) {
    if (!/^\| AES-\d+ \|/.test(line)) continue;
    const cells = line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());
    if (cells.length !== 7) {
      throw new Error(
        `an audit row has ${cells.length} cells, expected 7: ${line.slice(0, 40)}`,
      );
    }
    rows.push({
      id: cells[0] ?? "",
      element: cells[1] ?? "",
      shownWhen: cells[2] ?? "",
      visibleText: cells[3] ?? "",
      proving: cells[6] ?? "",
    });
  }
  return rows;
}

// A row written as accessible name "<name>" names an aria-label, not visible text. Test five checks
// that an element carries exactly that aria-label.
const ACCESSIBLE_NAME = /^accessible name "(.+)"$/;

// A row passes only if its text equals the whole text of one visible element, or is a complete sentence
// inside one. A sentence inside an element must start after the element's start or after ". ", and end
// at the element's end or before a space. A row that is not a sentence has to match a whole element.
function matchesWhole(row: string, elements: readonly string[]): boolean {
  return elements.some((text) => {
    if (text === row) return true;
    if (!/[.!?]$/.test(row)) return false;
    let from = 0;
    for (;;) {
      const at = text.indexOf(row, from);
      if (at < 0) return false;
      const end = at + row.length;
      const startsSentence = at === 0 || /[.!?] $/.test(text.slice(0, at));
      const endsSentence = end === text.length || text[end] === " ";
      if (startsSentence && endsSentence) return true;
      from = at + 1;
    }
  });
}

test("Test five, mount audit: every AES row shown at load with visible text is on the built page", async ({
  page,
}) => {
  const rows = readAesAuditRows();
  const checked = rows.filter(
    (row) =>
      row.shownWhen === "load" && !row.visibleText.startsWith("not text"),
  );
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-plaintext")).toBeVisible();
  // The leak sample and the share link are computed after the first paint. Their text is part of load.
  await expect(page.getByText("Uniform, 0.39% per value").first()).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText(/^Link length: /).first()).toBeVisible();
  // The text of each rendered element on its own, and every aria-label, as the page has them now.
  const elements = (
    await page.evaluate(() =>
      Array.from(document.body.querySelectorAll("*"))
        .filter(
          (element): element is HTMLElement =>
            element instanceof HTMLElement &&
            element.checkVisibility({ visibilityProperty: true }),
        )
        .map((element) => element.innerText),
    )
  ).map(normalise);
  const labels = await page.evaluate(() =>
    Array.from(document.querySelectorAll("[aria-label]")).map(
      (element) => element.getAttribute("aria-label") ?? "",
    ),
  );
  const missing = checked
    .filter((row) => {
      const named = ACCESSIBLE_NAME.exec(row.visibleText);
      if (named) return !labels.includes(named[1] ?? "");
      return !matchesWhole(normalise(row.visibleText), elements);
    })
    .map((row) => `${row.id}: ${row.visibleText}`);
  console.log(
    `MOUNT AUDIT: ${rows.length} AES rows, ${checked.length} checked on the page at load, ${rows.length - checked.length} covered by their named test, ${missing.length} not found`,
  );
  expect(checked.length).toBeGreaterThan(0);
  expect(missing).toEqual([]);
});

test("Test five, every AES audit row has its cells filled and names a proving test", async () => {
  const rows = readAesAuditRows();
  expect(rows.length).toBeGreaterThan(0);
  const incomplete = rows
    .filter(
      (row) =>
        row.element === "" ||
        row.shownWhen === "" ||
        row.visibleText === "" ||
        row.proving === "",
    )
    .map((row) => row.id);
  expect(incomplete).toEqual([]);
});

// The Copy link and shared-state checks (SITE-04). They are the AES block recorded in the 02-21 summary.
function aesFragment(options: {
  stepId?: string;
  keySize?: 128 | 192 | 256;
  keyHex?: string;
  plaintextHex?: string;
  sectionId?: string | null;
}): string {
  const built = encodeShare(
    buildAesPayload({
      mode: "encrypt",
      stepId: options.stepId ?? "enc/start",
      inputText: options.plaintextHex ?? BLOCK_HEX,
      inputFormat: "hex",
      keySize: options.keySize ?? 128,
      keyHex: options.keyHex ?? KEY_HEX,
      sectionId: options.sectionId ?? null,
    }),
  );
  if (!built.ok) throw new Error(`the link should encode: ${built.reason}`);
  return built.fragment;
}

async function pasteLink(page: Page, fragment: string) {
  await page.evaluate((value) => {
    window.location.hash = `s1=${value}`;
  }, fragment);
}

async function bannerInView(page: Page): Promise<boolean> {
  return page.evaluate(() => {
    const banner = document.querySelector(".bad-link-banner");
    if (!(banner instanceof HTMLElement)) return false;
    const rect = banner.getBoundingClientRect();
    const stickyBottom = Math.max(
      0,
      ...[...document.querySelectorAll(".site-header, .section-nav")].map(
        (element) => element.getBoundingClientRect().bottom,
      ),
    );
    return rect.top >= stickyBottom && rect.bottom <= window.innerHeight;
  });
}

test("privacy: opening and copying an AES link sends no request with the payload or the key", async ({
  page,
  baseURL,
}) => {
  const base = new URL(baseURL ?? "");
  // A key other than the example's, so the wait below only passes once the shared link has been restored.
  const fragment = aesFragment({ keySize: 256, keyHex: KEY_256 });
  const requestUrls: string[] = [];
  page.on("request", (request) => requestUrls.push(request.url()));
  await page.goto(
    `ciphers/aes#${writeFragmentParams(new Map([[SHARE_PARAM, fragment]]))}`,
  );
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  // Some browsers refuse clipboard writes until the page is allowed to. The refused case has its own ui tests.
  await page.context().grantPermissions(["clipboard-write"]);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const offOrigin = requestUrls.filter((url) => {
    if (LOCAL_SCHEMES.some((scheme) => url.startsWith(scheme))) return false;
    return new URL(url).origin !== base.origin;
  });
  expect(offOrigin, "requests to other origins").toEqual([]);
  const carrying = requestUrls.filter(
    (url) => url.includes(fragment) || url.includes(KEY_256),
  );
  expect(carrying, "requests with the payload or key hex").toEqual([]);
});

test("section navigation keeps the share state in the address", async ({
  page,
}) => {
  // A key other than the example's, so the test waits for the restore to finish before it clicks.
  const fragment = aesFragment({
    keySize: 256,
    keyHex: KEY_256,
    sectionId: "how-it-works",
  });
  await page.goto(`ciphers/aes#how-it-works&s1=${fragment}`);
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  await page.getByRole("button", { name: "How it breaks" }).click();
  await expect(
    page.getByRole("button", { name: "How it breaks" }),
  ).toHaveAttribute("aria-current", "true");
  expect(new URL(page.url()).hash).toContain(`s1=${fragment}`);
});

for (const width of [320, 375, 768, 1024, 1280]) {
  test(`layout: AES share controls fit at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("ciphers/aes");
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    const measured = await page.evaluate(() => {
      const button = [...document.querySelectorAll("button")].find(
        (candidate) => candidate.textContent?.trim() === "Copy link",
      );
      const rect = button?.getBoundingClientRect();
      return {
        sideways:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
        inside:
          rect !== undefined &&
          rect.left >= 0 &&
          rect.right <= window.innerWidth,
      };
    });
    expect(measured.sideways).toBe(false);
    expect(measured.inside).toBe(true);
  });
}

for (const [width, height] of [
  [1280, 800],
  [320, 640],
] as const) {
  test(`banner: a bad link's banner is in view below the sticky header at ${width} x ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("ciphers/aes#s1=v9.abc");
    await expect(page.locator(".bad-link-banner")).toBeVisible();
    await expect.poll(() => bannerInView(page)).toBe(true);
  });
}

test("hashchange: a link pasted into the open tab restores its key", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-key")).toBeVisible();
  await pasteLink(page, aesFragment({ keySize: 256, keyHex: KEY_256 }));
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
});

test("hashchange: a second and a bad link in the same tab each take effect", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-key")).toBeVisible();
  await pasteLink(page, aesFragment({ keySize: 256, keyHex: KEY_256 }));
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  await pasteLink(page, aesFragment({ stepId: "enc/r1/sub/b5" }));
  await expect(page.locator("#aes-key")).toHaveValue(/2b 7e 15 16/);
  await pasteLink(page, "v9.abc");
  await expect(page.locator(".bad-link-banner")).toBeVisible();
});

test("back and forward: each link in the tab's history is restored", async ({
  page,
}) => {
  await page.goto(
    `ciphers/aes#s1=${aesFragment({ keySize: 256, keyHex: KEY_256 })}`,
  );
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  await pasteLink(page, aesFragment({ keySize: 192, keyHex: "11".repeat(24) }));
  await expect(page.locator("#aes-key")).toHaveValue(/^11 11 11 11/);
  await page.goBack();
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  await page.goForward();
  await expect(page.locator("#aes-key")).toHaveValue(/^11 11 11 11/);
});

test("router navigation: a new link on the same route restores its key", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-key")).toBeVisible();
  const fragment = aesFragment({ keySize: 256, keyHex: KEY_256 });
  // The app's router reacts to popstate with the new URL, as it does for a Link to the same route.
  await page.evaluate((value) => {
    history.pushState(null, "", `${location.pathname}#s1=${value}`);
    dispatchEvent(new PopStateEvent("popstate", { state: null }));
  }, fragment);
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
});

test("a plain section hash still scrolls to its section and keeps the state", async ({
  page,
}) => {
  await page.goto(
    `ciphers/aes#s1=${aesFragment({ keySize: 256, keyHex: KEY_256 })}`,
  );
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  await page.evaluate(() => {
    window.location.hash = "how-it-works";
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const section = document.getElementById("how-it-works");
        return section === null ? 1e9 : section.getBoundingClientRect().top;
      }),
    )
    .toBeLessThan(200);
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
});

test("an edit drops s1 and a later hash change does not restore the old link", async ({
  page,
}) => {
  await page.goto(
    `ciphers/aes#s1=${aesFragment({ keySize: 256, keyHex: KEY_256 })}`,
  );
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);
  const typedHex = "00112233445566778899aabbccddeeff";
  await page.locator("#aes-plaintext").fill(typedHex);
  await expect
    .poll(() => page.evaluate(() => window.location.hash))
    .not.toContain("s1=");
  const typed = await page.locator("#aes-plaintext").inputValue();
  expect(typed.replace(/\s/g, "")).toBe(typedHex);

  // A real hash change after the edit: a section hash. The page scrolls to the section, keeps the learner's
  // text and key, and does not put back the link it dropped (the old link has the example's plaintext).
  await page.evaluate(() => {
    window.location.hash = "how-it-works";
  });
  await expect
    .poll(() => page.evaluate(() => window.location.hash))
    .toBe("#how-it-works");
  await expect
    .poll(() =>
      page.evaluate(() => {
        const section = document.getElementById("how-it-works");
        return section === null ? 1e9 : section.getBoundingClientRect().top;
      }),
    )
    .toBeLessThan(200);
  await expect(page.locator("#aes-plaintext")).toHaveValue(typed);
  await expect(page.locator("#aes-key")).toHaveValue(/^00 00 00 00/);

  // A new good link replaces the typed text, as designed.
  await pasteLink(page, aesFragment({}));
  await expect(page.locator("#aes-plaintext")).toHaveValue(BLOCK_HEX);
  await expect(page.locator("#aes-key")).toHaveValue(/^2b 7e 15 16/);
});

// Console, storage and title: the key and the text never leave the page through them.
test("privacy: the key and the text reach no console output, storage or page title", async ({
  page,
}) => {
  const KEY = "13579bdf02468ace13579bdf02468ace";
  const TEXT = "a1b2c3d4e5f60718293a4b5c6d7e8f90";
  const spaced = (hex: string) => hex.match(/../g)?.join(" ") ?? hex;
  const fragment = aesFragment({
    keyHex: KEY,
    keySize: 128,
    plaintextHex: TEXT,
  });
  const consoleTexts: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => consoleTexts.push(message.text()));
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto(`ciphers/aes#s1=${fragment}`);
  await expect(page.locator("#aes-key")).toHaveValue(
    new RegExp(`^${spaced(KEY).slice(0, 11)}`),
  );
  await expect(page.locator("#aes-plaintext")).toHaveValue(TEXT);
  // Some browsers refuse clipboard writes until the page is allowed to. The refused case has its own ui tests.
  await page.context().grantPermissions(["clipboard-write"]);
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  await cipherTransport(page, "Go to end").click();
  await runAttack(page);
  await expect(page.getByText(FINISHED_LINE)).toBeVisible({ timeout: 60_000 });

  const secrets = [KEY, spaced(KEY), TEXT, spaced(TEXT), fragment];
  const storage = await page.evaluate(() => {
    const read = (store: Storage): [string, string | null][] => {
      const entries: [string, string | null][] = [];
      for (let i = 0; i < store.length; i += 1) {
        const key = store.key(i) ?? "";
        entries.push([key, store.getItem(key)]);
      }
      return entries;
    };
    return JSON.stringify({
      local: read(localStorage),
      session: read(sessionStorage),
    });
  });
  const title = await page.title();
  for (const secret of secrets) {
    expect(
      consoleTexts.filter((text) => text.includes(secret)),
      "console output",
    ).toEqual([]);
    expect(storage.includes(secret), "localStorage or sessionStorage").toBe(
      false,
    );
    expect(title.includes(secret), "page title").toBe(false);
  }
  expect(pageErrors, "uncaught page errors").toEqual([]);
});

// Accessibility: the blocking axe rules, in light and dark, at load, with a byte pinned, and with the attack finished.
async function blockingViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  return results.violations
    .filter((violation) => BLOCKING.has(violation.impact ?? ""))
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")),
    }));
}

for (const theme of ["light", "dark"] as const) {
  test.describe(`axe on AES in ${theme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript((choice) => {
        localStorage.setItem("crypts-theme", choice);
      }, theme);
    });

    test("PAGE-07: axe finds no serious or critical violation on AES at load", async ({
      page,
    }) => {
      await page.goto("ciphers/aes");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await blockingViolations(page)).toEqual([]);
    });

    test("PAGE-07: axe finds no serious or critical violation on AES with byte 9 pinned", async ({
      page,
    }) => {
      await page.goto("ciphers/aes");
      await expect(page.locator("#aes-plaintext")).toBeVisible();
      for (let i = 0; i < 4; i += 1) {
        await cipherTransport(page, "Step forward").click();
      }
      await page
        .locator('[aria-label^="State after MixColumns"] [data-index="9"]')
        .first()
        .click();
      await expect(
        page
          .locator(
            '[aria-label^="State after MixColumns"] [data-pinned="true"]',
          )
          .first(),
      ).toBeVisible();
      expect(await blockingViolations(page)).toEqual([]);
    });

    test("PAGE-07: axe finds no serious or critical violation on AES with the attack finished", async ({
      page,
    }) => {
      await page.goto("ciphers/aes");
      await runAttack(page);
      await expect(page.getByText(FINISHED_LINE)).toBeVisible({
        timeout: 60_000,
      });
      expect(await blockingViolations(page)).toEqual([]);
    });
  });
}

// Real pointer: hovering byte 9 in MixColumns lights exactly its four source bytes.
test("pointer: hovering byte 9 in MixColumns lights exactly its four source bytes", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-plaintext")).toBeVisible();
  for (let i = 0; i < 4; i += 1) {
    await cipherTransport(page, "Step forward").click();
  }
  await expect(
    page.getByText("Encrypt, round 1 of 10, MixColumns").first(),
  ).toBeVisible();
  await page
    .locator('[aria-label^="State after MixColumns"] [data-index="9"]')
    .first()
    .hover();
  const lit = await page
    .locator(
      '[aria-label^="State before MixColumns"] [data-could-affect="true"]',
    )
    .evaluateAll((cells) =>
      cells
        .map((cell) => Number(cell.getAttribute("data-index")))
        .sort((a, b) => a - b),
    );
  expect(lit).toEqual([8, 9, 10, 11]);
});

// Touch: on a touch screen, tapping byte 9 pins it, and Escape clears the pin.
test.describe("touch", () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });

  test("pointer: tapping byte 9 in MixColumns pins it on a touch screen", async ({
    page,
  }) => {
    await page.goto("ciphers/aes");
    await expect(page.locator("#aes-plaintext")).toBeVisible();
    for (let i = 0; i < 4; i += 1) {
      await cipherTransport(page, "Step forward").click();
    }
    const cell = page
      .locator('[aria-label^="State after MixColumns"] [data-index="9"]')
      .first();
    await cell.tap();
    await expect(cell).toHaveAttribute("data-pinned", "true");
    const pinned = await page
      .locator(
        '[aria-label^="State before MixColumns"] [data-could-affect="true"]',
      )
      .evaluateAll((cells) => cells.length);
    expect(pinned).toBe(4);
    await page.keyboard.press("Escape");
    await expect(cell).toHaveAttribute("data-pinned", "false");
  });
});

// Review W-9: Decrypt, the last step of each key size, the keyboard jump of one round, and the Decrypt line
// in the views below the player.
const DECRYPT_ANALYSIS_LINE =
  "Shown for encrypting the plaintext, not for the decryption above.";

function modeButton(page: Page, name: "Encrypt" | "Decrypt"): Locator {
  return page.getByRole("button", { name, exact: true }).first();
}

test("Decrypt of the Appendix B ciphertext gives the published plaintext", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await modeButton(page, "Decrypt").click();
  await expect(page.locator("#aes-plaintext")).toHaveValue(/^39 25 84 1d/);
  await cipherTransport(page, "Go to end").click();
  await expect(
    page.getByText("Decrypt, round 0 of 10, AddRoundKey").first(),
  ).toBeVisible();
  const output = page
    .locator('[aria-label^="State after AddRoundKey, round 0"]')
    .first();
  await expect(output).toBeVisible();
  expect(await gridBytes(output)).toBe(AES_DEFAULT_EXAMPLE.plaintextHex);
  await expect(
    page.getByText("Matches the published result.", { exact: false }).first(),
  ).toBeVisible();
});

for (const [size, label, nr] of [
  [192, "AES-192, 12 rounds", 12],
  [256, "AES-256, 14 rounds", 14],
] as const) {
  test(`the last step of AES-${size} is round ${nr} of ${nr} in Encrypt, and round 0 in Decrypt`, async ({
    page,
  }) => {
    await page.goto("ciphers/aes");
    await page.getByRole("combobox", { name: "Key size" }).click();
    await page.getByRole("option", { name: label }).click();
    await cipherTransport(page, "Go to end").click();
    await expect(
      page.getByText(`Encrypt, round ${nr} of ${nr}, AddRoundKey`).first(),
    ).toBeVisible();

    await modeButton(page, "Decrypt").click();
    await cipherTransport(page, "Go to end").click();
    await expect(
      page.getByText(`Decrypt, round 0 of ${nr}, AddRoundKey`).first(),
    ).toBeVisible();
  });
}

test("Shift with the Right arrow from a focused transport button moves one round", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  // The transport is disabled until the page has hydrated, and a disabled button cannot take focus.
  await expect(cipherTransport(page, "Step forward")).toBeEnabled();
  await cipherTransport(page, "Step forward").focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(
    page.getByText("Encrypt, round 1 of 10, SubBytes").first(),
  ).toBeVisible();
});

test("in Decrypt the three views below the player carry the plain line", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await modeButton(page, "Decrypt").click();
  await expect(page.getByText(DECRYPT_ANALYSIS_LINE)).toHaveCount(2);
  await page
    .getByRole("button", { name: "Why the sums balance", exact: true })
    .click();
  await expect(page.getByText(DECRYPT_ANALYSIS_LINE)).toHaveCount(3);
  await modeButton(page, "Encrypt").click();
  await expect(page.getByText(DECRYPT_ANALYSIS_LINE)).toHaveCount(0);
});
