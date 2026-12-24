// Post-build step for the static site. Run after `react-router build`.
// Node built-ins only. Steps, in order:
//   1. copy the SPA fallback index.html to 404.html (before flattening overwrites index.html)
//   2. move the nested crypts/ directory (the router basename) to the artifact root
//   3. copy ciphers/<slug>/index.html to ciphers/<slug>.html, so both URL forms load
//      and link each lazy algorithm page's stylesheets in its head, so it never shows unstyled
//      The lab (lab/index.html) gets the same stylesheet links and a lab.html copy
//   4. hash every inline script per HTML file and insert one Content-Security-Policy meta tag
//      directly after the charset meta tag
//   5. write an empty .nojekyll marker
// Every failure throws a descriptive Error, so the build fails instead of shipping a weak page.
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, relative } from "node:path";

const root = process.argv[2] ?? "build/client";

const CHARSET_META = /<meta[^>]*\bcharset\s*=\s*["']?utf-8["']?[^>]*>/i;
const POLICY_META = /<meta[^>]*http-equiv\s*=\s*["']?Content-Security-Policy/i;
// Matches a classic inline script (no src attribute). Module scripts with src are skipped too.
const SCRIPT_RE = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g;

function sha256Source(body) {
  return "sha256-" + createHash("sha256").update(body, "utf8").digest("base64");
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      walk(path, out);
    } else {
      out.push(path);
    }
  }
  return out;
}

// Returns each inline script body with its hash, in document order.
function inlineScripts(html) {
  const found = [];
  for (const match of html.matchAll(SCRIPT_RE)) {
    if (/\ssrc\s*=/i.test(match[1] ?? "")) continue;
    const body = match[2] ?? "";
    found.push({ body, hash: sha256Source(body) });
  }
  return found;
}

function policy(hashes) {
  const scriptSources = ["'self'", ...hashes.map((hash) => `'${hash}'`)];
  return [
    "default-src 'none'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src-elem 'self'",
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "form-action 'none'",
    "base-uri 'none'",
    "object-src 'none'",
  ].join("; ");
}

function flattenNested(artifact) {
  const nested = join(artifact, "crypts");
  if (!existsSync(nested)) return;
  for (const name of readdirSync(nested)) {
    const target = join(artifact, name);
    if (existsSync(target)) {
      rmSync(target, { recursive: true, force: true });
    }
    renameSync(join(nested, name), target);
  }
  rmSync(nested, { recursive: true, force: true });
}

// Every stylesheet a source module and its static imports need, from the Vite manifest.
function stylesOf(manifest, key, seen = new Set()) {
  if (seen.has(key)) return [];
  seen.add(key);
  const chunk = manifest[key];
  if (chunk === undefined) throw new Error(`manifest has no entry for ${key}`);
  const nested = (chunk.imports ?? []).flatMap((k) =>
    stylesOf(manifest, k, seen),
  );
  return [...new Set([...nested, ...(chunk.css ?? [])])];
}

// The lazy pages whose stylesheets go in the head: each algorithm page, and the text lab.
// Returns the pre-rendered HTML file for a manifest key, or undefined when the key is not a lazy page.
function pageFileFor(artifact, key) {
  const slug = /^app\/algorithms\/([a-z0-9-]+)\/page\.tsx$/.exec(key)?.[1];
  if (slug !== undefined) return join(artifact, "ciphers", slug, "index.html");
  if (key === "app/lab/LabPage.tsx") return join(artifact, "lab", "index.html");
  return undefined;
}

// The lazy page is a lazy chunk, so its stylesheets would otherwise load after its markup.
function linkPageStyles(artifact) {
  const manifestFile = join(artifact, ".vite", "manifest.json");
  if (!existsSync(manifestFile)) {
    throw new Error("manifest.json not found; build.manifest must be true");
  }
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
  let linked = 0;
  for (const key of Object.keys(manifest)) {
    const file = pageFileFor(artifact, key);
    if (file === undefined) continue;
    const html = readFileSync(file, "utf8");
    const base = /href="([^"]*\/)assets\/[^"]+\.css"/.exec(html)?.[1];
    if (base === undefined) throw new Error(`no stylesheet link in ${file}`);
    const links = stylesOf(manifest, key)
      .map((css) => base + css)
      .filter((href) => !html.includes(`rel="stylesheet" href="${href}"`))
      .map((href) => `<link rel="stylesheet" href="${href}"/>`)
      .join("");
    writeFileSync(file, html.replace("</head>", `${links}</head>`));
    linked += 1;
  }
  rmSync(join(artifact, ".vite"), { recursive: true, force: true });
  return linked;
}

