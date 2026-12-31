import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { OTP_ATTACK_MAP } from "../../app/algorithms/one-time-pad/attack-map";
import {
  HIDDEN_PAIRS,
  OTP_EXAMPLE,
} from "../../app/algorithms/one-time-pad/examples";
import { exampleInput } from "../../app/algorithms/one-time-pad/inputState";
import OneTimePadPage from "../../app/algorithms/one-time-pad/page";
import { buildOtpPayload } from "../../app/algorithms/one-time-pad/share";
import { encodeShare } from "../../app/share/codec";
import { attackMapAnchorIds } from "../../app/ui/attacks/AttackMap";

const BASE_URL = window.location.href.split("#")[0] ?? "";
const mount = () =>
  render(
    <MemoryRouter>
      <OneTimePadPage />
    </MemoryRouter>,
  );

beforeEach(async () => {
  await page.viewport(1280, 900);
  window.history.replaceState(null, "", BASE_URL);
});
afterEach(() => window.history.replaceState(null, "", BASE_URL));

const message = () => page.getByLabelText("Message", { exact: true });
const pad = () => page.getByLabelText("Pad", { exact: true });
const padText = () => (pad().element() as HTMLTextAreaElement).value;
const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const byteCount = (hex: string) => hex.split(" ").filter(Boolean).length;
const header = () =>
  document.querySelector(".player-header")?.textContent ?? "";
// The cells of one row of a byte table, as text.
const row = (scope: string, pane: string) =>
  Array.from(
    document.querySelectorAll(`${scope} [data-pane-id="${pane}"] .tape__cell`),
    (cell) => cell.textContent ?? "",
  );

describe("the message and the pad", () => {
  test("opens on the example and says its pad is not secret", async () => {
    await mount();
    await expect.element(message()).toHaveValue(OTP_EXAMPLE.message);
    expect(byteCount(padText())).toBe(OTP_EXAMPLE.message.length);
    await expect
      .element(page.getByTestId("pad-note"))
      .toHaveTextContent(
        "This example pad is part of the page, so it is not secret. Press New random pad to make your own.",
      );
  });

  test("a changed message gets a new random pad of its length", async () => {
    await mount();
    await message().fill("HELLO");
    const first = padText();
    expect(byteCount(first)).toBe(5);
    await message().fill("HELLP");
    expect(padText()).not.toBe(first);
    await expect
      .element(page.getByTestId("pad-note"))
      .toHaveTextContent(
        "This pad is random and as long as the message. It changes whenever the message does, because a pad may be used only once.",
      );
  });

  test("a typed pad is used, and the page says it is no longer a true one-time pad", async () => {
    await mount();
    await message().fill("HI");
    await pad().fill("01 02");
    await expect
      .element(page.getByTestId("pad-note"))
      .toHaveTextContent(
        "You typed this pad, so this is no longer a true one-time pad. People do not choose at random, and the proof needs every pad to be equally likely.",
      );
    expect(row(".player-layout", "pad")).toEqual(["01", "02"]);
  });

  test("a pad that is too short is explained, and no steps are shown", async () => {
    await mount();
    await message().fill("HIT");
    await pad().fill("01 02");
    await expect
      .element(page.getByTestId("pad-issue"))
      .toHaveTextContent(
        "The pad has 2 bytes and the message has 3. The pad must be at least as long as the message. Add 1 byte.",
      );
    expect(document.querySelector(".player-layout")).toBeNull();
    await button("New random pad").click();
    expect(byteCount(padText())).toBe(3);
    expect(document.querySelector(".player-layout")).not.toBeNull();
  });

  test("Decrypt starts from the ciphertext and gives the message back", async () => {
    await mount();
    await button("Decrypt").click();
    const ciphertext = page.getByLabelText("Ciphertext", { exact: true });
    expect(byteCount((ciphertext.element() as HTMLTextAreaElement).value)).toBe(
      27,
    );
    await expect
      .element(page.getByTestId("output"))
      .toHaveTextContent(`Decrypted message: ${OTP_EXAMPLE.message}`);
    await expect.element(button("New random pad")).not.toBeInTheDocument();
  });

  test("Reset to example asks first once the input has changed", async () => {
    await mount();
    await message().fill("MINE");
    await button("Reset to example").click();
    await button("Replace input").click();
    await expect.element(message()).toHaveValue(OTP_EXAMPLE.message);
  });
});

test("the player steps through the bytes and shows the bits of each", async () => {
  await mount();
  expect(header()).toBe("Encrypt, step 0 of 27");
  await button("Step forward").first().click();
  await expect.poll(header).toBe("Encrypt, step 1 of 27");
  const bits = Array.from(
    document.querySelectorAll(".otp-bits tbody tr"),
    (line) =>
      Array.from(line.querySelectorAll("td"), (cell) => cell.textContent).join(
        "",
      ),
  );
  // M is 4d and the first pad byte is dc.
  expect(bits).toEqual(["01001101", "11011100", "10010001"]);
});

