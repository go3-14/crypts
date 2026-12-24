import { expect, test } from "@playwright/test";

// The host serves each page under its file name too. The page must show once, under its own address.
for (const { file, address, heading } of [
  { file: "lab.html", address: "/crypts/lab", heading: "Text analysis lab" },
  { file: "attacks.html", address: "/crypts/attacks", heading: "Attacks" },
  {
    file: "ciphers/caesar.html",
    address: "/crypts/ciphers/caesar",
    heading: "Caesar cipher",
  },
]) {
  test(`${file} shows one page and drops .html from the address`, async ({
    page,
  }) => {
    await page.goto(`${file}#section`);
    await expect(
      page.getByRole("heading", { level: 1, name: heading, exact: true }),
    ).toHaveCount(1);
    // The theme switch works only once the page is interactive, so a second copy would be there by now.
    await page.getByRole("button", { name: "Dark" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator(".site-header")).toHaveCount(1);
    const url = new URL(page.url());
    expect(url.pathname).toBe(address);
    expect(url.hash).toBe("#section");
  });
}

for (const { row, attack } of [
  { row: "known-plaintext", attack: "Known plaintext" },
  { row: "brute-force", attack: "Brute force" },
  { row: "column-frequency", attack: "Ciphertext only" },
]) {
  test(`the Vigenere link to ${row} selects the ${attack} attack`, async ({
    page,
  }) => {
    await page.goto("attacks");
    await page.locator(`a[href$="vigenere#demo-${row}"]`).click();
    await expect(
      page
        .getByRole("group", { name: "Attack", exact: true })
        .getByRole("button", { name: attack }),
    ).toHaveAttribute("aria-pressed", "true", { timeout: 30_000 });
    await expect(page.locator(`#demo-${row}`)).toBeInViewport();
  });
}

test("the lab chart text is at least 11 pixels on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("lab");
  for (const chart of [".lab-letters svg", ".lab-autocorrelation svg"]) {
    const smallest = () =>
      page.locator(chart).evaluateAll((all) =>
        Math.min(
          ...all.flatMap((svg) =>
            [...svg.querySelectorAll("text")].map((text) => {
              const scale = (text as SVGTextElement).getScreenCTM()?.a ?? 0;
              return scale * parseFloat(getComputedStyle(text).fontSize);
            }),
          ),
        ),
      );
    await expect.poll(smallest, chart).toBeGreaterThanOrEqual(11);
    await expect.poll(smallest, chart).toBeLessThan(30);
  }
});
