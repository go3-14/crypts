import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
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

// The lab and the four new classical pages, each given a distinctive text and key and run through every control
// that starts a worker, loads a file or copies a link (Copy link, Open in the lab, the search and the practice
// check). Nothing the learner typed may reach a request, the address or storage. The copied link is read from the
// clipboard stub, so the fragment itself is the value checked against each request.
const PRIVACY_TEXT = "PRIVACYMARKERTEXTXQZ";
const PRIVACY_KEY = "BDFHJLNPRTVXZACEGIKMOQSUWY";

// Records every request URL and body, and the console and page errors, from before the first navigation.
function watchPrivacy(page: Page) {
  const requests: string[] = [];
  const problems: string[] = [];
  page.on("request", (request) => {
    requests.push(request.url());
    const body = request.postData();
    if (body !== null) requests.push(body);
  });
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  return { requests, problems };
}

// Every value in localStorage and sessionStorage, keys included, and the page title.
async function storedAndTitle(page: Page): Promise<string> {
  return page.evaluate(() => {
    const parts: string[] = [document.title];
    for (const store of [window.localStorage, window.sessionStorage]) {
      for (let index = 0; index < store.length; index++) {
        const key = store.key(index) ?? "";
        parts.push(key, store.getItem(key) ?? "");
      }
    }
    return parts.join("\n");
  });
}

// Stubs the clipboard so the copied link is kept in the page, not on the system clipboard.
async function stubClipboard(page: Page) {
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
}

async function copiedLink(page: Page): Promise<string> {
  return page.evaluate(
    () => (window as unknown as { __copied: string }).__copied,
  );
}

// The checks that hold after every control on a page has been used.
async function expectNothingLeaked(
  page: Page,
  baseURL: string | undefined,
  watched: { requests: string[]; problems: string[] },
  fragment: string,
) {
  const base = new URL(baseURL ?? "");
  const offOrigin = watched.requests.filter((url) => {
    if (LOCAL_SCHEMES.some((scheme) => url.startsWith(scheme))) return false;
    return url.startsWith("http") && new URL(url).origin !== base.origin;
  });
  expect(offOrigin, "requests to other origins").toEqual([]);

  const carrying = watched.requests.filter(
    (value) =>
      value.includes(PRIVACY_TEXT) ||
      value.includes(PRIVACY_KEY) ||
      (fragment !== "" && value.includes(fragment)),
  );
  expect(carrying, "requests with the text, the key or the link").toEqual([]);

  const address = page.url();
  expect(address, "address with the text").not.toContain(PRIVACY_TEXT);
  expect(address, "address with the key").not.toContain(PRIVACY_KEY);
  expect(new URL(address).search, "query string").toBe("");
  // Copy link writes to the clipboard only, so the address keeps no share parameter.
  expect(new URL(address).hash, "address fragment").not.toContain("s1=");

  const stored = await storedAndTitle(page);
  expect(stored, "storage or title with the text").not.toContain(PRIVACY_TEXT);
  expect(stored, "storage or title with the key").not.toContain(PRIVACY_KEY);
  expect(
    fragment !== "" && stored.includes(fragment),
    "storage with the link",
  ).toBe(false);

  expect(watched.problems, "page errors and console errors").toEqual([]);
}

test("privacy: the lab keeps its text out of requests, the address and storage", async ({
  page,
  baseURL,
}) => {
  const watched = watchPrivacy(page);
  await page.goto("lab");
  await expect(page.locator("#lab-text")).toBeVisible();
  await page.locator("#lab-text").fill(PRIVACY_TEXT);
  await expect(page.locator("#lab-text")).toHaveValue(PRIVACY_TEXT);
  await page.waitForLoadState("networkidle");
  await expectNothingLeaked(page, baseURL, watched, "");
});

test("privacy: Caesar text sends no request, address or storage with the text, and Copy link and Open in the lab keep it local", async ({
  page,
  baseURL,
}) => {
  await stubClipboard(page);
  const watched = watchPrivacy(page);
  await page.goto("ciphers/caesar");
  await page.locator("#text-input").fill(PRIVACY_TEXT);
  await page.getByRole("button", { name: "Decrypt", exact: true }).click();
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const fragment = (await copiedLink(page)).split("#s1=")[1] ?? "";
  expect(fragment).not.toBe("");
  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .first()
    .click();
  await expect(page.locator("#lab-text")).toHaveValue(PRIVACY_TEXT);
  await page.waitForLoadState("networkidle");
  await expectNothingLeaked(page, baseURL, watched, fragment);
});

test("privacy: Atbash text sends no request, address or storage with the text, and Copy link and Open in the lab keep it local", async ({
  page,
  baseURL,
}) => {
  await stubClipboard(page);
  const watched = watchPrivacy(page);
  await page.goto("ciphers/atbash");
  await page.locator("#text-input").fill(PRIVACY_TEXT);
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const fragment = (await copiedLink(page)).split("#s1=")[1] ?? "";
  expect(fragment).not.toBe("");
  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .first()
    .click();
  // Encrypt mode carries the page's ciphertext, so the lab receives a text, not the typed marker.
  await expect(page.locator("#lab-text")).not.toHaveValue("");
  await page.waitForLoadState("networkidle");
  await expectNothingLeaked(page, baseURL, watched, fragment);
});