describe("any message fits", () => {
  const guess = () => page.getByLabelText("Your message", { exact: true });

  test("shows the pad that turns the ciphertext on screen into the typed message", async () => {
    await mount();
    const other = "BUY MILK AND BREAD AND EGGS";
    await guess().fill(other);
    const cipher = row(".otp-fits", "cipher").map((hex) => parseInt(hex, 16));
    const found = row(".otp-fits", "pad").map((hex) => parseInt(hex, 16));
    expect(cipher).toHaveLength(27);
    expect(
      String.fromCharCode(...cipher.map((byte, i) => byte ^ (found[i] ?? 0))),
    ).toBe(other);
  });

  test("says how many bytes are needed when the length differs", async () => {
    await mount();
    await guess().fill("NO");
    await expect
      .element(page.getByTestId("fit-length"))
      .toHaveTextContent(
        "This has 2 bytes. The ciphertext has 27, so add 25 bytes.",
      );
    expect(row(".otp-fits", "pad")).toEqual([]);
  });

  test("does not claim that a typed pad is equally likely", async () => {
    await mount();
    const claim = page.getByTestId("fit-claim");
    await expect
      .element(claim)
      .toHaveTextContent(
        "Every message of 27 bytes has a pad like this one. A random pad makes them all equally likely, so the ciphertext does not favour any message.",
      );
    await pad().fill("00 ".repeat(27));
    await expect
      .element(claim)
      .toHaveTextContent(
        "Every message of 27 bytes has a pad like this one. You typed the real pad, though, so an attacker can try the pads a person would choose first.",
      );
  });
});

describe("two messages under one pad", () => {
  const answer = () =>
    page.getByRole("button", { name: "Show the two messages" });

  test("the hidden messages are not in the page until the learner asks", async () => {
    await mount();
    const pair = HIDDEN_PAIRS[0];
    if (pair === undefined) throw new Error("no pair");
    expect(document.body.textContent).not.toContain(pair.first);
    await answer().click();
    await expect
      .element(page.getByText(pair.first, { exact: true }))
      .toBeVisible();
    await button("New pair").click();
    expect(document.body.textContent).not.toContain(HIDDEN_PAIRS[1]?.first);
  });

  test("the learner's own two messages can be used", async () => {
    await mount();
    await button("Use your own messages").click();
    await page.getByLabelText("First message", { exact: true }).fill("ATTACK");
    await page.getByLabelText("Second message", { exact: true }).fill("DEFEND");
    await button("Encrypt both with one pad").click();
    await page.getByLabelText("Crib", { exact: true }).fill("ATTACK");
    await expect
      .element(page.getByTestId("reading"))
      .toHaveTextContent("Bytes 1 to 6: the other message would say “DEFEND”.");
  });

  test("an empty message is refused with a reason", async () => {
    await mount();
    await button("Use your own messages").click();
    await page.getByLabelText("First message", { exact: true }).fill("ATTACK");
    await button("Encrypt both with one pad").click();
    await expect
      .element(page.getByTestId("own-issue"))
      .toHaveTextContent("Type both messages first.");
  });
});

test("one flipped bit changes the amount", async () => {
  await mount();
  await page.getByRole("gridcell", { name: /^Byte 5,/ }).click();
  await page.getByRole("button", { name: /^Byte 5, bit 3,/ }).click();
  await expect
    .element(page.getByTestId("decrypted"))
    .toHaveTextContent("Decrypted message: PAY 900 TO ALEX");
});

test("a share link restores the message, the step and a warning about its pad", async () => {
  const input = {
    ...exampleInput(),
    message: { text: "LINKED", format: "text" as const },
  };
  const built = encodeShare(
    buildOtpPayload({ input, stepId: "enc/b3", sectionId: null }),
  );
  if (!built.ok) throw new Error(built.reason);
  window.history.replaceState(null, "", `${BASE_URL}#s1=${built.fragment}`);
  await mount();
  await expect.element(message()).toHaveValue("LINKED");
  await expect.poll(header).toBe("Encrypt, step 3 of 6");
  await expect
    .element(page.getByTestId("pad-note"))
    .toHaveTextContent(
      "This pad came from a link. Anyone with the link has it too, so it is not secret.",
    );
});

test("the attack table does not say the demos use the learner's message", async () => {
  await mount();
  await expect
    .element(
      page.getByText(
        "Demo legend: Live means the page runs it with its own messages. Text only means the page explains the attack.",
        { exact: true },
      ),
    )
    .toBeVisible();
});

test("every attack row has its anchor on the page", async () => {
  await mount();
  for (const id of attackMapAnchorIds(OTP_ATTACK_MAP)) {
    expect(document.getElementById(id), id).not.toBeNull();
  }
});

test("the page is never wider than the screen, even with the longest message", async () => {
  await page.viewport(320, 800);
  await mount();
  await message().fill("W".repeat(256));
  await userEvent.keyboard("{Escape}");
  const root = document.documentElement;
  expect(root.scrollWidth - root.clientWidth).toBeLessThanOrEqual(0);
});
