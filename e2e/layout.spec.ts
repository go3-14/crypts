import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 320, height: 800 } });

test("layout at 320px: no sideways page scroll, and the formula panel scrolls inside its own box", async ({
  page,
}) => {
  await page.goto("ciphers/vigenere");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vigenère cipher" }),
  ).toBeVisible();

  const pageWidth = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    viewport: window.innerWidth,
  }));
  expect(pageWidth.scroll).toBeLessThanOrEqual(pageWidth.viewport);

  // The worked step only appears after the first letter step, so step forward once.
  await page.getByRole("button", { name: "Step forward" }).click();
  const formula = page.locator(".worked-step__formula").first();
  await expect(formula.locator(".katex").first()).toBeVisible();
  const panel = await formula.evaluate((node) => ({
    overflowX: getComputedStyle(node).overflowX,
    scroll: node.scrollWidth,
    client: node.clientWidth,
  }));
  expect(panel.overflowX).toBe("auto");
  expect(panel.scroll).toBeGreaterThanOrEqual(panel.client);
});
