import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import type { ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Avalanche } from "../../../app/algorithms/aes/ui/Avalanche";

// The published FIPS 197 vectors: Appendix B for AES-128, and Appendix C.2 for AES-192.
function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

const B_KEY = fromHex("2b7e151628aed2a6abf7158809cf4f3c");
const B_BLOCK = fromHex("3243f6a8885a308d313198a2e0370734");
const C2_KEY = fromHex("000102030405060708090a0b0c0d0e0f1011121314151617");
const C_BLOCK = fromHex("00112233445566778899aabbccddeeff");

// The widths the UI spec names, and the page gutter the layout keeps on each side.
const WIDTHS = [320, 375, 768, 1024, 1280];
const GUTTER = 16;

function bodyText(): string {
  return document.body.textContent ?? "";
}

// Waits until the page shows the text, since the view updates after each interaction.
async function expectText(text: string): Promise<void> {
  await vi.waitFor(() => {
    expect(bodyText()).toContain(text);
  });
}

function button(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent === label,
  );
  if (found === undefined) {
    throw new Error(`no button named ${label}`);
  }
  return found;
}

function bitInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(
    'input[aria-label="Bit"]',
  );
  if (input === null) {
    throw new Error("no Bit number field");
  }
  return input;
}

// The text of the range line the Bit field points at. Its id comes from useId, so it is looked up
// by id and never built into a selector.
function rangeText(): string {
  const id = bitInput().getAttribute("aria-describedby") ?? "";
  return document.getElementById(id)?.textContent ?? "";
}

function statusText(): string {
  return document.querySelector('[role="status"]')?.textContent ?? "";
}

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`no element for ${selector}`);
  }
  return found;
}

// The enlarged grid's 128 bit cells in bit order.
function enlargedCells(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      ".avalanche__enlarged .bits-view__cell",
    ),
  );
}

// Lets the browser apply a viewport change and lay the page out again.
async function settle(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

// The panel sits inside the page gutter, as it does on the site.
function withGutter(child: ReactNode) {
  return (
    <div style={{ padding: GUTTER, boxSizing: "border-box" }}>{child}</div>
  );
}

test("the default flip is input bit 0 and changes one bit at round 0", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  await expectText("Round 0 changes 1 bit");
  expect(bodyText()).not.toContain("Round 0 changes 0 bits");
  expect(bodyText()).toContain(
    "Round 0 changes exactly one bit: the flipped bit, because round 0 is only an XOR.",
  );
  expect(bitInput().value).toBe("0");
});

test("the polite region names the flip and the real count", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped input bit 0. 1 of 128 bits changed after round 0.",
    );
  });
});

test("a key flip at bit 128 with a 24-byte key changes no bits at round 0", async () => {
  await render(
    withGutter(<Avalanche cipherKey={C2_KEY} block={C_BLOCK} keySize={192} />),
  );
  button("Key").click();
  await expectText("Round 0 changes 1 bit");
  await userEvent.fill(bitInput(), "128");
  await expectText("Round 0 changes 0 bits");
  expect(bodyText()).toContain(
    "Round 0 changes no bits: this key bit is not part of round key 0.",
  );
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped key bit 128. 0 of 128 bits changed after round 0.",
    );
  });
});

test("the caption and the not-proof sentence are visible", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  expect(bodyText()).toContain(
    "Measured for this input and this flip. Structure (could affect) is a separate view.",
  );
  expect(bodyText()).toContain("Good diffusion is not proof of security.");
});

test("the table alternative lists every round for AES-128", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  await vi.waitFor(() => {
    expect(document.querySelectorAll("table tbody tr")).toHaveLength(11);
  });
});

test("the round selectors carry their counts out of 128", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  // The round selectors are the only gridcells that carry the round class, so the bit cells
  // inside each small picture are not counted here.
  await vi.waitFor(() => {
    expect(document.querySelectorAll(".avalanche__round")).toHaveLength(11);
  });
  expect(bodyText()).toContain("1 of 128");
});

