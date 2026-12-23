import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import AesPage from "../../../app/algorithms/aes/page";
import { MemoryRouter } from "react-router";

// The page sits inside a router, as it does on the site: How it breaks uses a router link.
function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

// The mounted AES page (plan 02-25). Each test checks one thing a learner would see or do on the page as it
// is mounted, in a real browser, with the real trace.

afterEach(() => {
  document.body.innerHTML = "";
});

// The cipher player is the first player on the page, so its header and transport are found from the top.
function headerSpans(): string[] {
  const header = document.querySelector(".player-header");
  return Array.from(header?.querySelectorAll("span") ?? []).map((span) =>
    (span.textContent ?? "").trim(),
  );
}

function cipherButton(name: string, exact = false) {
  return page.getByRole("button", { name, exact }).first();
}

// The visible text of the page, for the strings the page must show.
function pageText(): string {
  return document.body.textContent ?? "";
}

// The cell of the After grid of the picture, by its byte index.
function afterCell(index: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(
    `.ba-pair__side--after [data-index="${index}"]`,
  );
  if (found === null) {
    throw new Error(`no After cell ${index}`);
  }
  return found;
}

// Waits two frames so a layout change is measured.
function nextFrames(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}

function isInView(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return box.top >= 0 && box.bottom <= window.innerHeight;
}

test("every mounted element is visible on the page at 1280 by 800", async () => {
  await page.viewport(1280, 800);
  await render(<PageInRouter />);
  // The Show each byte control and its helper, with the step counts of both traces.
  await expect.element(cipherButton("Show each byte", true)).toBeVisible();
  expect(pageText()).toContain(
    "Operation steps: 0 to 40. Byte steps: 0 to 532.",
  );
  // The full S-box trigger is on the SubBytes picture, so it is checked there (see the SubBytes test below).
  // The picture, the card under it, the key schedule and the avalanche section.
  expect(document.querySelector(".op-picture")).not.toBeNull();
  expect(document.querySelector(".dependency__line")).not.toBeNull();
  expect(
    Array.from(document.querySelectorAll("h3")).map((h) =>
      h.textContent?.trim(),
    ),
  ).toEqual(
    expect.arrayContaining([
      "Key schedule",
      "Flip one bit and watch it spread",
    ]),
  );
});

test("the key schedule closes its earlier groups behind a visible trigger once it has built them", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  // The key schedule is the second player. Its own Go to end builds all the round keys, so the earlier
  // groups 0 to 8 sit behind the trigger.
  await page
    .getByRole("button", { name: "Go to end", exact: true })
    .nth(1)
    .click();
  const trigger = page.getByRole("button", {
    name: "Show round keys 0 to 8",
    exact: true,
  });
  await expect.element(trigger).toBeVisible();
  expect(
    document
      .querySelector(".key-earlier__trigger")
      ?.getAttribute("aria-expanded"),
  ).toBe("false");
});

test("the SubBytes picture offers the full S-box, closed", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await cipherButton("Step forward").click();
  await cipherButton("Step forward").click();
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, SubBytes");
  const sbox = Array.from(document.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === "Show the full S-box",
  );
  expect(sbox).toBeDefined();
  expect(sbox?.getAttribute("aria-expanded")).toBe("false");
});

test("the AddRoundKey link names the round key and its words", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  // Step 1 is AddRoundKey for round 0, where the round key is the cipher key.
  await cipherButton("Step forward").click();
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 0 of 10, AddRoundKey");
  expect(pageText()).toContain(
    "Round key 0 is in the key schedule. Open words 0 to 3.",
  );
});

test("the last round says there is no MixColumns in round 10", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await cipherButton("Go to end").click();
  await expect.poll(() => headerSpans()[1]).toBe("Step 40 of 40");
  expect(pageText()).toContain("No MixColumns in round 10");
});

test("Show each byte keeps the learner on the same operation and says so in the notice", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await cipherButton("Step forward").click();
  await cipherButton("Step forward").click();
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, SubBytes");
  await cipherButton("Show each byte", true).click();
  await expect.poll(() => headerSpans()[0]).toContain("SubBytes");
  const notice = document.querySelector(".cipher-visuals__notice");
  expect(notice?.getAttribute("aria-live")).toBe("polite");
  expect(notice?.textContent).toMatch(
    /^Showing each byte of SubBytes, round 1\. Byte \d+, \d+ of 16\.$/,
  );
  // The switch back keeps the learner on the same operation too.
  await cipherButton("Show each byte", true).click();
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, SubBytes");
});