test("privacy: Affine text and key send no request, address or storage with them, through Copy link, the attack run, the practice check and Open in the lab", async ({
  page,
  baseURL,
}) => {
  await stubClipboard(page);
  const watched = watchPrivacy(page);
  await page.goto("ciphers/affine");
  await page.locator("#text-input").fill(PRIVACY_TEXT);
  await page.getByLabel("a (multiplier)").fill("7");
  await page.getByLabel("b (shift)").fill("11");
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const fragment = (await copiedLink(page)).split("#s1=")[1] ?? "";
  expect(fragment).not.toBe("");

  // The 312-key search runs in its worker, and the practice check is the second control that uses the break.
  await page.getByRole("button", { name: "Run attack", exact: true }).click();
  await page.waitForLoadState("networkidle");
  await page
    .getByRole("button", { name: "Check this key", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .first()
    .click();
  // Encrypt mode carries the page's ciphertext, so the lab receives a text, not the typed marker.
  await expect(page.locator("#lab-text")).not.toHaveValue("");
  await page.waitForLoadState("networkidle");
  await expectNothingLeaked(page, baseURL, watched, fragment);
});

test("privacy: substitution text and key send no request, address or storage with them, through Copy link, the search, the table load and Open in the lab", async ({
  page,
  baseURL,
}) => {
  await stubClipboard(page);
  const watched = watchPrivacy(page);
  await page.goto("ciphers/substitution");
  await page.locator("#text-input").fill(PRIVACY_TEXT);
  await page.locator("textarea.substitution-key__field").fill(PRIVACY_KEY);
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const fragment = (await copiedLink(page)).split("#s1=")[1] ?? "";
  expect(fragment).not.toBe("");

  // The search loads the quadgram table through its worker on the first Run. The search reads the practice text,
  // so the typed text reaches no request from it.
  await page.getByRole("button", { name: "Run search", exact: true }).click();
  await expect(page.getByText("Finished.", { exact: false })).toBeVisible({
    timeout: 30_000,
  });
  await page
    .getByRole("button", { name: "Open in the lab", exact: true })
    .first()
    .click();
  // Encrypt mode carries the page's ciphertext, so the lab receives a text, not the typed marker.
  await expect(page.locator("#lab-text")).not.toHaveValue("");
  await page.waitForLoadState("networkidle");
  await expectNothingLeaked(page, baseURL, watched, fragment);
});

// GitHub Pages sends no headers, so the policy is the meta tag that scripts/postbuild.mjs writes into every built
// page. The six Phase 4 pages and the lab each carry it, and each directive the privacy claim rests on is asserted.
const BUILD = fileURLToPath(new URL("../build/client/", import.meta.url));
const POLICY_DIRECTIVES = [
  "default-src 'none'",
  "connect-src 'self'",
  "worker-src 'self'",
  "form-action 'none'",
  "img-src 'self' data: blob:",
  "base-uri 'none'",
  "object-src 'none'",
];
const PHASE4_BUILT_PAGES = [
  "ciphers/autokey/index.html",
  "ciphers/enigma/index.html",
  "ciphers/playfair/index.html",
  "ciphers/rail-fence/index.html",
  "ciphers/columnar-transposition/index.html",
  "ciphers/hill/index.html",
  "ciphers/one-time-pad/index.html",
  "ciphers/chacha20/index.html",
  "ciphers/rc4/index.html",
  "lab/index.html",
];

for (const file of PHASE4_BUILT_PAGES) {
  test(`CSP: built ${file} carries the policy meta tag with every directive`, () => {
    const html = readFileSync(`${BUILD}${file}`, "utf8");
    const policy =
      /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(html);
    expect(policy, "policy meta tag").not.toBeNull();
    const directives = (policy?.[1] ?? "").split(";").map((d) => d.trim());
    for (const wanted of POLICY_DIRECTIVES) {
      expect(directives, wanted).toContain(wanted);
    }
  });
}

// One attack on each Phase 4 page, run from its own attack control. The typed text must reach no request address or
// body, every request must be same-origin, and nothing may be stored.
const PHASE4_ATTACK_RUNS = [
  { slug: "autokey", run: "Run the primer search" },
  { slug: "enigma", run: "Run the staged search" },
  { slug: "playfair", run: "Run the square search" },
  { slug: "rail-fence", run: "Rank the rail counts" },
  { slug: "columnar-transposition", run: "Run the width and order search" },
  { slug: "hill", run: "Solve the key" },
  { slug: "one-time-pad", run: "Rank the positions" },
  { slug: "chacha20", run: "Rank the positions" },
  { slug: "rc4", run: "Collect ciphertexts" },
] as const;

for (const { slug, run } of PHASE4_ATTACK_RUNS) {
  test(`privacy: one attack on ${slug} makes only same-origin requests and sends no typed text`, async ({
    page,
    baseURL,
  }) => {
    const watched = watchPrivacy(page);
    await page.goto(`ciphers/${slug}`);
    await page.locator("#text-input").fill(PRIVACY_TEXT);
    await expect(page.locator("#text-input")).toHaveValue(PRIVACY_TEXT);
    await page.getByRole("button", { name: run, exact: true }).click();
    await page.waitForLoadState("networkidle");
    await expectNothingLeaked(page, baseURL, watched, "");
  });
}
