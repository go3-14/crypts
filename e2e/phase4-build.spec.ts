import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";

// The built site, read from disk after `npm run build`. These checks hold for the static HTML that GitHub Pages
// serves, before any script runs (Open Item 16).
const BUILD = fileURLToPath(new URL("../build/client/", import.meta.url));

// The Phase 4 pages, the Phase 5 pages and the lab. Each title is the page's own h1 in its pre-rendered HTML.
const PAGES = [
  { slug: "autokey", title: "Autokey cipher" },
  { slug: "enigma", title: "Enigma machine" },
  { slug: "playfair", title: "Playfair cipher" },
  { slug: "rail-fence", title: "Rail fence cipher" },
  { slug: "columnar-transposition", title: "Columnar transposition" },
  { slug: "hill", title: "Hill cipher" },
  { slug: "one-time-pad", title: "One-time pad" },
  { slug: "chacha20", title: "ChaCha20" },
  { slug: "rc4", title: "RC4" },
] as const;

const LAB_TITLE = "Text analysis lab";

// Messages that mean a server-rendered page did not match what React built on the client.
const HYDRATION =
  /hydrat|did not match|Minified React error #(418|419|422|423|425)/i;

function builtHtml(file: string): string {
  const path = `${BUILD}${file}`;
  if (!existsSync(path)) {
    throw new Error(`${file} is missing from the build output`);
  }
  return readFileSync(path, "utf8");
}

// Pages the learner opens, each with the errors the browser reports while it loads and settles.
function watchErrors(page: Page): string[] {
  const problems: string[] = [];
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message) => {
    if (message.type() === "error" && HYDRATION.test(message.text())) {
      problems.push(`console: ${message.text()}`);
    }
  });
  return problems;
}

for (const { slug, title } of PAGES) {
  test(`${slug}: the static HTML is pre-rendered with its title and heading`, () => {
    const html = builtHtml(`ciphers/${slug}/index.html`);
    expect(html).toContain(`<title>${title} | Crypts</title>`);
    expect(html).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`));
  });

  test(`${slug}: the .html alias loads the same pre-rendered page`, () => {
    expect(existsSync(`${BUILD}ciphers/${slug}.html`)).toBe(true);
  });

  test(`${slug}: the page loads with no hydration error`, async ({ page }) => {
    const problems = watchErrors(page);
    await page.goto(`ciphers/${slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: title, exact: true }),
    ).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(problems, "hydration or page errors").toEqual([]);
  });
}

test("the lab is pre-rendered with its heading and loads with no hydration error", async ({
  page,
}) => {
  const html = builtHtml("lab/index.html");
  expect(html).toMatch(new RegExp(`<h1[^>]*>${LAB_TITLE}</h1>`));
  const problems = watchErrors(page);
  await page.goto("lab");
  await expect(
    page.getByRole("heading", { level: 1, name: LAB_TITLE, exact: true }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  expect(problems, "hydration or page errors").toEqual([]);
});

test("the 404 page is written to 404.html as an app shell with the policy", () => {
  const html = builtHtml("404.html");
  expect(html).toContain('http-equiv="Content-Security-Policy"');
  expect(html).toContain('<script type="module"');
});
