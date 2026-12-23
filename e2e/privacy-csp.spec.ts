import { expect, test } from "@playwright/test";
import catalogue from "../app/catalogue/catalogue.json" with { type: "json" };
import { encodeShare } from "../app/share/codec";
import { buildVigenerePayload } from "../app/algorithms/vigenere/share";

// Requests and console output are recorded while the pages load and the inputs are edited.
// Data and blob URLs are local to the browser and are not network requests.
const LOCAL_SCHEMES = ["data:", "blob:"];

test("privacy: the pages make requests only to the base origin, even while text is typed", async ({
  page,
  baseURL,
}) => {
  const base = new URL(baseURL ?? "");
  const requestUrls: string[] = [];
  const consoleTexts: string[] = [];
  const pageErrors: string[] = [];

  page.on("request", (request) => requestUrls.push(request.url()));
  page.on("console", (message) => consoleTexts.push(message.text()));
  page.on("pageerror", (error) => pageErrors.push(error.message));

  await page.goto("");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("ciphers/vigenere");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vigenère cipher" }),
  ).toBeVisible();

  const plaintext = page.locator("#text-input");
  await plaintext.fill("ATTACK AT DAWN, RETYPED FOR THIS TEST");
  const key = page.locator("#key-input");
  await key.fill("LEMON");
  await expect(key).toHaveValue("LEMON");

  const offOrigin = requestUrls.filter((url) => {
    if (LOCAL_SCHEMES.some((scheme) => url.startsWith(scheme))) return false;
    return new URL(url).origin !== base.origin;
  });
  expect(offOrigin, "requests to other origins").toEqual([]);
  expect(requestUrls.length, "page loaded requests").toBeGreaterThan(0);

  const cspMessages = consoleTexts.filter((text) =>
    /Content Security Policy/i.test(text),
  );
  expect(cspMessages, "CSP console messages").toEqual([]);
  expect(pageErrors, "uncaught page errors").toEqual([]);
});

test("CSP: every catalogue page loads with no policy violation or page error", async ({
  page,
}) => {
  const slugs = catalogue.map((entry) => entry.slug);
  const problems: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) {
      problems.push(message.text());
    }
  });
  page.on("pageerror", (error) => problems.push(error.message));

  for (const slug of slugs) {
    await page.goto(`ciphers/${slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
  expect(problems).toEqual([]);
});

test("CSP: the example select, the speed list and the dialogs open without policy violations", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) {
      problems.push(message.text());
    }
  });
  page.on("pageerror", (error) => problems.push(error.message));

  await page.goto("ciphers/vigenere");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vigenère cipher" }),
  ).toBeVisible();

  await page.getByRole("combobox", { name: "Speed" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("combobox", { name: "Example" }).click();
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.getByRole("button", { name: "Keyboard keys" }).click();
  await expect(
    page.getByRole("dialog", { name: "Keyboard keys" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await page.locator("#key-input").fill("LEMON");
  await page.getByRole("button", { name: "Reset to example" }).click();
  await expect(
    page.getByRole("dialog", { name: "Replace input" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  expect(problems).toEqual([]);
});

// The Vigenere share link (SITE-04). The link is built from the same payload the page would copy.
const VIGENERE_TEXT = "ATTACK AT DAWN, RETYPED FOR THIS TEST";
const VIGENERE_KEY = "LEMON";

function vigenereFragment(): string {
  const built = encodeShare(
    buildVigenerePayload({
      mode: "encrypt",
      stepId: "enc/c3",
      text: VIGENERE_TEXT,
      key: VIGENERE_KEY,
    }),
  );
  if (!built.ok)
    throw new Error(`the test link should encode: ${built.reason}`);
  return built.fragment;
}

test("privacy: opening and copying a Vigenere link sends no request that carries the payload or the key", async ({
  page,
  baseURL,
}) => {
  const base = new URL(baseURL ?? "");
  const fragment = vigenereFragment();
  const requestUrls: string[] = [];
  const consoleTexts: string[] = [];
  const pageErrors: string[] = [];
  page.on("request", (request) => requestUrls.push(request.url()));
  page.on("console", (message) => consoleTexts.push(message.text()));
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`ciphers/vigenere#s1=${fragment}`);
  await expect(page.locator("#text-input")).toHaveValue(VIGENERE_TEXT);
  await expect(page.locator("#key-input")).toHaveValue(VIGENERE_KEY);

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
    (url) => url.includes(fragment) || url.includes(VIGENERE_KEY),
  );
  expect(carrying, "requests that carry the payload or the key").toEqual([]);

  // Nothing from the payload is stored: no key or value in either storage, and no payload in the title.
  const stored = await page.evaluate(() => {
    const values: string[] = [];
    for (const storage of [
      globalThis.localStorage,
      globalThis.sessionStorage,
    ]) {
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index) ?? "";
        values.push(key, storage.getItem(key) ?? "");
      }
    }
    return { values, title: document.title };
  });
  const storedCarrying = stored.values.filter(
    (value) => value.includes(fragment) || value.includes(VIGENERE_KEY),
  );
  expect(storedCarrying, "storage entries with the payload or the key").toEqual(
    [],
  );
  expect(stored.title, "page title").not.toContain(VIGENERE_KEY);
  const leaked = consoleTexts.filter(
    (text) => text.includes(fragment) || text.includes(VIGENERE_TEXT),
  );
  expect(leaked, "console output with the payload").toEqual([]);
  expect(pageErrors, "uncaught page errors").toEqual([]);
});

// The share controls must fit the viewport at every width the site is checked at. Nothing may
// scroll sideways and the Copy link control and its text must stay inside the viewport.
for (const width of [320, 375, 768, 1024, 1280]) {
  test(`layout: the Vigenere Copy link fits at ${width} px without sideways scroll`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("ciphers/vigenere");
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    const measured = await page.evaluate(() => {
      const button = [...document.querySelectorAll("button")].find(
        (candidate) => candidate.textContent?.trim() === "Copy link",
      );
      const warning = document.querySelector(".copy-link__warning");
      const rect = button?.getBoundingClientRect();
      const warningRect = warning?.getBoundingClientRect();
      return {
        scrollsSideways:
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth,
        buttonInside:
          rect !== undefined &&
          rect.left >= 0 &&
          rect.right <= window.innerWidth,
        warningInside:
          warningRect !== undefined &&
          warningRect.left >= 0 &&
          warningRect.right <= window.innerWidth,
      };
    });
    expect(measured.scrollsSideways, "sideways scroll").toBe(false);
    expect(measured.buttonInside, "Copy link inside the viewport").toBe(true);
    expect(measured.warningInside, "warning inside the viewport").toBe(true);
  });
}
