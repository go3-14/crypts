import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { CHACHA_ATTACK_MAP } from "../../app/algorithms/chacha20/attack-map";
import {
  CHACHA_EXAMPLE,
  CHACHA_PAIRS,
} from "../../app/algorithms/chacha20/examples";
import { exampleInput } from "../../app/algorithms/chacha20/inputState";
import ChachaPage from "../../app/algorithms/chacha20/page";
import { buildChachaPayload } from "../../app/algorithms/chacha20/share";
import { encodeShare } from "../../app/share/codec";
import { attackMapAnchorIds } from "../../app/ui/attacks/AttackMap";

const BASE_URL = window.location.href.split("#")[0] ?? "";
const mount = () =>
  render(
    <MemoryRouter>
      <ChachaPage />
    </MemoryRouter>,
  );

beforeEach(async () => {
  await page.viewport(1280, 900);
  window.history.replaceState(null, "", BASE_URL);
});
afterEach(() => window.history.replaceState(null, "", BASE_URL));

const field = (name: string) => page.getByLabelText(name, { exact: true });
const valueOf = (name: string) =>
  (field(name).element() as HTMLInputElement | HTMLTextAreaElement).value;
const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const header = () =>
  Array.from(
    document.querySelectorAll(".player-header span"),
    (part) => part.textContent,
  ).join(" | ");
const words = (table = "state") =>
  Array.from(
    document.querySelectorAll(`[data-words="${table}"] .chacha-word__value`),
    (cell) => cell.textContent,
  ).join(" ");
const row = (pane: string) =>
  Array.from(
    document.querySelectorAll(
      `.chacha-nonces [data-pane-id="${pane}"] .tape__cell`,
    ),
    (cell) => cell.textContent,
  ).join(" ");
const byteCount = (hex: string) => hex.split(" ").filter(Boolean).length;

const SETUP =
  "61707865 3320646e 79622d32 6b206574 03020100 07060504 0b0a0908 0f0e0d0c 13121110 17161514 1b1a1918 1f1e1d1c 00000001 09000000 4a000000 00000000";
const FINAL =
  "e4e7f110 15593bd1 1fdd0f50 c47120a3 c7f4d1c7 0368c033 9aaa2204 4e6cd4c3 466482d2 09aa9f07 05d7c214 a2028bd9 d19c12b5 b94e16de e883d0cb 4e3c50a2";

describe("the steps", () => {
  test("opens on the state of RFC 8439 and ends on its result", async () => {
    await mount();
    expect(header()).toBe("Encrypt, step 0 of 83 | Block 1 of 2, setup");
    expect(words()).toBe(SETUP);
    await button("Go to end").first().click();
    await expect
      .poll(header)
      .toBe("Encrypt, step 83 of 83 | Block 1 of 2, finish");
    expect(words()).toBe(FINAL);
  });

  test("a quarter round names its four words", async () => {
    await mount();
    await button("Step forward").first().click();
    await expect
      .poll(header)
      .toBe(
        "Encrypt, step 1 of 83 | Block 1 of 2, round 1 of 20 (columns), quarter round 1 of 4",
      );
    const used = Array.from(
      document.querySelectorAll(".chacha-word--used .chacha-word__tag"),
      (tag) => tag.textContent,
    );
    expect(used).toEqual(["a", "b", "c", "d"]);
  });

  test("showing each operation keeps the state on screen, and so does going back", async () => {
    await mount();
    for (let i = 0; i < 3; i++) await button("Step forward").first().click();
    await expect.poll(header).toContain("step 3 of 83 ");
    const before = words();
    await button("Show each add, XOR and rotate").click();
    await expect.poll(header).toContain("step 36 of 963 ");
    expect(words()).toBe(before);
    await button("Step back").first().click();
    await expect.poll(() => words()).not.toBe(before);
    await button("Show each add, XOR and rotate").click();
    await expect.poll(header).toContain("step 3 of 83 ");
    expect(words()).toBe(before);
  });

  test("the second block has its own counter, and the picker keeps the place", async () => {
    await mount();
    await button("Go to end").first().click();
    await button("Block 2").click();
    await expect
      .poll(header)
      .toBe("Encrypt, step 83 of 83 | Block 2 of 2, finish");
    await button("Go to start").first().click();
    await expect.poll(() => words().split(" ")[12]).toBe("00000002");
  });

  test("the word c in the listing is not coloured as ciphertext", async () => {
    await mount();
    expect(document.querySelector(".pseudocode")?.textContent).toContain(
      "c += d",
    );
    expect(
      document.querySelectorAll(".pseudocode .role-cipher-text"),
    ).toHaveLength(0);
  });

  test("a message of one block has no block picker", async () => {
    await mount();
    await button("Block 2").click();
    await field("Message").fill("short");
    await expect.element(button("Block 2")).not.toBeInTheDocument();
    await expect.poll(header).toContain("Block 1 of 1");
  });
});