test("a typed bit past the input range stays visible, is clamped for the view, and the field says so", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  await userEvent.fill(bitInput(), "200");
  bitInput().blur();
  await vi.waitFor(() => {
    expect(rangeText()).toBe(
      "Allowed: 0 to 127. 200 is outside that range, so the view uses bit 127.",
    );
  });
  // The typed value is not replaced without a word, so the learner can see what they typed.
  expect(bitInput().value).toBe("200");
  expect(bitInput().className).toContain("avalanche__bit-input--invalid");
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped input bit 127. 1 of 128 bits changed after round 0.",
    );
  });
});

test("the allowed range is shown next to the field for a valid bit", async () => {
  await render(
    withGutter(<Avalanche cipherKey={C2_KEY} block={C_BLOCK} keySize={192} />),
  );
  button("Key").click();
  await vi.waitFor(() => {
    expect(rangeText()).toBe("Allowed: 0 to 191.");
  });
  expect(bitInput().className).not.toContain("avalanche__bit-input--invalid");
});

test("changed bits take the fill and unchanged bits keep no fill, with a 250ms transition", async () => {
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  await vi.waitFor(() => {
    expect(enlargedCells()).toHaveLength(128);
  });
  const cells = enlargedCells();
  // Input bit 0 is the only changed bit at round 0, but the enlarged grid shows round 0 first.
  const changed = cells[0];
  const unchanged = cells[1];
  if (changed === undefined || unchanged === undefined) {
    throw new Error("the enlarged grid has no cells");
  }
  expect(changed.className).toContain("bits-view__cell--changed");
  expect(changed.textContent).toBe("1");
  expect(getComputedStyle(changed).backgroundColor).not.toBe(
    "rgba(0, 0, 0, 0)",
  );
  expect(unchanged.className).toContain("bits-view__cell--unchanged");
  expect(unchanged.textContent).toBe("0");
  expect(getComputedStyle(unchanged).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(unchanged).borderTopStyle).toBe("dotted");
  expect(getComputedStyle(changed).transitionDuration).toBe("0.25s");
});

for (const width of WIDTHS) {
  test(`at ${width}px nothing scrolls sideways and the cell sizes match the spec`, async () => {
    await page.viewport(width, 900);
    await render(
      withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
    );
    await settle();
    await vi.waitFor(() => {
      expect(enlargedCells()).toHaveLength(128);
    });

    const root = document.documentElement;
    expect(root.scrollWidth, "page scroll width").toBeLessThanOrEqual(
      root.clientWidth,
    );
    const panel = element(".avalanche");
    expect(panel.scrollWidth, "panel scroll width").toBeLessThanOrEqual(
      panel.clientWidth,
    );

    const phone = width < 640;
    const cell = enlargedCells()[0]?.getBoundingClientRect();
    expect(cell?.width).toBe(phone ? 12 : 16);
    const row = element(".avalanche__enlarged .bits-view__row");
    // Sixteen cells with 15 gaps of 4px: 252px on phone, 316px from 640px up.
    expect(Math.round(row.getBoundingClientRect().width)).toBe(
      phone ? 252 : 316,
    );

    const small = element(".avalanche__round .bits-view__cell");
    expect(small.getBoundingClientRect().width).toBe(8);
    const smallRow = element(".avalanche__round .bits-view__row");
    expect(Math.round(smallRow.getBoundingClientRect().width)).toBe(128);
  });
}

test("the table is collapsed on desktop until opened, and shown on phone", async () => {
  await page.viewport(1024, 900);
  await render(
    withGutter(<Avalanche cipherKey={B_KEY} block={B_BLOCK} keySize={128} />),
  );
  await settle();
  const wrap = element(".avalanche__table-wrap");
  expect(getComputedStyle(wrap).display).toBe("none");
  const toggle = button("Changed bits by round");
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  toggle.click();
  await vi.waitFor(() => {
    expect(getComputedStyle(wrap).display).not.toBe("none");
  });
  expect(toggle.getAttribute("aria-expanded")).toBe("true");

  await page.viewport(375, 900);
  await settle();
  expect(getComputedStyle(element(".avalanche__table-toggle")).display).toBe(
    "none",
  );
  expect(getComputedStyle(wrap).display).toBe("block");
  await page.viewport(1280, 900);
});
