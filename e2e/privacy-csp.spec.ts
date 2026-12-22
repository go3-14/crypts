import { expect, test } from "@playwright/test";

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
