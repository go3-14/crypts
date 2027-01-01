import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import { BitFlipper } from "../../app/ui/reused-pad/BitFlipper";

const PAD = Uint8Array.of(0x9c, 0x03, 0xff, 0x51, 0x2a, 0x00, 0xe7, 0x18);
const decrypt = (data: Uint8Array) =>
  data.map((byte, i) => byte ^ (PAD[i] ?? 0));
const encrypt = (text: string) => decrypt(new TextEncoder().encode(text));

const COPY = {
  heading: "Test flipping",
  intro: "Test introduction.",
  goalText: "Test goal.",
  goalReached: "Test goal reached.",
};
const flipper = (text = "PAY 100", goal: string | undefined = "PAY 900") => (
  <BitFlipper
    ciphertext={encrypt(text)}
    decrypt={decrypt}
    goal={goal}
    copy={COPY}
  />
);

const byte = (n: number) =>
  page.getByRole("gridcell", { name: new RegExp(`^Byte ${n},`) });
const bit = (n: number) =>
  page.getByRole("button", { name: new RegExp(`bit ${n},`) });
const decrypted = () => page.getByTestId("decrypted");
const status = () => page.getByRole("status");

describe("BitFlipper", () => {
  test("starts with the original message and no byte marked as changed", async () => {
    await render(flipper());
    await expect
      .element(decrypted())
      .toHaveTextContent("Decrypted message: PAY 100");
    await expect.element(page.getByText("No byte is changed.")).toBeVisible();
    await expect.element(status()).toHaveTextContent("");
  });

  test("one flipped bit turns PAY 100 into PAY 900 and announces the goal", async () => {
    await render(flipper());
    await byte(5).click();
    await bit(3).click();
    await expect
      .element(decrypted())
      .toHaveTextContent("Decrypted message: PAY 900");
    await expect.element(status()).toHaveTextContent("Test goal reached.");
    await expect
      .element(page.getByText("1 byte is changed: byte 5, from 1 to 9."))
      .toBeVisible();
  });

  test("free play goes on after the goal", async () => {
    await render(flipper());
    await byte(5).click();
    await bit(3).click();
    await bit(0).click();
    await expect
      .element(decrypted())
      .toHaveTextContent("Decrypted message: PAY 800");
  });

  test("the bytes are one tab stop with arrow keys, and the bits follow the chosen byte", async () => {
    await render(flipper());
    await userEvent.keyboard("{Tab}");
    await expect.element(byte(1)).toHaveFocus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    await expect.element(byte(3)).toHaveFocus();
    await expect
      .element(
        page.getByRole("button", { name: /^Byte 3, bit 7, value [01]$/ }),
      )
      .toBeVisible();
    await userEvent.keyboard("{Tab}");
    await expect.element(bit(7)).toHaveFocus();
  });

  test("a bit button keeps focus and its name gives the new value", async () => {
    await render(flipper());
    const value = () =>
      bit(3).element().getAttribute("aria-label")?.slice(-1) ?? "";
    const before = value();
    await bit(3).click();
    await expect.poll(value).toBe(before === "0" ? "1" : "0");
    await expect.element(bit(3)).toHaveFocus();
  });

  test("a byte that is no longer text is shown in hex", async () => {
    await render(flipper());
    await bit(7).click();
    await expect
      .element(decrypted())
      .toHaveTextContent("Decrypted message: <D0>AY 100");
    expect(document.body.textContent).not.toContain("\ufffd");
  });

  test("reset restores the message, clears the marks and lets the goal be reached again", async () => {
    await render(flipper());
    await byte(5).click();
    await bit(3).click();
    await page.getByRole("button", { name: "Reset" }).click();
    await expect
      .element(decrypted())
      .toHaveTextContent("Decrypted message: PAY 100");
    await expect.element(page.getByText("No byte is changed.")).toBeVisible();
    await expect.element(status()).toHaveTextContent("");
    await bit(3).click();
    await expect.element(status()).toHaveTextContent("Test goal reached.");
  });

  test("another ciphertext starts again", async () => {
    const screen = await render(flipper());
    await bit(0).click();
    await screen.rerender(flipper("OWE 20"));
    await expect
      .element(decrypted())
      .toHaveTextContent("Decrypted message: OWE 20");
    await expect.element(page.getByText("No byte is changed.")).toBeVisible();
  });
});