function copyCipherPages(artifact) {
  const ciphers = join(artifact, "ciphers");
  if (!existsSync(ciphers)) return 0;
  let copied = 0;
  for (const slug of readdirSync(ciphers)) {
    const index = join(ciphers, slug, "index.html");
    if (!existsSync(index)) continue;
    copyFileSync(index, join(ciphers, `${slug}.html`));
    copied += 1;
  }
  return copied;
}

// The lab is pre-rendered as lab/index.html. The copy lab.html lets /lab load in either form, as the
// cipher pages do. A missing lab page fails the build, because the route was not pre-rendered.
function copyLabPage(artifact) {
  const index = join(artifact, "lab", "index.html");
  if (!existsSync(index)) {
    throw new Error(
      "lab/index.html is missing; the /lab route was not pre-rendered",
    );
  }
  copyFileSync(index, join(artifact, "lab.html"));
}

// The attack index is pre-rendered as attacks/index.html. The copy attacks.html is written as the lab copy is.
// The router does not match the .html name, so a visit to attacks.html hydrates a second tree (the same gap
// exists for lab.html). A missing page fails the build, because the route was not pre-rendered.
function copyAttacksPage(artifact) {
  const index = join(artifact, "attacks", "index.html");
  if (!existsSync(index)) {
    throw new Error(
      "attacks/index.html is missing; the /attacks route was not pre-rendered",
    );
  }
  copyFileSync(index, join(artifact, "attacks.html"));
}

function injectPolicy(file, artifact) {
  const html = readFileSync(file, "utf8");
  const label = relative(artifact, file);
  if (POLICY_META.test(html)) {
    throw new Error(`${label} already has a Content-Security-Policy meta tag`);
  }
  const charset = html.match(CHARSET_META);
  if (charset === null) {
    throw new Error(`${label} has no charset meta tag to anchor the policy`);
  }
  const hashes = [...new Set(inlineScripts(html).map((script) => script.hash))];
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy(hashes)}"/>`;
  const out = html.replace(CHARSET_META, (tag) => tag + meta);
  writeFileSync(file, out);
  return hashes.length;
}

// Re-reads the written file and checks every inline script against the policy in it.
function verifyPolicy(file, artifact) {
  const html = readFileSync(file, "utf8");
  const label = relative(artifact, file);
  const content = html.match(
    /<meta[^>]*http-equiv\s*=\s*["']?Content-Security-Policy["']?\s+content="([^"]*)"/i,
  );
  if (content === null) {
    throw new Error(`${label} lost its Content-Security-Policy meta tag`);
  }
  const allowed = content[1].match(/'sha256-[^']+'/g) ?? [];
  for (const script of inlineScripts(html)) {
    if (!allowed.includes(`'${script.hash}'`)) {
      throw new Error(`${label} has an inline script without a hash`);
    }
  }
}

function main() {
  if (!existsSync(join(root, "index.html"))) {
    throw new Error(
      `${root}/index.html is missing; run react-router build first`,
    );
  }

  copyFileSync(join(root, "index.html"), join(root, "404.html"));
  flattenNested(root);
  const styled = linkPageStyles(root);
  const cipherPages = copyCipherPages(root);
  copyLabPage(root);
  copyAttacksPage(root);

  const htmlFiles = walk(root).filter((file) => file.endsWith(".html"));
  for (const file of htmlFiles) {
    const count = injectPolicy(file, root);
    verifyPolicy(file, root);
    console.log(
      `csp: ${relative(root, file)} (${count} inline script hash${count === 1 ? "" : "es"})`,
    );
  }

  if (existsSync(join(root, "crypts"))) {
    throw new Error("a crypts directory is still present after flattening");
  }
  writeFileSync(join(root, ".nojekyll"), "");
  console.log(
    `postbuild: ${htmlFiles.length} HTML files, ${cipherPages} cipher alias pages, ${styled} with linked styles, 404.html and .nojekyll written`,
  );
}

try {
  main();
} catch (error) {
  console.error(`postbuild failed: ${error.message}`);
  process.exit(1);
}
