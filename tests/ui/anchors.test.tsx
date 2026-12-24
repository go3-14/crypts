import { expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import CipherRoute from "../../app/routes/cipher";
import AesPage from "../../app/algorithms/aes/page";
import { VIGENERE_ATTACK_MAP } from "../../app/algorithms/vigenere/attack-map";
import { AES_ATTACK_MAP } from "../../app/algorithms/aes/attack-map";
import {
  attackMapAnchorIds,
  attackAnchor,
  demoAnchor,
} from "../../app/ui/attacks/AttackMap";
import { readFragmentParams } from "../../app/share/useFragmentState";
import { sectionInHash } from "../../app/share/readLink";
import type { AttackMapRow } from "../../app/attacks/types";

const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);

// The four section ids of the Vigenere and AES pages, as the pages list them.
const SECTION_IDS = [
  "overview",
  "how-it-works",
  "what-it-leaks",
  "how-it-breaks",
];

// The pages render their attack maps after hydration, so each helper waits for the last row anchor.
async function renderVigenere() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/vigenere"]}>
      <Routes>
        <Route path="/ciphers/:slug" element={<CipherRoute />} />
      </Routes>
    </MemoryRouter>,
  );
  await vi.waitFor(() =>
    expect(document.getElementById("attack-key-reuse")).not.toBeNull(),
  );
}

async function renderAes() {
  await render(
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>,
  );
  await vi.waitFor(() =>
    expect(document.getElementById("attack-timing-cache")).not.toBeNull(),
  );
}

// Each live row has a demo anchor, and no other row has one.
function expectDemoAnchors(rows: readonly AttackMapRow[]) {
  for (const row of rows) {
    const demo = document.getElementById(demoAnchor(row.id));
    if (LIVE.has(row.demo)) {
      expect(demo, demoAnchor(row.id)).not.toBeNull();
    } else {
      expect(demo, demoAnchor(row.id)).toBeNull();
    }
  }
}

function expectRowAnchors(rows: readonly AttackMapRow[]) {
  for (const row of rows) {
    const anchor = document.getElementById(attackAnchor(row.id));
    expect(anchor?.tagName, attackAnchor(row.id)).toBe("TR");
  }
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
  window.history.replaceState(null, "", window.location.pathname);
});

test("Vigenere: every attack row has its row anchor in the rendered page", async () => {
  await renderVigenere();
  expectRowAnchors(VIGENERE_ATTACK_MAP);
});

test("Vigenere: each live demo has its demo anchor in the markup before any run", async () => {
  await renderVigenere();
  expectDemoAnchors(VIGENERE_ATTACK_MAP);
  expect(document.getElementById("demo-key-reuse")).toBeNull();
});

test("AES: every attack row has its row anchor, and the square attack demo is in the markup", async () => {
  await renderAes();
  expectRowAnchors(AES_ATTACK_MAP);
  expectDemoAnchors(AES_ATTACK_MAP);
  expect(document.getElementById("demo-square-4")).not.toBeNull();
  expect(document.getElementById("demo-full-key")).toBeNull();
});

test("the hash allowlist holds the row and live-demo anchors and the section ids", () => {
  const ids = [...SECTION_IDS, ...attackMapAnchorIds(VIGENERE_ATTACK_MAP)];
  expect(ids).toContain("attack-kasiski");
  expect(ids).toContain("demo-kasiski");
  expect(ids).toContain("attack-key-reuse");
  expect(ids).not.toContain("demo-key-reuse");
  expect(ids.filter((id) => id.startsWith("demo-"))).toHaveLength(5);
});

test("a plain attack fragment is read as a scroll target", () => {
  const ids = [...SECTION_IDS, ...attackMapAnchorIds(VIGENERE_ATTACK_MAP)];
  expect(sectionInHash("#attack-kasiski", ids)).toBe("attack-kasiski");
  expect(sectionInHash("#demo-brute-force", ids)).toBe("demo-brute-force");
  expect(sectionInHash("#attack-unknown", ids)).toBeNull();
});

test("a share fragment keeps its s1 value beside an attack anchor", () => {
  const ids = [...SECTION_IDS, ...attackMapAnchorIds(VIGENERE_ATTACK_MAP)];
  const hash = "#s1=abc123&attack-kasiski";
  expect(sectionInHash(hash, ids)).toBe("attack-kasiski");
  expect(readFragmentParams(hash).get("s1")).toBe("abc123");
});

test("the section ids are unchanged, so the section navigation still names only sections", async () => {
  await renderVigenere();
  const links = Array.from(
    document.querySelectorAll<HTMLAnchorElement>(".section-nav a[href^='#']"),
  ).map((link) => link.getAttribute("href"));
  for (const href of links) {
    expect(SECTION_IDS).toContain(href?.slice(1));
  }
});

test("Vigenere: loading #attack-kasiski scrolls the kasiski row into view", async () => {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}#attack-kasiski`,
  );
  await renderVigenere();
  const row = document.getElementById("attack-kasiski");
  expect(row).not.toBeNull();
  await vi.waitFor(() => {
    const top = row?.getBoundingClientRect().top ?? Number.NaN;
    expect(top).toBeGreaterThan(-40);
    expect(top).toBeLessThan(200);
  });
  window.history.replaceState(null, "", window.location.pathname);
});

test("AES: loading #attack-square-4 scrolls the square attack row into view", async () => {
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}#attack-square-4`,
  );
  await renderAes();
  const row = document.getElementById("attack-square-4");
  expect(row).not.toBeNull();
  await vi.waitFor(() => {
    const top = row?.getBoundingClientRect().top ?? Number.NaN;
    expect(top).toBeGreaterThan(-40);
    expect(top).toBeLessThan(200);
  });
  window.history.replaceState(null, "", window.location.pathname);
});
