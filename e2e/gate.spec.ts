import { expect, test, type Locator, type Page } from "@playwright/test";

// The hydration gate (app/ui/HydrationGate.tsx) closes every control in the page until the script has run.
// These tests hold the script back, so the gate stays closed while the learner clicks.

const FINISHED_LINE =
  /^The attack used 513 chosen plaintexts and took .+ in this browser\.$/;

function cipherTransport(page: Page, name: string): Locator {
  return page.getByRole("button", { name, exact: true }).first();
}

// Holds every script of the page until release() is called. The document itself is not held.
function holdScripts(page: Page): { release: () => void } {
  let release!: () => void;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  void page.route("**/assets/*.js", async (route) => {
    await released;
    await route.continue();
  });
  return { release };
}

// The computed look of every control in the gate that a learner can see. The cursor is left out, since it is
// meant to change. Each control is keyed by its tag, label and text, so the closed and the open lists
// can be matched one to one, whatever their order.
async function controlLooks(page: Page): Promise<Record<string, string>> {
  return page.evaluate(() => {
    const looks: Record<string, string> = {};
    for (const element of Array.from(
      document.querySelectorAll<HTMLElement>(
        ".hydration-gate button, .hydration-gate input, .hydration-gate textarea, .hydration-gate select",
      ),
    )) {
      const box = element.getBoundingClientRect();
      if (box.width <= 2 || box.height <= 2) continue;
      // The section tabs follow the scroll position, and the clicks in the test scroll the page, so they are left out.
      if (element.closest(".section-nav") !== null) continue;
      const style = getComputedStyle(element);
      // A clip path hides a control from view (Base UI puts its form inputs behind one), so it is not seen.
      if (style.clipPath !== "none") continue;
      const key = [
        element.tagName,
        element.getAttribute("aria-label") ?? "",
        (element.textContent ?? "").trim().slice(0, 40),
        element.id.replace(/_R_[^-]*-/, ""),
      ].join(" ");
      looks[key] = [
        style.color,
        style.backgroundColor,
        style.borderTopColor,
        style.opacity,
        style.boxShadow,
      ].join("|");
    }
    return looks;
  });
}

for (const address of ["ciphers/aes", "ciphers/vigenere"]) {
  test(`the server markup of ${address} has the gate closed`, async ({
    page,
  }) => {
    const response = await page.request.get(address);
    const html = await response.text();
    const fieldset = /<fieldset[^>]*hydration-gate[^>]*>/.exec(html)?.[0] ?? "";
    expect(fieldset, "the gate's fieldset in the server markup").toContain(
      "disabled",
    );
    expect(html).toContain('data-hydrated="false"');
  });
}

test("the look of every visible control is the same while the gate is closed and after it opens", async ({
  page,
}) => {
  const { release } = holdScripts(page);
  await page.goto("ciphers/aes", { waitUntil: "commit" });
  await expect(cipherTransport(page, "Go to end")).toBeDisabled();
  const closedLooks = await controlLooks(page);
  expect(Object.keys(closedLooks).length).toBeGreaterThan(0);

  release();
  await expect(page.locator(".hydration-gate")).toHaveCount(2);
  await expect(
    page.locator('.hydration-gate[data-hydrated="false"]'),
  ).toHaveCount(0);
  const openLooks = await controlLooks(page);
  // The clicks in the other test change the labels of some controls, so this test makes none.
  for (const [key, look] of Object.entries(closedLooks)) {
    expect(openLooks[key], `the look of ${key}`).toBe(look);
  }
});

test("while the script is held, clicks wait for the gate, then work", async ({
  page,
}) => {
  const { release } = holdScripts(page);
  await page.goto("ciphers/aes", { waitUntil: "commit" });

  const goTo = cipherTransport(page, "Go to end");
  const attack = page.getByRole("button", { name: "Run attack", exact: true });
  const toggle = page
    .getByRole("button", { name: "Decrypt", exact: true })
    .first();
  const keySize = page.getByRole("combobox", { name: "Key size" });
  const plaintext = page.locator("#aes-plaintext");

  // Every kind of control is closed: a native button, a Base UI toggle, a Base UI select and a text area.
  await expect(goTo).toBeDisabled();
  await expect(attack).toBeDisabled();
  await expect(toggle).toBeDisabled();
  await expect(keySize).toBeDisabled();
  await expect(plaintext).toBeDisabled();

  // The clicks are started while the gate is closed. Each waits until its control is enabled.
  const clicks = Promise.all([goTo.click(), attack.click()]);
  await page.waitForTimeout(500);
  await expect(page.getByText("Step 0 of 40").first()).toBeVisible();

  release();
  await clicks;
  await expect(page.getByText("Step 40 of 40").first()).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText(FINISHED_LINE)).toBeVisible({ timeout: 60_000 });
  await expect(
    page.locator('.hydration-gate[data-hydrated="false"]'),
  ).toHaveCount(0);
});

test("after hydration each kind of control responds to a click and to a key press", async ({
  page,
}) => {
  await page.goto("ciphers/aes");
  await expect(
    page.locator('.hydration-gate[data-hydrated="false"]'),
  ).toHaveCount(0);

  // A Base UI toggle: a click, then a key press on the same control.
  await page
    .getByRole("button", { name: "Decrypt", exact: true })
    .first()
    .click();
  await expect(page.getByText("Decrypt, start").first()).toBeVisible();
  await page
    .getByRole("button", { name: "Encrypt", exact: true })
    .first()
    .focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Encrypt, start").first()).toBeVisible();

  // A Base UI select: a click on the trigger, then a choice.
  await page.getByRole("combobox", { name: "Key size" }).click();
  await page.getByRole("option", { name: "AES-192, 12 rounds" }).click();
  await expect(page.getByText("Step 0 of 48").first()).toBeVisible();

  // A native button: a click, then a key press.
  await cipherTransport(page, "Step forward").click();
  await expect(page.getByText("Step 1 of 48").first()).toBeVisible();
  await cipherTransport(page, "Step forward").focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Step 2 of 48").first()).toBeVisible();

  // A text area accepts typed text.
  await expect(page.locator("#aes-plaintext")).toBeEditable();
});

test("a link stays usable while the gate is closed", async ({ page }) => {
  holdScripts(page);
  await page.goto("ciphers/aes", { waitUntil: "commit" });
  // Links are not form controls, so the gate does not close them: the header link is enabled and reachable.
  await expect(
    page.getByRole("link", { name: "All pages" }).first(),
  ).toBeEnabled();
});
