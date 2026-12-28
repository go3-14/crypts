// The reason links of the identification section set the lab's views (plan 04-49, UI-SPEC Reason links and view
// state). A link sets its view in the page state, and the address is never written.
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import LabRoute from "../../app/routes/lab";

async function renderLab() {
  await render(
    <MemoryRouter initialEntries={["/lab"]}>
      <Routes>
        <Route path="/lab" element={<LabRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function pressedInSection(id: string, label: string): boolean {
  const section = document.getElementById(id);
  const button = Array.from(section?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  return button?.hasAttribute("data-pressed") ?? false;
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("a reason link opens the digram view it names and leaves the address alone", async () => {
  await renderLab();
  const before = window.location.href;
  await page
    .getByRole("link", {
      name: "Digram heatmap, Blocks of two from letter 2",
      exact: true,
    })
    .click();
  expect(pressedInSection("digrams", "Blocks of two from letter 2")).toBe(true);
  expect(window.location.href).toBe(before);
});

test("a reason link to the letter order opens Largest first", async () => {
  await renderLab();
  await page
    .getByRole("link", {
      name: "Letter frequencies, Largest first",
      exact: true,
    })
    .click();
  expect(pressedInSection("letters", "Largest first")).toBe(true);
});

test("Largest first says the dashed line is English sorted the same way, not the same letters", async () => {
  await renderLab();
  await page
    .getByRole("link", {
      name: "Letter frequencies, Largest first",
      exact: true,
    })
    .click();
  await expect
    .element(
      page.getByText(
        "The dashed line shows English letter frequencies sorted the same way, not the same letters.",
        {
          exact: false,
        },
      ),
    )
    .toBeVisible();
});
