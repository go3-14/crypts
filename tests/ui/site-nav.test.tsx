import { afterEach, beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import App from "../../app/root";

// The real site shell (header, theme switch, phone links row and the page outlet), with one page body.
function Shell() {
  return (
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<App />}>
          <Route path="/" element={<p id="page-body">Page body</p>} />
        </Route>
      </Routes>
    </MemoryRouter>
  );
}

function siteHeader(): HTMLElement {
  const el = document.querySelector<HTMLElement>("header.site-header");
  if (!el) throw new Error("missing site header");
  return el;
}

// The theme switch is inside a fieldset that is disabled until the page hydrates. Wait for that
// before a test clicks it.
async function waitForHydration(): Promise<void> {
  await expect
    .poll(() =>
      document.querySelector(".hydration-gate")?.getAttribute("data-hydrated"),
    )
    .toBe("true");
}

beforeEach(async () => {
  await page.viewport(1280, 800);
  window.scrollTo(0, 0);
});

afterEach(() => {
  window.localStorage.removeItem("crypts-theme");
  delete document.documentElement.dataset.theme;
});

test("the desktop header links Attacks and Lab go to /attacks and /lab, before the theme switch", async () => {
  await render(<Shell />);
  const attacks = page.getByRole("link", { name: "Attacks", exact: true });
  const lab = page.getByRole("link", { name: "Lab", exact: true });
  await expect.element(attacks).toHaveAttribute("href", "/attacks");
  await expect.element(lab).toHaveAttribute("href", "/lab");

  const nav = page.getByRole("navigation", { name: "Site" });
  await expect.element(nav).toBeVisible();
  const navElement = nav.element();
  const themeSwitch = document.querySelector(".theme-switch");
  if (!themeSwitch) throw new Error("missing theme switch");
  // The links come after the wordmark and before the theme switch in the tab order.
  expect(
    navElement.compareDocumentPosition(themeSwitch) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("the site header is 56 pixels high on desktop", async () => {
  await render(<Shell />);
  await expect
    .element(page.getByRole("link", { name: "Attacks", exact: true }))
    .toBeVisible();
  expect(siteHeader().getBoundingClientRect().height).toBe(56);
  expect(getComputedStyle(siteHeader()).height).toBe("56px");
});

test("the theme switch is present and still sets the colour scheme", async () => {
  await render(<Shell />);
  await waitForHydration();
  await page.getByRole("button", { name: "Dark", exact: true }).click();
  expect(document.documentElement.dataset.theme).toBe("dark");
  await page.getByRole("button", { name: "System", exact: true }).click();
  expect(document.documentElement.dataset.theme).toBeUndefined();
});

// The phone links row is the second row, first in the page content (inside main, before the outlet).
function phoneRow(): HTMLElement {
  const el = document.querySelector<HTMLElement>(
    'nav[aria-label="Site links"]',
  );
  if (!el) throw new Error("missing phone links row");
  return el;
}

function desktopNav(): HTMLElement {
  const el = document.querySelector<HTMLElement>('nav[aria-label="Site"]');
  if (!el) throw new Error("missing desktop header links");
  return el;
}

test("on a phone the links row sits inside main before the page content, not in the header", async () => {
  await page.viewport(320, 800);
  await render(<Shell />);
  const row = phoneRow();
  const main = document.querySelector("main");
  const body = document.getElementById("page-body");
  if (!main || !body) throw new Error("missing main or page body");
  expect(main.contains(row)).toBe(true);
  expect(siteHeader().contains(row)).toBe(false);
  expect(main.firstElementChild).toBe(row);
  expect(
    row.compareDocumentPosition(body) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
});

test("the phone links row is 44 pixels high, its links are at least 44 pixels, and it does not stick", async () => {
  await page.viewport(320, 800);
  await render(<Shell />);
  await expect
    .element(page.getByRole("link", { name: "Attacks", exact: true }))
    .toBeVisible();
  const row = phoneRow();
  expect(row.getBoundingClientRect().height).toBe(44);
  const position = getComputedStyle(row).position;
  expect(position).not.toBe("sticky");
  expect(position).not.toBe("fixed");
  for (const link of row.querySelectorAll("a")) {
    expect(link.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  }
});

test("at 320 pixels the links fit their row, the page does not scroll sideways, and the theme switch is not covered", async () => {
  await page.viewport(320, 800);
  await render(<Shell />);
  await waitForHydration();
  await expect
    .element(page.getByRole("link", { name: "Attacks", exact: true }))
    .toBeVisible();

  const root = document.documentElement;
  expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);

  const themeSwitch = document.querySelector<HTMLElement>(".theme-switch");
  if (!themeSwitch) throw new Error("missing theme switch");
  const switchRect = themeSwitch.getBoundingClientRect();
  expect(switchRect.right).toBeLessThanOrEqual(320);
  const hit = document.elementFromPoint(
    switchRect.left + switchRect.width / 2,
    switchRect.top + switchRect.height / 2,
  );
  expect(hit && themeSwitch.contains(hit)).toBe(true);
  expect(switchRect.bottom).toBeLessThanOrEqual(56);

  const rowRect = phoneRow().getBoundingClientRect();
  expect(rowRect.top).toBeGreaterThanOrEqual(56);
  for (const link of phoneRow().querySelectorAll("a")) {
    expect(link.getBoundingClientRect().right).toBeLessThanOrEqual(320);
  }
});

test("only one links row is shown at each width, and the header stays 56 pixels high", async () => {
  await render(<Shell />);
  for (const width of [320, 360, 639, 640, 768, 1280]) {
    await page.viewport(width, 800);
    const desktopHidden = getComputedStyle(desktopNav()).display === "none";
    const phoneHidden = getComputedStyle(phoneRow()).display === "none";
    // The phone row shows below 640px and the header row from 640px up.
    expect(desktopHidden, `desktop row hidden at ${width}px`).toBe(width < 640);
    expect(phoneHidden, `phone row hidden at ${width}px`).toBe(width >= 640);
    expect(
      siteHeader().getBoundingClientRect().height,
      `header at ${width}px`,
    ).toBe(56);
    // A hidden row is not in the accessibility tree, so each link is exposed once.
    expect(
      page.getByRole("link", { name: "Attacks", exact: true }).elements()
        .length,
      `exposed Attacks links at ${width}px`,
    ).toBe(1);
  }
});
