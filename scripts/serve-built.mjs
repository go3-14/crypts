// Static server for the built site. It mimics GitHub Pages for a project site:
// only paths under /crypts/ are served, and extensionless paths fall back to a
// sibling .html file. Node built-ins only.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { extname, join, resolve } from "node:path";

const [, , dirArg = "build/client", portArg = "4173"] = process.argv;
const root = resolve(dirArg);
const port = Number(portArg);
const PREFIX = "/crypts/";

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".woff2": "font/woff2",
  ".svg": "image/svg+xml",
  ".json": "application/json",
  ".txt": "text/plain",
  ".ico": "image/x-icon",
};

function isFile(path) {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

function respond(res, status, contentType, body) {
  res.writeHead(status, {
    "content-type": contentType,
    "cache-control": "no-store",
  });
  res.end(body);
}

function notFound(res) {
  const page = join(root, "404.html");
  if (isFile(page)) {
    respond(res, 404, TYPES[".html"], readFileSync(page));
  } else {
    respond(res, 404, "text/plain; charset=utf-8", "Not found");
  }
}

const server = createServer((req, res) => {
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  if (!pathname.startsWith(PREFIX)) {
    notFound(res);
    return;
  }

  let rel;
  try {
    rel = decodeURIComponent(pathname.slice(PREFIX.length));
  } catch {
    respond(res, 400, "text/plain; charset=utf-8", "Bad request");
    return;
  }
  if (rel.includes("..")) {
    respond(res, 400, "text/plain; charset=utf-8", "Bad request");
    return;
  }

  let file = null;
  if (rel === "" || rel.endsWith("/")) {
    const index = join(root, rel, "index.html");
    file = isFile(index) ? index : null;
  } else {
    const target = join(root, rel);
    if (isFile(target)) {
      file = target;
    } else if (extname(rel) === "" && isFile(`${target}.html`)) {
      file = `${target}.html`;
    }
  }

  if (file === null) {
    notFound(res);
    return;
  }
  const type = TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
  respond(res, 200, type, readFileSync(file));
});

server.listen(port, "127.0.0.1", () => {
  console.log(`Serving ${root} at http://127.0.0.1:${port}${PREFIX}`);
});
