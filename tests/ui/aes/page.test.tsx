import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import AesPage from "../../../app/algorithms/aes/page";
import { MemoryRouter } from "react-router";
import { ThemeSwitch } from "../../../app/ui/ThemeSwitch";

// The page sits inside a router, as it does on the site: How it breaks uses a router link.
function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

// The header line and the counter of the cipher player, as two spans.
// The cipher player is the first player on the page. The key schedule is a second player below it, so
// every query for the cipher player starts from its header.
function headerSpans(): string[] {
  const header = document.querySelector(".player-header");
  return Array.from(header?.querySelectorAll("span") ?? []).map((span) =>
    (span.textContent ?? "").trim(),
  );
}

// The transport button of the cipher player, by its name. The key schedule has its own buttons with the
// same names, and it comes after the cipher player in the page.
function cipherButton(name: string, exact = false) {
  return page.getByRole("button", { name, exact }).first();
}

// The round strip chips of the cipher player.
function roundChips(): Element[] {
  return Array.from(
    document
      .querySelector(".round-strip")
      ?.querySelectorAll(".round-strip-item") ?? [],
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
  await render(<PageInRouter />);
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
  await render(<PageInRouter />);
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
  expect(overviewText()).toContain("No known quantum attack breaks AES.");
  // The power is a superscript, so the text reads 264 and the exponent sits in its own element.
  expect(overviewText()).toContain("about 264 steps");
  expect(document.querySelector("#overview sup")?.textContent).toBe("64");
  expect(overviewText()).toContain(
    "AES encrypts one 16-byte block at a time with a 128, 192 or 256-bit key.",
  );
});

test("the Round structure and Finite field arithmetic notes are closed by default", async () => {
  await render(<PageInRouter />);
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
  await render(<PageInRouter />);
  expect(headerSpans()).toEqual(["Encrypt, start", "Step 0 of 40"]);
  // What happens is said once, in the picture beside the grids (the cipher player has no side box for it).
  expect(document.querySelector(".op-stage__happens")?.textContent ?? "").toBe(
    "The 16 input bytes are loaded into the state, one column at a time.",
  );
  await expect
    .element(
      page.getByText(
        "The state at step 0 is the input, so each later value can be checked against it.",
      ),
    )
    .toBeVisible();
});

test("the round strip has 11 chips for AES-128, and names the current operation", async () => {
  await render(<PageInRouter />);
  expect(roundChips()).toHaveLength(11);
  const start = document.querySelector('.round-strip [aria-current="true"]');
  expect(start?.getAttribute("aria-label") ?? "").toContain("Start");

  await cipherButton("Step forward").click();
  await cipherButton("Step forward").click();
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
  await render(<PageInRouter />);
  await expect.element(cipherButton("Step forward")).toBeVisible();
  expect(document.querySelector(".tape-window")).toBeNull();
});

