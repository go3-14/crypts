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
