import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import AesPage from "../../../app/algorithms/aes/page";

// The header line and the counter of the cipher player, as two spans.
function headerSpans(): string[] {
  return Array.from(document.querySelectorAll(".player-header span")).map(
    (span) => (span.textContent ?? "").trim(),
  );
}

// The value of a text field by its id. The page has no field that is not a text area or an input.
function fieldValue(id: string): string {
  const element = document.getElementById(id);
  if (
    !(element instanceof HTMLTextAreaElement) &&
    !(element instanceof HTMLInputElement)
  ) {
    throw new Error(`missing field ${id}`);
  }
  return element.value;
}

// The text of the Overview section, which the Overview checks read.
function overviewText(): string {
  return document.getElementById("overview")?.textContent ?? "";
}

// Waits two frames, so the layout of a new width is measured.
function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("the sections are in order, and each id matches its nav entry", async () => {
  await render(<AesPage />);
  const ids = Array.from(
    document.querySelectorAll<HTMLElement>("section.aes-section"),
  ).map((section) => section.id);
  expect(ids).toEqual([
    "overview",
    "how-it-works",
    "what-it-leaks",
    "how-it-breaks",
  ]);
  const labels = Array.from(
    document.querySelectorAll<HTMLElement>(".section-nav__item"),
  ).map((item) => (item.textContent ?? "").trim());
  expect(labels).toEqual([
    "Overview",
    "How it works",
    "What it leaks",
    "How it breaks",
  ]);
});

test("the Overview shows the formulas in KaTeX, the key and block size facts, and the dated status", async () => {
  await render(<AesPage />);
  const overview = document.getElementById("overview");
  if (overview === null) {
    throw new Error("the Overview section is not rendered");
  }
  expect(overview.querySelectorAll(".katex").length).toBeGreaterThanOrEqual(2);
  await expect.element(page.getByText("128 bits (16 bytes)")).toBeVisible();
  expect(overviewText()).toContain("16, 24 or 32 bytes");
  expect(overviewText()).toContain("Secure");
  expect(overviewText()).toContain("as of 2026-12-23");
  expect(overviewText()).toContain("10, 12 or 14 rounds");
  expect(overviewText()).toContain("FIPS 197 (2001), with the 2023 update");
  expect(overviewText()).toContain("Grover's search needs about 2^64");
  expect(overviewText()).toContain(
    "AES encrypts one 16-byte block at a time with a 128, 192 or 256-bit key.",
  );
});

test("the Round structure and Finite field arithmetic notes are closed by default", async () => {
  await render(<AesPage />);
  const triggers = Array.from(
    document.querySelectorAll<HTMLElement>("#overview .aes-note__trigger"),
  );
  expect(triggers.map((trigger) => trigger.textContent?.trim())).toEqual([
    "Round structure",
    "Finite field arithmetic",
  ]);
  for (const trigger of triggers) {
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
  }
});

test("the player header reads Encrypt, start at step 0 and the explanation names the input", async () => {
  await render(<AesPage />);
  expect(headerSpans()).toEqual(["Encrypt, start", "Step 0 of 40"]);
  await expect
    .element(
      page.getByText(
        "The 16 input bytes are loaded into the state, one column at a time.",
      ),
    )
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        "The state at step 0 is the input, so each later value can be checked against it.",
      ),
    )
    .toBeVisible();
});

test("the round strip has 11 chips for AES-128, and names the current operation", async () => {
  await render(<AesPage />);
  expect(document.querySelectorAll(".round-strip-item")).toHaveLength(11);
  const start = document.querySelector('.round-strip [aria-current="true"]');
  expect(start?.getAttribute("aria-label") ?? "").toContain("Start");

  await page.getByRole("button", { name: "Step forward" }).click();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect.poll(headerSpans).toContain("Step 2 of 40");
  expect(headerSpans()).toEqual([
    "Encrypt, round 1 of 10, SubBytes",
    "Step 2 of 40",
  ]);
  const current = document.querySelector('.round-strip [aria-current="true"]');
  expect(current?.getAttribute("aria-label") ?? "").toContain("SubBytes");
  // The worked step shows the general formula of the operation in KaTeX.
  expect(document.querySelector(".worked-step .katex")).not.toBeNull();
});

test("the cipher player has no tape window", async () => {
  await render(<AesPage />);
  await expect
    .element(page.getByRole("button", { name: "Step forward" }))
    .toBeVisible();
  expect(document.querySelector(".tape-window")).toBeNull();
});

test("the keyboard map lists the AES rows", async () => {
  await render(<AesPage />);
  await page.getByRole("button", { name: "Keyboard keys" }).click();
  await expect
    .element(page.getByText("Shift + Right arrow", { exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByText("Ctrl + Home, Ctrl + End in a grid"))
    .toBeVisible();
});

test("the Decrypt toggle carries the Appendix B ciphertext into the field and labels it Ciphertext", async () => {
  await render(<AesPage />);
  await page.getByRole("button", { name: "Decrypt", exact: true }).click();
  await expect
    .element(page.getByText("Ciphertext", { exact: true }))
    .toBeVisible();
  expect(headerSpans()).toEqual(["Decrypt, start", "Step 0 of 40"]);
  expect(fieldValue("aes-plaintext").replace(/ /g, "")).toBe(
    "3925841d02dc09fbdc118597196a0b32",
  );
  await expect.element(page.getByText("Decrypt, start")).toBeVisible();
});

test("the key size switch to AES-192 loads the 24-byte Appendix C key and 48 operation steps", async () => {
  await render(<AesPage />);
  await page.getByRole("combobox", { name: "Key size" }).click();
  await page.getByRole("option", { name: "AES-192, 12 rounds" }).click();
  await expect.poll(headerSpans).toContain("Step 0 of 48");
  expect(fieldValue("aes-key").replace(/ /g, "")).toBe(
    "000102030405060708090a0b0c0d0e0f1011121314151617",
  );
  expect(document.querySelectorAll(".round-strip-item")).toHaveLength(13);
});

test("the AES-256 example has 56 operation steps and reports that it matches the published result", async () => {
  await render(<AesPage />);
  await page.getByRole("combobox", { name: "Example" }).click();
  await page
    .getByRole("option", { name: "FIPS 197 (2001) Appendix C.3, AES-256" })
    .click();
  // The input differs from the example, so the Replace input dialog asks first.
  await page.getByRole("button", { name: "Replace input" }).click();
  await expect.poll(headerSpans).toContain("Step 0 of 56");
  await page.getByRole("button", { name: "Go to end" }).click();
  await expect
    .element(page.getByText("Matches the published result.", { exact: false }))
    .toBeVisible();
});

test("an invalid plaintext shows its message and keeps the last valid results and the source line hidden", async () => {
  await render(<AesPage />);
  await page
    .getByRole("textbox", { name: "Plaintext", exact: true })
    .fill("abc");
  await expect.element(page.getByTestId("plaintext-message")).toBeVisible();
  expect(headerSpans()).toEqual(["Encrypt, start", "Step 0 of 40"]);
  expect(document.querySelector('[data-testid="aes-source"]')).toBeNull();
});

test("nothing scrolls sideways at 320, 375, 768, 1024 and 1280 px", async () => {
  await render(<AesPage />);
  for (const width of [320, 375, 768, 1024, 1280]) {
    await page.viewport(width, 900);
    await nextFrames();
    const doc = document.documentElement;
    expect(doc.scrollWidth, `document at ${width}px`).toBeLessThanOrEqual(
      doc.clientWidth,
    );
  }
});