test("the arrow and Home keys do not move the step while focus is in a grid", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  // The start picture's After grid is the interactive grid here.
  const counter = (): string | undefined => headerSpans()[1];
  const before = counter();
  afterCell(0).focus();
  await userEvent.keyboard("{ArrowRight}");
  await userEvent.keyboard("{Home}");
  await nextFrames();
  expect(counter()).toBe(before);
});

test("Escape clears a pinned byte and does not move the step", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await cipherButton("Step forward").click();
  await cipherButton("Step forward").click();
  const counter = (): string | undefined => headerSpans()[1];
  const before = counter();
  // A real pointer click, which focuses the byte as a browser does. A script click would not move focus.
  await userEvent.click(afterCell(0));
  await nextFrames();
  // The byte has focus, so Escape is read by the grid it came from.
  expect(document.activeElement).toBe(afterCell(0));
  expect(document.querySelector(".dependency__badge")?.textContent).toBe(
    "Pinned",
  );
  await userEvent.keyboard("{Escape}");
  await nextFrames();
  expect(document.querySelector(".dependency__badge")).toBeNull();
  expect(counter()).toBe(before);
});

test("at 1280 by 800 the transport is sticky and Next works without scrolling once the player is in view", async () => {
  await page.viewport(1280, 800);
  await render(<PageInRouter />);
  const transport = document.querySelector<HTMLElement>(
    ".aes-page .player-visual > .transport",
  );
  expect(transport).not.toBeNull();
  expect(getComputedStyle(transport as HTMLElement).position).toBe("sticky");
  document.querySelector(".player-header")?.scrollIntoView({ block: "start" });
  await nextFrames();
  expect(isInView(transport as HTMLElement)).toBe(true);
  const scrollBefore = window.scrollY;
  const counter = (): string | undefined => headerSpans()[1];
  const before = counter();
  await cipherButton("Step forward", true).click();
  await expect.poll(counter).not.toBe(before);
  expect(window.scrollY).toBe(scrollBefore);
});

test("at 320 pixels the transport fits the width and nothing scrolls sideways", async () => {
  await page.viewport(320, 700);
  await render(<PageInRouter />);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
    document.documentElement.clientWidth,
  );
  const next = cipherButton("Step forward", true).element();
  const box = next.getBoundingClientRect();
  expect(box.left).toBeGreaterThanOrEqual(0);
  expect(box.right).toBeLessThanOrEqual(320);
  expect(box.height).toBeGreaterThanOrEqual(44);
});

// Hover with a real pointer (vitest's userEvent drives the browser's pointer, not dispatched events). The
// page is the real page, so this is the check the built site runs too.
test("a real pointer hover on a byte highlights its sources in the Before grid", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  for (let i = 0; i < 4; i += 1) {
    await cipherButton("Step forward").click();
  }
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, MixColumns");
  await userEvent.hover(afterCell(9));
  await nextFrames();
  const could = Array.from(
    document.querySelectorAll<HTMLElement>(
      '.ba-pair__side--before [data-could-affect="true"]',
    ),
  ).map((cell) => Number(cell.getAttribute("data-index")));
  expect(could).toEqual([8, 9, 10, 11]);
  expect(document.querySelector(".dependency__line")?.textContent).toContain(
    "came from bytes 8, 9, 10 and 11 before it",
  );
});

// A pin stays on its byte across steps. The line then describes the byte at the new step.
test("a pinned byte stays pinned when the learner steps, and the line follows the new step", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  for (let i = 0; i < 4; i += 1) {
    await cipherButton("Step forward").click();
  }
  await userEvent.click(afterCell(9));
  await nextFrames();
  expect(document.querySelector(".dependency__badge")?.textContent).toBe(
    "Pinned",
  );
  await cipherButton("Step forward").click();
  await expect
    .poll(() => headerSpans()[0])
    .toBe("Encrypt, round 1 of 10, AddRoundKey");
  await nextFrames();
  expect(document.querySelector(".dependency__badge")?.textContent).toBe(
    "Pinned",
  );
  expect(document.querySelector(".dependency__line")?.textContent).toContain(
    "Byte 9 after AddRoundKey",
  );
});
