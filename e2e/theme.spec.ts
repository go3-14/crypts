import { expect, test, type Page } from "@playwright/test";

async function bodyBackground(page: Page): Promise<string> {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor);
}

test.describe("SITE-05: theme choice", () => {
  test.use({ colorScheme: "dark" });

  test("with the system in dark mode and no stored choice, the page is dark", async ({
    page,
  }) => {
    await page.goto("");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect.poll(() => bodyBackground(page)).toBe("rgb(15, 15, 17)");
  });

  test("Light is stored, survives a reload, and System removes the data-theme attribute", async ({
    page,
  }) => {
    await page.goto("");
    const themeGroup = page.getByRole("group", { name: "Theme" });
    await themeGroup.getByRole("button", { name: /Light/ }).click();

    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect.poll(() => bodyBackground(page)).toBe("rgb(255, 255, 255)");
    await expect
      .poll(() => page.evaluate(() => localStorage.getItem("crypts-theme")))
      .toBe("light");

    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect.poll(() => bodyBackground(page)).toBe("rgb(255, 255, 255)");

    await page
      .getByRole("group", { name: "Theme" })
      .getByRole("button", { name: /System/ })
      .click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme");
  });
});
