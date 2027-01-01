// Post-deploy smoke test. Usage: node scripts/smoke-live.mjs <base-url>
// Example: node scripts/smoke-live.mjs https://example.org/site/
// Node built-ins and fetch only. No cookies, no custom headers, no environment variables,
// and no user data is sent. Prints PASS or FAIL per check and exits 1 when any check fails.
import { readFileSync } from "node:fs";

const rawBase = process.argv[2];
if (!rawBase) {
  console.error("usage: node scripts/smoke-live.mjs <base-url>");
  process.exit(2);
}

// The expected counts come from the catalogue the build was made from, so a new page or family does
// not break the check. Read from the repository, not from the network.
const catalogue = JSON.parse(
  readFileSync(
    new URL("../app/catalogue/catalogue.json", import.meta.url),
    "utf8",
  ),
);
const pageCount = catalogue.length;
const familyCount = new Set(catalogue.map((entry) => entry.family)).size;
const summaryPrefix = `${pageCount} pages in ${familyCount} families`;

const base = new URL(rawBase.endsWith("/") ? rawBase : `${rawBase}/`);
const at = (path) => new URL(path, base).href;

async function get(url) {
  const response = await fetch(url, { redirect: "follow" });
  const body = await response.text();
  return { response, body };
}

// The home page is fetched once; the asset and CSP checks read the same body.
const home = await get(at("")).catch((error) => ({
  response: { status: 0 },
  body: "",
  error,
}));

const checks = [
  {
    name: "home page loads with its heading and summary line",
    async run() {
      if (home.error) return `network error: ${home.error.message}`;
      if (home.response.status !== 200) return `status ${home.response.status}`;
      const body = home.body;
      if (!body.includes("Cryptography, step by step"))
        return "heading missing";
      if (!body.includes(summaryPrefix)) return "summary line missing";
      return null;
    },
  },
  {
    name: "home page lists every catalogue page by name",
    async run() {
      if (home.error) return `network error: ${home.error.message}`;
      const missing = catalogue
        .filter((entry) => !home.body.includes(entry.name))
        .map((entry) => entry.name);
      if (missing.length > 0)
        return `missing: ${missing.slice(0, 3).join(", ")}`;
      return null;
    },
  },
  {
    name: "/ciphers/vigenere (no trailing slash) loads",
    async run() {
      const { response, body } = await get(at("ciphers/vigenere"));
      if (response.status !== 200) return `status ${response.status}`;
      if (!body.includes("Vigenère cipher")) return "name missing";
      return null;
    },
  },
  {
    name: "/ciphers/vigenere/ (trailing slash) loads",
    async run() {
      const { response, body } = await get(at("ciphers/vigenere/"));
      if (response.status !== 200) return `status ${response.status}`;
      if (!body.includes("Vigenère cipher")) return "name missing";
      return null;
    },
  },
  {
    name: "unknown address returns 404",
    async run() {
      const { response } = await get(at("ciphers/no-such-page"));
      if (response.status !== 404) return `status ${response.status}`;
      return null;
    },
  },
  {
    name: "first JavaScript asset from the home page loads as JavaScript",
    async run() {
      const match = home.body.match(
        /(?:src|href)="([^"]*\/assets\/[^"]*\.js)"/,
      );
      if (match === null) return "no JavaScript asset referenced";
      const { response } = await get(
        new URL(match[1].replace(/&amp;/g, "&"), base).href,
      );
      if (response.status !== 200) return `status ${response.status}`;
      const type = response.headers.get("content-type") ?? "";
      if (!type.includes("javascript")) return `content type ${type || "none"}`;
      return null;
    },
  },
  {
    name: "home page carries the Content-Security-Policy meta tag",
    async run() {
      if (!/<meta[^>]*http-equiv="Content-Security-Policy"/.test(home.body)) {
        return "meta tag missing";
      }
      return null;
    },
  },
];

let failed = 0;
for (const check of checks) {
  try {
    const problem = await check.run();
    if (problem === null) {
      console.log(`PASS ${check.name}`);
    } else {
      failed += 1;
      console.log(`FAIL ${check.name}: ${problem}`);
    }
  } catch (error) {
    failed += 1;
    console.log(`FAIL ${check.name}: ${error.message}`);
  }
}

console.log(failed === 0 ? "All checks passed." : `${failed} check(s) failed.`);
// Set the code and let Node finish. Calling process.exit() while fetch is closing its sockets can crash Node on Windows.
process.exitCode = failed === 0 ? 0 : 1;