test("the keyboard map lists the AES rows", async () => {
  await render(<PageInRouter />);
  await cipherButton("Keyboard keys").click();
  await expect
    .element(page.getByText("Shift + Right arrow", { exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByText("Ctrl + Home, Ctrl + End in a grid"))
    .toBeVisible();
});

test("the Decrypt toggle carries the Appendix B ciphertext into the field and labels it Ciphertext", async () => {
  await render(<PageInRouter />);
  await cipherButton("Decrypt", true).click();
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
  await render(<PageInRouter />);
  await page.getByRole("combobox", { name: "Key size" }).click();
  await page.getByRole("option", { name: "AES-192, 12 rounds" }).click();
  await expect.poll(headerSpans).toContain("Step 0 of 48");
  expect(fieldValue("aes-key").replace(/ /g, "")).toBe(
    "000102030405060708090a0b0c0d0e0f1011121314151617",
  );
  expect(roundChips()).toHaveLength(13);
});

test("the AES-256 example has 56 operation steps and reports that it matches the published result", async () => {
  await render(<PageInRouter />);
  await page.getByRole("combobox", { name: "Example" }).click();
  await page
    .getByRole("option", { name: "FIPS 197 (2001) Appendix C.3, AES-256" })
    .click();
  // The input differs from the example, so the Replace input dialog asks first.
  await cipherButton("Replace input").click();
  await expect.poll(headerSpans).toContain("Step 0 of 56");
  await cipherButton("Go to end").click();
  await expect
    .element(page.getByText("Matches the published result.", { exact: false }))
    .toBeVisible();
});

test("an invalid plaintext shows its message and keeps the last valid results and the source line hidden", async () => {
  await render(<PageInRouter />);
  await page
    .getByRole("textbox", { name: "Plaintext", exact: true })
    .fill("abc");
  await expect.element(page.getByTestId("plaintext-message")).toBeVisible();
  expect(headerSpans()).toEqual(["Encrypt, start", "Step 0 of 40"]);
  expect(document.querySelector('[data-testid="aes-source"]')).toBeNull();
});

test("nothing scrolls sideways at 320, 375, 768, 1024 and 1280 px", async () => {
  await render(<PageInRouter />);
  for (const width of [320, 375, 768, 1024, 1280]) {
    await page.viewport(width, 900);
    await nextFrames();
    const doc = document.documentElement;
    expect(doc.scrollWidth, `document at ${width}px`).toBeLessThanOrEqual(
      doc.clientWidth,
    );
  }
});

// The Finite field arithmetic notes inside the player panel, which is the explanation column.
function playerNoteCount(): number {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".player-panel .aes-note__trigger"),
  ).filter(
    (trigger) => trigger.textContent?.trim() === "Finite field arithmetic",
  ).length;
}

test("the player names each operation beside its pseudocode line", async () => {
  await render(<PageInRouter />);
  await cipherButton("Step forward").click();
  await cipherButton("Step forward").click();
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, SubBytes");
  const names = Array.from(
    document.querySelectorAll<HTMLElement>(".pseudocode__name"),
  ).map((name) => name.textContent?.trim());
  // The SubBytes line already says SubBytes, so its label is not repeated (UI spec, pseudocode names).
  expect(names).not.toContain("SubBytes");
  expect(names).toContain("Start");
  expect(names).toContain("AddRoundKey");
  expect(
    document.querySelector('[data-line-id="loop"] .pseudocode__name'),
  ).toBeNull();
});

test("the finite field note appears in the explanation only on MixColumns steps", async () => {
  await render(<PageInRouter />);
  expect(playerNoteCount()).toBe(0);
  for (let step = 0; step < 4; step++) {
    await cipherButton("Step forward").click();
  }
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, MixColumns");
  expect(playerNoteCount()).toBe(1);
  await cipherButton("Step forward").click();
  await expect.poll(() => playerNoteCount()).toBe(0);
});

test("the last round's step shows the round-level pair that explains the missing MixColumns", async () => {
  await render(<PageInRouter />);
  await cipherButton("Go to end").click();
  await expect
    .poll(() => document.querySelector(".aes-round-pair")?.textContent ?? "")
    .toContain(
      "Round 10 has SubBytes, ShiftRows and AddRoundKey. It has no MixColumns.",
    );
});

test("the start picture names its input and its state, with the arrow between", async () => {
  await render(<PageInRouter />);
  // The page draws each state once, in its picture (UI spec: one before and after pair per step).
  const picture = document.querySelector<HTMLElement>(".op-picture");
  expect(picture?.querySelector(".op-picture__title")?.textContent).toBe(
    "Start",
  );
  const captions = Array.from(
    picture?.querySelectorAll<HTMLElement>(".op-stage__name") ?? [],
  ).map((caption) => caption.textContent?.trim());
  expect(captions).toEqual(["Input bytes, in order", "State after Start"]);
  expect(picture?.querySelector(".op-stage__arrow")).not.toBeNull();
  expect(document.querySelectorAll(".aes-state")).toHaveLength(0);
});

