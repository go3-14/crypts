import { expect, test, type Page, type Request } from "@playwright/test";
import { ANALYSIS_EXAMPLE } from "../app/algorithms/vigenere/examples";

// The Open in the lab hand-off on the built site (decision D, Choice C50). The text goes in router state,
// so it must never reach the address, a request, localStorage or sessionStorage. The marker is a
// recognisable text typed into Decrypt mode, where the typed text is the text that travels.

const MARKER = "PRIVACYMARKERTEXTXQZ";

// Records every request the page makes, with its URL and body, from before the first navigation.
function recordRequests(page: Page): string[] {
  const seen: string[] = [];
  const note = (request: Request) => {
    seen.push(request.url());
    const body = request.postData();
    if (body !== null) seen.push(body);
  };
  page.on("request", note);
  return seen;
}

// Every value held in localStorage and sessionStorage, keys included.
async function storageText(page: Page): Promise<string> {
  return page.evaluate(() => {
    const parts: string[] = [];
    for (const store of [window.localStorage, window.sessionStorage]) {
      for (let i = 0; i < store.length; i++) {
        const key = store.key(i) ?? "";
        parts.push(key, store.getItem(key) ?? "");
      }
    }
    return parts.join("\n");
  });
}

function labText(page: Page) {
  return page.locator("#lab-text");
}

test("privacy: the typed text never reaches the address, a request or storage, and the lab shows it", async ({
  page,
}, testInfo) => {
  const requests = recordRequests(page);
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("ciphers/caesar");
  await expect(
    page.getByRole("heading", { level: 1, name: "Caesar cipher" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Decrypt", exact: true }).click();
  await page.locator("#text-input").fill(MARKER);
  await expect(page.locator("#text-input")).toHaveValue(MARKER);

  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .click();
  await expect(labText(page)).toHaveValue(MARKER);
  await expect(
    page.getByText("Ciphertext from the Caesar cipher page"),
  ).toBeVisible();

  const address = new URL(page.url());
  expect(address.pathname.endsWith("/lab")).toBe(true);
  expect(address.search).toBe("");
  expect(address.hash).toBe("");
  expect(page.url()).not.toContain(MARKER);

  // Where the router keeps the state, reported for the record: the browser's history entry, not storage.
  const historyState = await page.evaluate(() =>
    JSON.stringify(window.history.state),
  );
  testInfo.annotations.push({
    type: "router-state",
    description: historyState,
  });

  expect(requests.some((item) => item.includes(MARKER))).toBe(false);
  expect(await storageText(page)).not.toContain(MARKER);
  expect(pageErrors).toEqual([]);
});

test("reload in the same tab keeps the carried text and its page name", async ({
  page,
}) => {
  await page.goto("ciphers/atbash");
  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .first()
    .click();
  await expect(
    page.getByText("Ciphertext from the Atbash cipher page"),
  ).toBeVisible();
  const carried = await labText(page).inputValue();
  expect(carried.length).toBeGreaterThan(0);

  await page.reload();
  await expect(labText(page)).toHaveValue(carried);
  await expect(
    page.getByText("Ciphertext from the Atbash cipher page"),
  ).toBeVisible();
  expect(new URL(page.url()).search).toBe("");
});

test("a new tab or a shared address opens the lab example, with no text from the other tab", async ({
  context,
  page,
}) => {
  await page.goto("ciphers/caesar");
  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .click();
  await expect(
    page.getByText("Ciphertext from the Caesar cipher page"),
  ).toBeVisible();
  const carried = await labText(page).inputValue();

  // A new tab has no history state, so the lab shows its working example and no label naming a page.
  const fresh = await context.newPage();
  await fresh.goto("lab");
  await expect(labText(fresh)).toHaveValue(ANALYSIS_EXAMPLE.ciphertext);
  await expect(
    fresh.getByText("Text to analyse", { exact: true }),
  ).toBeVisible();
  await expect(
    fresh.getByText("Ciphertext from the Caesar cipher page"),
  ).toHaveCount(0);
  expect(await labText(fresh).inputValue()).not.toBe(carried);
  await fresh.close();
});

test("each classical page carries its output to the lab and names itself", async ({
  page,
}) => {
  const pages: [string, string][] = [
    ["ciphers/caesar", "Caesar cipher"],
    ["ciphers/affine", "Affine cipher"],
    ["ciphers/atbash", "Atbash cipher"],
    ["ciphers/vigenere", "Vigenère cipher"],
    ["ciphers/substitution", "Simple substitution cipher"],
    ["ciphers/autokey", "Autokey cipher"],
    ["ciphers/hill", "Hill cipher"],
    ["ciphers/playfair", "Playfair cipher"],
    ["ciphers/enigma", "Enigma machine"],
    ["ciphers/rail-fence", "Rail fence cipher"],
    ["ciphers/columnar-transposition", "Columnar transposition"],
  ];
  for (const [route, name] of pages) {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page
      .getByRole("button", { name: "Open in the lab", exact: true })
      .first()
      .click();
    await expect(
      page.getByText(`Ciphertext from the ${name} page`),
    ).toBeVisible();
    await expect(labText(page)).not.toHaveValue("");
  }
});

test("with empty text the hand-off is disabled and says why", async ({
  page,
}) => {
  await page.goto("ciphers/caesar");
  await page.locator("#text-input").fill("");
  await expect(
    page.getByRole("button", { name: "Open in the lab", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText("Enter some text first. Then the lab can open it."),
  ).toBeVisible();
});

test("the Atbash break section has its own Open in the lab button", async ({
  page,
}) => {
  await page.goto("ciphers/atbash");
  const buttons = page.getByRole("button", {
    name: "Open in the lab",
    exact: true,
  });
  await expect(buttons).toHaveCount(2);
  await buttons.nth(1).click();
  await expect(
    page.getByText("Ciphertext from the Atbash cipher page"),
  ).toBeVisible();
});

test("the Open in the lab row fits a 360 pixel phone without horizontal scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("ciphers/caesar");
  await expect(
    page.getByRole("button", { name: "Open in the lab", exact: true }),
  ).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(360);
});

test("handed-over text comes back on reload, but not after the learner clears it", async ({
  page,
}) => {
  await page.goto("ciphers/caesar");
  await page.getByRole("button", { name: "Open in the lab" }).first().click();
  const box = page.locator(".lab-input textarea");
  await expect(box).toHaveValue(/^Lw lv d wuxwk/);
  await page.reload();
  await expect(box).toHaveValue(/^Lw lv d wuxwk/);
  await page.getByRole("button", { name: "Clear the text" }).click();
  await page.getByRole("button", { name: "Clear text", exact: true }).click();
  await expect(box).toHaveValue("");
  await page.reload();
  await expect(box).not.toHaveValue("");
  await expect(box).not.toHaveValue(/^Lw lv d wuxwk/);
  await expect(page).toHaveURL(/\/crypts\/lab$/);
});