describe("the input", () => {
  test("new keys and nonces have the right sizes, and the key note follows", async () => {
    await mount();
    const note = page.getByTestId("key-note");
    await expect
      .element(note)
      .toHaveTextContent(
        "This example key is from the published standard, so it is not secret. Press New random key to make your own.",
      );
    const oldNonce = valueOf("Nonce");
    await button("New random key").click();
    await button("New random nonce").click();
    expect(byteCount(valueOf("Key"))).toBe(32);
    expect(byteCount(valueOf("Nonce"))).toBe(12);
    expect(valueOf("Nonce")).not.toBe(oldNonce);
    await expect
      .element(note)
      .toHaveTextContent("This key was made at random in your browser.");
  });

  test("a wrong nonce is explained, and no steps are shown", async () => {
    await mount();
    await field("Nonce").fill("00 01");
    await expect
      .element(page.getByTestId("nonce-issue"))
      .toHaveTextContent(
        "The nonce has 2 bytes. It must have exactly 12. Add 10 bytes.",
      );
    expect(document.querySelector(".player-layout")).toBeNull();
  });

  test("a wrong counter is explained", async () => {
    await mount();
    await field("First counter").fill("-1");
    await expect
      .element(page.getByTestId("counter-issue"))
      .toHaveTextContent(
        "The counter must be a whole number from 0 to 4294967295.",
      );
  });

  test("Decrypt gives the message back", async () => {
    await mount();
    await button("Decrypt").click();
    await expect
      .element(page.getByTestId("output"))
      .toHaveTextContent(`Decrypted message: ${CHACHA_EXAMPLE.message}`);
  });
});

test("the byte chart says that looking flat proves nothing", async () => {
  await mount();
  await expect
    .element(page.getByText("Keystream bytes, 1,024 blocks", { exact: true }))
    .toBeVisible();
  await expect
    .element(page.getByTestId("flat-note"))
    .toHaveTextContent(
      "The output of an LFSR looks just as flat, and a short stretch of it is enough to predict the rest. Flat output is expected from a good cipher, but it proves nothing.",
    );
});

describe("nonce reuse", () => {
  const answer = () =>
    page.getByRole("button", { name: "Show the two messages" });
  const pair = CHACHA_PAIRS[0];
  if (pair === undefined) throw new Error("no pair");
  const reading = page.getByTestId("reading");

  test("with one nonce the keystreams match and a right guess reads the other message", async () => {
    await mount();
    expect(row("first")).toHaveLength(23);
    expect(row("first")).toBe(row("second"));
    await field("Crib").fill(pair.first);
    await expect
      .element(reading)
      .toHaveTextContent(
        `Bytes 1 to 53: the other message would say “${pair.second}”.`,
      );
  });

  test("with two nonces the keystreams differ and the same guess reads nothing", async () => {
    await mount();
    await button("Use a new nonce").click();
    expect(row("first")).not.toBe(row("second"));
    await field("Crib").fill(pair.first);
    await expect.element(reading).toBeVisible();
    expect(reading.element().textContent).not.toContain(pair.second);
  });

  test("the hidden messages are not in the page until the learner asks", async () => {
    await mount();
    expect(document.body.textContent).not.toContain(pair.first);
    await answer().click();
    await expect
      .element(page.getByText(pair.first, { exact: true }))
      .toBeVisible();
  });

  test("the learner's own messages follow the nonce choice", async () => {
    await mount();
    await button("Use your own messages").click();
    await field("First message").fill("ATTACK");
    await field("Second message").fill("DEFEND");
    await button("Encrypt both").click();
    await field("Crib").fill("ATTACK");
    const right = "Bytes 1 to 6: the other message would say “DEFEND”.";
    await expect.element(reading).toHaveTextContent(right);
    await button("Use a new nonce").click();
    await field("Crib").fill("ATTACK");
    expect(reading.element().textContent).not.toBe(right);
  });
});

test("one flipped bit changes the time", async () => {
  await mount();
  await page.getByRole("gridcell", { name: /^Byte 9,/ }).click();
  await page.getByRole("button", { name: /^Byte 9, bit 1,/ }).click();
  await expect
    .element(page.getByTestId("decrypted"))
    .toHaveTextContent("Decrypted message: MEET AT 3 PM");
});

test("a share link restores the message, the block, the view and the step", async () => {
  const built = encodeShare(
    buildChachaPayload({
      input: { ...exampleInput(), counter: "9" },
      stepId: "b2/r1/q2/s3",
      sectionId: null,
    }),
  );
  if (!built.ok) throw new Error(built.reason);
  window.history.replaceState(null, "", `${BASE_URL}#s1=${built.fragment}`);
  await mount();
  await expect.element(field("First counter")).toHaveValue("9");
  await expect
    .poll(header)
    .toBe(
      "Encrypt, step 15 of 963 | Block 2 of 2, round 1 of 20 (columns), quarter round 2 of 4",
    );
  await expect
    .element(button("Show each add, XOR and rotate"))
    .toHaveAttribute("aria-pressed", "true");
  await expect
    .element(page.getByTestId("key-note"))
    .toHaveTextContent(
      "This key came from a link. Anyone with the link has it too, so it is not secret.",
    );
});

test("every attack row has its anchor on the page", async () => {
  await mount();
  for (const id of attackMapAnchorIds(CHACHA_ATTACK_MAP)) {
    expect(document.getElementById(id), id).not.toBeNull();
  }
});

test("the page is never wider than a small phone", async () => {
  await page.viewport(320, 800);
  await mount();
  await field("Message").fill("W".repeat(256));
  await button("Go to end").first().click();
  const root = document.documentElement;
  expect(root.scrollWidth - root.clientWidth).toBeLessThanOrEqual(0);
});
