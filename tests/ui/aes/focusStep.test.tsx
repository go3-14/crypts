import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";

// W-3: the S-box table is a focusable scroll section that the SubBytes picture shows. A step to the next
// operation removes it, and the focus must not fall to the body.

function PageInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

function cipherStepForward() {
  return page
    .getByRole("button", { name: "Step forward", exact: true })
    .first();
}

test("a step that removes the focused S-box table moves focus into the player, not to the body", async () => {
  await page.viewport(1280, 900);
  await render(<PageInRouter />);
  // The start has no S-box picture. Step forward until the SubBytes picture shows, and open its full
  // S-box, which is the table that takes focus.
  for (let attempt = 0; attempt < 6; attempt++) {
    if (document.querySelector(".sbox-table__scroll") !== null) break;
    await cipherStepForward().click();
  }
  if (document.querySelector(".sbox-table__scroll") === null) {
    await page
      .getByRole("button", { name: "Show the full S-box" })
      .first()
      .click();
  }
  const scroll = document.querySelector<HTMLElement>(".sbox-table__scroll");
  expect(scroll).not.toBeNull();
  scroll?.focus();
  expect(document.activeElement).toBe(scroll);

  await userEvent.keyboard("{ArrowRight}");
  await expect
    .poll(() => document.querySelector(".sbox-table__scroll"))
    .toBeNull();
  await expect
    .poll(() => document.activeElement?.classList.contains("player") ?? false)
    .toBe(true);
  expect(document.activeElement).not.toBe(document.body);
});
