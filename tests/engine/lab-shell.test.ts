import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import routes from "../../app/routes";
import config from "../../react-router.config";

// Build-time checks for the /lab shell: the route table, the pre-render list and the post-build alias.
// These read configuration and source text, so they run in the node project.

const root = new URL("../../", import.meta.url);

describe("/lab route table", () => {
  it("registers the lab route before the catch-all route", () => {
    const labIndex = routes.findIndex((entry) => entry.path === "lab");
    const catchAllIndex = routes.findIndex((entry) => entry.path === "*");
    expect(labIndex).toBeGreaterThanOrEqual(0);
    expect(routes[labIndex]?.file).toBe("routes/lab.tsx");
    expect(catchAllIndex).toBeGreaterThan(labIndex);
    expect(routes[catchAllIndex]?.file).toBe("routes/not-found.tsx");
  });

  it("keeps the home, cipher and not-found routes", () => {
    const files = routes.map((entry) => entry.file);
    expect(files).toContain("routes/home.tsx");
    expect(files).toContain("routes/cipher.tsx");
    expect(files).toContain("routes/not-found.tsx");
  });
});

describe("/lab pre-rendering", () => {
  it("lists /lab in the pre-render array", () => {
    expect(config.prerender).toContain("/lab");
  });

  it("keeps the pre-rendered home and cipher pages", () => {
    expect(config.prerender).toContain("/");
    expect(config.prerender).toContain("/ciphers/vigenere");
  });

  it("shows the Loading copy while the lazy lab page loads", () => {
    const source = readFileSync(new URL("app/routes/lab.tsx", root), "utf8");
    expect(source).toContain("Loading this page");
    expect(source).toContain('lazy(() => import("../lab/LabPage"))');
  });
});

describe("/lab post-build alias", () => {
  it("writes lab.html after the lab page is flattened and before the policy step", () => {
    const source = readFileSync(new URL("scripts/postbuild.mjs", root), "utf8");
    expect(source).toContain("function copyLabPage(");
    const flatten = source.indexOf("flattenNested(root);\n  const styled");
    const alias = source.indexOf("copyLabPage(root);");
    const policy = source.indexOf("injectPolicy(file, root)");
    expect(flatten).toBeGreaterThan(-1);
    expect(alias).toBeGreaterThan(flatten);
    expect(policy).toBeGreaterThan(alias);
  });

  it("keeps the Content-Security-Policy source unchanged", () => {
    const source = readFileSync(new URL("scripts/postbuild.mjs", root), "utf8");
    expect(source.match(/"default-src 'none'"/g)?.length).toBe(1);
    expect(source).toContain("\"connect-src 'self'\"");
  });
});