test("the header stays one row at 320 px, with its options at 44 px or more", async () => {
  await page.viewport(320, 900);
  // The site header and the theme switch come from the root layout, so the test renders them as it does.
  await render(
    <header className="site-header">
      <ThemeSwitch />
    </header>,
  );
  await nextTick();
  const header = document.querySelector<HTMLElement>(".site-header");
  const items = Array.from(
    document.querySelectorAll<HTMLElement>(".theme-switch__item"),
  );
  if (header === null || items.length !== 3) {
    throw new Error("the site header or the theme switch is not rendered");
  }
  expect(header.getBoundingClientRect().height).toBeLessThanOrEqual(56);
  const tops = new Set(
    items.map((item) => Math.round(item.getBoundingClientRect().top)),
  );
  expect(tops.size).toBe(1);
  for (const item of items) {
    const rect = item.getBoundingClientRect();
    expect(rect.height).toBeGreaterThanOrEqual(44);
    expect(rect.width).toBeGreaterThanOrEqual(44);
  }
  expect(
    items.map(
      (item) => item.getAttribute("aria-label") ?? item.textContent?.trim(),
    ),
  ).toEqual(["System", "Light", "Dark"]);
});

test("the pseudocode wraps at 320 px, so no line is cut off", async () => {
  await page.viewport(320, 900);
  await render(<PageInRouter />);
  await nextTick();
  const panel = document.querySelector<HTMLElement>(".pseudocode");
  if (panel === null) {
    throw new Error("the pseudocode panel is not rendered");
  }
  expect(panel.scrollWidth).toBeLessThanOrEqual(panel.clientWidth);
  for (const code of Array.from(
    document.querySelectorAll<HTMLElement>(".pseudocode__code"),
  )) {
    expect(code.scrollWidth, code.textContent ?? "").toBeLessThanOrEqual(
      code.clientWidth,
    );
  }
});

// Each key sample is one line of text in its format, long enough to need more than one line.
const KEY_SAMPLES: readonly string[] = [
  "00 11 22 33 44 55 66 77 88 99 aa bb cc dd ee ff",
  "00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff",
  "00000000 00010001 00100010 00110011 01000100 01010101 01100110 01110111 10001000 10011001 10101010 10111011 11001100 11011101 11101110 11111111",
  "AAECAwQFBgcICQoLDA0ODxAREhMUFRYXGBkaGxwdHh8=",
];

test("the key shows every character at 320 and 1280 px, for each size and format", async () => {
  await render(<PageInRouter />);
  for (const width of [320, 1280]) {
    await page.viewport(width, 900);
    for (const sample of KEY_SAMPLES) {
      await page
        .getByRole("textbox", { name: "Key", exact: true })
        .fill(sample);
      await nextTick();
      const key = document.getElementById("aes-key");
      if (!(key instanceof HTMLTextAreaElement)) {
        throw new Error("the key field is not rendered");
      }
      expect(
        key.scrollHeight,
        `key at ${width}px: ${sample}`,
      ).toBeLessThanOrEqual(key.clientHeight + 1);
    }
  }
});

// One frame, so the layout of the latest change is measured.
function nextTick(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });
}

test("Worked step panel present", async () => {
  await render(<PageInRouter />);
  // Step 0 is the start, which has no formula, so the panel is not drawn at all.
  expect(document.querySelector(".worked-step")).toBeNull();
  await cipherButton("Step forward", true).click();
  // Step 1 is the first step with a formula, so the panel appears with its heading and both formulas.
  await expect.poll(() => headerSpans()[1]).toBe("Step 1 of 40");
  await expect
    .poll(() => document.querySelector(".worked-step .heading")?.textContent)
    .toBe("Worked step");
  expect(
    document.querySelectorAll(".worked-step .worked-step__formula").length,
  ).toBeGreaterThan(0);
});
