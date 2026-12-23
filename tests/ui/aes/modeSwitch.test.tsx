import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";
import { encryptStates } from "../../../app/engine/aes";

// W-4: a Decrypt or Encrypt switch keeps what the learner typed. A field that does not check is kept with its
// error, and the results keep the last valid block, which the page says in a visible line.

function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

function cipherButton(name: string) {
  return page.getByRole("button", { name, exact: true }).first();
}

function headerSpans(): string[] {
  const header = document.querySelector(".player-header");
  return Array.from(header?.querySelectorAll("span") ?? []).map((span) =>
    (span.textContent ?? "").trim(),
  );
}

function plaintextField(): HTMLTextAreaElement | HTMLInputElement {
  const element = document.getElementById("aes-plaintext");
  if (
    !(element instanceof HTMLTextAreaElement) &&
    !(element instanceof HTMLInputElement)
  ) {
    throw new Error("missing the plaintext field");
  }
  return element;
}

test("an invalid field is kept as typed through a switch, and the results keep the last valid block, said in a line", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  await page
    .getByRole("textbox", { name: "Plaintext", exact: true })
    .fill("zz");
  await expect.element(page.getByTestId("plaintext-message")).toBeVisible();
  expect(headerSpans()).toEqual(["Encrypt, start", "Step 0 of 40"]);

  await cipherButton("Decrypt").click();
  // The typed text stays, and its error stays with it, checked as a ciphertext now.
  expect(plaintextField().value).toBe("zz");
  await expect.element(page.getByTestId("plaintext-message")).toBeVisible();
  // The results keep the last valid block, the Appendix B plaintext, which Decrypt reads as a ciphertext.
  expect(headerSpans()).toEqual(["Decrypt, start", "Step 0 of 40"]);
  const line = document.querySelector('[data-testid="aes-stale-block"]');
  expect(line?.textContent ?? "").toContain(
    "The typed ciphertext does not check.",
  );
  // The block is shown in the field format, so compare its bytes without the spaces between them.
  expect((line?.textContent ?? "").replace(/\s/g, "")).toContain(
    "3243f6a8885a308d313198a2e0370734",
  );
  expect(line?.textContent ?? "").toContain("as ciphertext.");

  // Back to Encrypt the same text is read as plaintext, and the line says so.
  await cipherButton("Encrypt").click();
  expect(plaintextField().value).toBe("zz");
  expect(
    document.querySelector('[data-testid="aes-stale-block"]')?.textContent ??
      "",
  ).toContain("The typed plaintext does not check.");
});

test("a valid field carries its output across a switch, as before, and shows no line", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  const plaintext = "00112233445566778899aabbccddeeff";
  const key = Uint8Array.from(
    "2b7e151628aed2a6abf7158809cf4f3c".match(/../g) ?? [],
    (pair) => Number.parseInt(pair, 16),
  );
  const block = Uint8Array.from(plaintext.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
  const ciphertext = Array.from(encryptStates(key, block).output, (value) =>
    value.toString(16).padStart(2, "0"),
  ).join("");
  await page
    .getByRole("textbox", { name: "Plaintext", exact: true })
    .fill(plaintext);
  await cipherButton("Decrypt").click();
  expect(plaintextField().value.replace(/\s/g, "")).toBe(ciphertext);
  expect(document.querySelector('[data-testid="aes-stale-block"]')).toBeNull();
});
