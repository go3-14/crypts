import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import CaesarPage from "../../app/algorithms/caesar/page";

// The page is mounted directly, not through the cipher route, so the catalogue flag for caesar stays
// off and the test still reaches the page. The route is what the flag controls.
async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/caesar"]}>
      <CaesarPage />
    </MemoryRouter>,
  );
}

test("the page title is Caesar cipher, with the subtitle and the Broken status", async () => {
  await renderPage();
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Caesar cipher" }))
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        "Shift every letter by the same amount. The key is one of 26 shifts.",
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText("Broken").first()).toBeVisible();
});

test("the four sections appear in order: Overview, How it works, What it leaks, How it breaks", async () => {
  await renderPage();
  const headings = Array.from(
    document.querySelectorAll("section.page-section > h2"),
  ).map((heading) => heading.textContent?.trim());
  expect(headings).toEqual([
    "Overview",
    "How it works",
    "What it leaks",
    "How it breaks",
  ]);
  const ids = Array.from(document.querySelectorAll("section.page-section")).map(
    (section) => section.id,
  );
  expect(ids).toEqual([
    "overview",
    "how-it-works",
    "what-it-leaks",
    "how-it-breaks",
  ]);
});

test("the working example fills the tape, and the wheel reads Shift 3 (D). H becomes K.", async () => {
  await renderPage();
  const plaintext = document.getElementById("text-input");
  expect(plaintext).toBeInstanceOf(HTMLTextAreaElement);
  expect(
    (plaintext as HTMLTextAreaElement).value.startsWith("It is a truth"),
  ).toBe(true);
  await expect
    .element(page.getByRole("slider", { name: "Shift", exact: true }))
    .toHaveAttribute("aria-valuetext", "Shift 3 (D). H becomes K.");
  await expect
    .element(page.getByTestId("shift-readout"))
    .toHaveTextContent("Shift 3 (D). H becomes K.");
  const header = page
    .getByText("Encrypt, step 0 of", { exact: false })
    .element();
  expect(header.textContent ?? "").toMatch(/letter 0 of 300$/);
});

test("the Encrypt mode is the default, and the page shows the source line with no key", async () => {
  await renderPage();
  await expect
    .element(page.getByRole("button", { name: "Encrypt", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  const source = document.querySelector('[data-testid="example-source"]');
  expect(source?.textContent).toContain("Project Gutenberg, eBook 1342");
  expect(source?.textContent).toContain("Public domain in the United States");
});

test("the page shows no ranking before Rank all 26 shifts is pressed", async () => {
  await renderPage();
  await expect
    .element(page.getByRole("button", { name: "Rank all 26 shifts" }))
    .toBeVisible();
  expect(
    document.querySelector('table[aria-label="Ranked candidate keys"]'),
  ).toBeNull();
  expect(document.body.textContent ?? "").not.toMatch(
    /All 26 shifts, ranked by fit/,
  );
});

test("the wheel in the step player outlines the current pair, stays at the shift, and clears between letters", async () => {
  await renderPage();
  const wheel = () =>
    document.querySelector<SVGSVGElement>("#how-it-works svg.shift-wheel");
  const pair = () =>
    wheel()?.querySelector("[data-current]")?.getAttribute("data-current") ??
    null;
  const turn = () =>
    wheel()?.querySelector<SVGGElement>(".shift-wheel__cipher")?.style
      .transform;

  const before = turn();
  expect(pair()).toBeNull();
  const forward = page.getByRole("button", { name: "Step forward" });
  // "It is": I, t, then a space, which has no pair.
  await forward.click();
  await expect.poll(pair).toBe("IL");
  await forward.click();
  await expect.poll(pair).toBe("TW");
  expect(turn()).toBe(before);
  await forward.click();
  await expect.poll(pair).toBeNull();
});

test("in Decrypt mode the outlined pair is still plaintext over ciphertext", async () => {
  await renderPage();
  await page.getByRole("button", { name: "Decrypt", exact: true }).click();
  await page.getByRole("button", { name: "Step forward" }).click();
  // Ciphertext I with shift 3 gives plaintext F, so F sits over I.
  await expect
    .poll(() =>
      document
        .querySelector("#how-it-works [data-current]")
        ?.getAttribute("data-current"),
    )
    .toBe("FI");
});
