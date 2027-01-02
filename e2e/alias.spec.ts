import { expect, test, type Page } from "@playwright/test";

// GitHub Pages serves /ciphers/<slug> from the file <slug>.html, so the router receives "<slug>.html".
// The route strips one ".html" before every lookup. These pages must load as if the address had no suffix.
const PAGES = [
  { slug: "aes", heading: "AES" },
  { slug: "vigenere", heading: "Vigenère cipher" },
  { slug: "caesar", heading: "Caesar cipher" },
  { slug: "autokey", heading: "Autokey cipher" },
  { slug: "hill", heading: "Hill cipher" },
  { slug: "playfair", heading: "Playfair cipher" },
  { slug: "enigma", heading: "Enigma machine" },
  { slug: "rail-fence", heading: "Rail fence cipher" },
  { slug: "columnar-transposition", heading: "Columnar transposition" },
  { slug: "one-time-pad", heading: "One-time pad" },
  { slug: "chacha20", heading: "ChaCha20" },
  { slug: "rc4", heading: "RC4" },
] as const;

async function playerHeader(page: Page): Promise<string> {
  return (await page.locator(".player-header").first().innerText())
    .replace(/\s+/g, " ")
    .trim();
}

for (const { slug, heading } of PAGES) {
  test(`${slug}.html loads the ${heading} page with no console or page error`, async ({
    page,
  }) => {
    const problems: string[] = [];
    page.on("pageerror", (error) =>
      problems.push(`page error: ${error.message}`),
    );
    page.on("console", (message) => {
      if (message.type() === "error")
        problems.push(`console: ${message.text()}`);
    });
    await page.goto(`ciphers/${slug}.html`);
    await expect(
      page.getByRole("heading", { level: 1, name: heading, exact: true }),
    ).toBeVisible({ timeout: 60_000 });
    await page.waitForLoadState("networkidle");
    expect(problems).toEqual([]);
  });
}

test("a share link copied from aes restores the same step on aes.html", async ({
  page,
}) => {
  // The copied link is captured by a stub in this page, so no other test sharing the system clipboard can change it.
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
  await page.goto("ciphers/aes");
  await expect(page.locator("#aes-plaintext")).toBeVisible({ timeout: 60_000 });
  await page
    .getByRole("button", { name: "Step forward", exact: true })
    .first()
    .click();
  await expect
    .poll(() => playerHeader(page), { timeout: 60_000 })
    .toMatch(/Step 1 of 40$/);
  const canonical = await playerHeader(page);
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  const link = await page.evaluate(
    () => (window as unknown as { __copied: string }).__copied,
  );
  const fragment = link.slice(link.indexOf("#") + 1);
  expect(fragment).toMatch(/^s1=/);

  await page.goto(`ciphers/aes.html#${fragment}`);
  await expect
    .poll(() => playerHeader(page), { timeout: 60_000 })
    .toBe(canonical);
});

// The four new classical pages and the Phase 2 pages' aliases each load with exactly one heading. The
// existing loop above checks the heading and the console, and this one also checks that the page has no
// second heading from the not-found page.
const NEW_PAGES = [
  { slug: "caesar", heading: "Caesar cipher" },
  { slug: "atbash", heading: "Atbash cipher" },
  { slug: "affine", heading: "Affine cipher" },
  { slug: "substitution", heading: "Simple substitution cipher" },
] as const;

for (const { slug, heading } of NEW_PAGES) {
  test(`${slug}.html shows one heading, the ${heading} page, not a second one`, async ({
    page,
  }) => {
    await page.goto(`ciphers/${slug}.html`);
    await expect(
      page.getByRole("heading", { level: 1, name: heading, exact: true }),
    ).toBeVisible({ timeout: 60_000 });
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  });
}

// The lab and attack index pages under their own names have one heading. A visit to "lab.html" or
// "attacks.html" is checked in page-address.spec.ts. Here the files must exist and hold the pre-rendered page.
test("lab/ shows the lab with one heading", async ({ page }) => {
  await page.goto("lab/");
  await expect(
    page.getByRole("heading", { level: 1, name: "Text analysis lab" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
});

for (const [file, heading] of [
  ["lab.html", "Text analysis lab"],
  ["attacks.html", "Attacks"],
] as const) {
  test(`${file} exists on the built site and holds the pre-rendered ${heading} page`, async ({
    page,
  }) => {
    const response = await page.request.get(file);
    expect(response.status()).toBe(200);
    const body = await response.text();
    expect(body).toContain(`<h1`);
    expect(body).toContain(heading);
  });
}
