import { expect, test, type Page } from "@playwright/test";

const WORKER_NOTICE =
  "This browser cannot run the attack in the background. The visuals still work.";
const CANCEL_NOTICE =
  "Input changed, so the attack was cancelled. Run it again on the new text.";

async function openVigenere(page: Page): Promise<void> {
  await page.goto("ciphers/vigenere");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vigenère cipher" }),
  ).toBeVisible();
}

function attackToggle(page: Page, name: string) {
  return page
    .getByRole("group", { name: "Attack" })
    .getByRole("button", { name });
}

async function startBruteForce(page: Page, length: string): Promise<void> {
  await attackToggle(page, "Brute force").click();
  const field = page.getByRole("textbox", { name: /Key length to try/ });
  await field.fill(length);
  await expect(field).toHaveValue(length);
  await page.getByRole("button", { name: "Run attack" }).click();
}

test("ATTK-05: ciphertext-only on the default example finishes with CIPHER ranked first", async ({
  page,
}) => {
  await openVigenere(page);
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect(page.getByText(/^Finished\./)).toBeVisible();
  const firstRow = page
    .getByRole("table", { name: "Ranked candidate keys" })
    .locator("tbody tr")
    .first();
  await expect(firstRow).toContainText("CIPHER");
});

test("ATTK-04: brute force at five letters shows progress, stays responsive, cancels and detects input changes", async ({
  page,
}) => {
  await openVigenere(page);
  await startBruteForce(page, "5");

  await expect(page.getByText(/Trying keys:/)).toBeVisible({ timeout: 3000 });

  const counter = page.getByText(/^Step 0 of /);
  await expect(counter).toBeVisible();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect(page.getByText(/^Step 1 of /)).toBeVisible({ timeout: 1000 });

  await page.getByRole("button", { name: "Cancel attack" }).click();
  await expect(page.getByText(/Partial\. Cancelled after/)).toBeVisible({
    timeout: 5000,
  });

  await startBruteForce(page, "5");
  await expect(page.getByText(/Trying keys:/)).toBeVisible({ timeout: 3000 });
  const plaintext = page.locator("#text-input");
  await plaintext.press("End");
  await plaintext.pressSequentially("Q");
  await expect(page.getByText(CANCEL_NOTICE)).toBeVisible({ timeout: 5000 });
});

test("worker backstop: without Worker the brute force page explains it and Step forward still works", async ({
  page,
}) => {
  await page.addInitScript(() => {
    delete (window as unknown as { Worker?: unknown }).Worker;
  });
  await openVigenere(page);
  await startBruteForce(page, "5");

  await expect(page.getByText(WORKER_NOTICE)).toBeVisible();
  await expect(page.getByText(/^Step 0 of /)).toBeVisible();
  await page.getByRole("button", { name: "Step forward" }).click();
  await expect(page.getByText(/^Step 1 of /)).toBeVisible();
});
