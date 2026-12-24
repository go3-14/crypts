import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { VIGENERE_ATTACK_MAP } from "../../app/algorithms/vigenere/attack-map";
import {
  bruteTimeCopy,
  formatDuration,
  formatKeyCount,
} from "../../app/algorithms/vigenere/bruteTime";
import { AttackMap } from "../../app/ui/attacks/AttackMap";

function bodyRows(): HTMLTableRowElement[] {
  return Array.from(document.querySelectorAll<HTMLTableRowElement>("tbody tr"));
}

test("the attack map has six rows in table order", () => {
  expect(VIGENERE_ATTACK_MAP.map((row) => row.id)).toEqual([
    "kasiski",
    "ioc-by-length",
    "column-frequency",
    "known-plaintext",
    "brute-force",
    "key-reuse",
  ]);
});

test("AttackMap renders six body rows and eight header cells", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  expect(bodyRows().length).toBe(6);
  expect(document.querySelectorAll("thead th").length).toBe(8);
  const headers = Array.from(document.querySelectorAll("thead th")).map(
    (th) => th.textContent,
  );
  expect(headers).toEqual([
    "Attack",
    "Attacker needs",
    "Exploits",
    "Result",
    "Complexity",
    "Cause",
    "Feasibility",
    "Demo",
  ]);
});

test("the brute force row reads toy parameters only and up to 5 letters", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  const brute = bodyRows()[4];
  expect(brute?.querySelector("th")?.textContent).toBe("Brute force over keys");
  const feasibility = brute?.querySelector('td[data-label="Feasibility"]');
  expect(feasibility?.textContent).toContain("Toy parameters only");
  const demo = brute?.querySelector('td[data-label="Demo"]');
  expect(demo?.textContent).toContain("up to 5 letters");
});

test("cause and feasibility sit in separate columns", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  const kasiski = bodyRows()[0];
  expect(kasiski?.querySelector('td[data-label="Cause"]')?.textContent).toBe(
    "Algorithm (repeating key)",
  );
  expect(
    kasiski?.querySelector('td[data-label="Feasibility"]')?.textContent,
  ).toBe("Practical");
});

test("bruteTimeCopy quotes the research speed when nothing ran on the page", () => {
  const copy = bruteTimeCopy(308915776, null);
  expect(copy).toContain("1.4 million keys per second");
  expect(copy).toContain("308,915,776 keys");
  expect(copy).toContain("so it does not run here.");
});

test("bruteTimeCopy names this browser's speed when a run has finished", () => {
  const copy = bruteTimeCopy(11881376, 1100000);
  expect(copy).toContain("At the speed this browser just ran");
  expect(copy).not.toContain("1.4 million");
});

test("formatKeyCount writes comma thousands separators", () => {
  expect(formatKeyCount(456976)).toBe("456,976");
  expect(formatKeyCount(999)).toBe("999");
});

test("formatDuration says seconds below 90 and minutes otherwise", () => {
  expect(formatDuration(12.4)).toBe("about 12 seconds");
  expect(formatDuration(240)).toBe("about 4 minutes");
});

test("WR-16: the key-reuse row links to the planned one-time pad page", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  const link = page.getByRole("link", { name: "One-time pad page" });
  await expect.element(link).toBeVisible();
  expect(link.element().getAttribute("href")).toBe("/ciphers/one-time-pad");
});

test("each attack-map row carries the public anchor attack-<rowId> on its table row", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  for (const row of VIGENERE_ATTACK_MAP) {
    const anchor = document.getElementById(`attack-${row.id}`);
    expect(anchor?.tagName, `attack-${row.id}`).toBe("TR");
  }
  expect(document.getElementById("attack-kasiski")).toBe(bodyRows()[0]);
});

test("the phone stacked block is the same row, so it carries the same anchor and its labelled cells", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  const block = document.getElementById("attack-kasiski");
  expect(block?.querySelector('td[data-label="Exploits"]')).not.toBeNull();
  expect(block?.querySelector('td[data-label="Demo"]')).not.toBeNull();
});

test("attack-map anchors are unique on the page", async () => {
  await render(
    <MemoryRouter>
      <AttackMap rows={VIGENERE_ATTACK_MAP} />
    </MemoryRouter>,
  );
  const ids = Array.from(
    document.querySelectorAll<HTMLElement>('[id^="attack-"]'),
  ).map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toHaveLength(VIGENERE_ATTACK_MAP.length);
});
