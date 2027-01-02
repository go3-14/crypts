import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { RC4_ATTACK_MAP } from "../../app/algorithms/rc4/attack-map";
import { RC4_HIDDEN } from "../../app/algorithms/rc4/examples";
import { exampleInput } from "../../app/algorithms/rc4/inputState";
import Rc4Page from "../../app/algorithms/rc4/page";
import { buildRc4Payload } from "../../app/algorithms/rc4/share";
import { encodeShare } from "../../app/share/codec";
import { attackMapAnchorIds } from "../../app/ui/attacks/AttackMap";

const BASE_URL = window.location.href.split("#")[0] ?? "";
const mount = () =>
  render(
    <MemoryRouter>
      <Rc4Page />
    </MemoryRouter>,
  );

beforeEach(async () => {
  await page.viewport(1280, 900);
  window.history.replaceState(null, "", BASE_URL);
});
afterEach(() => window.history.replaceState(null, "", BASE_URL));

const button = (name: string) =>
  page.getByRole("button", { name, exact: true });
const field = (name: string) => page.getByLabelText(name, { exact: true });
const text = (selector: string) =>
  document.querySelector(selector)?.textContent ?? "";
const header = () =>
  Array.from(
    document.querySelectorAll(".player-header span"),
    (part) => part.textContent,
  ).join(" | ");
const stateValues = () =>
  Array.from(
    document.querySelectorAll(".rc4-state .rc4-cell__value"),
    (cell) => cell.textContent,
  );
const tape = (pane: string) =>
  Array.from(
    document.querySelectorAll(
      `#how-it-works [data-pane-id="${pane}"] .tape__cell`,
    ),
    (cell) => cell.textContent,
  );
const LONG = { timeout: 15_000 };

describe("the steps", () => {
  test("opens on the 16-value version, labelled as a teaching size", async () => {
    await mount();
    expect(header()).toBe("Encrypt, step 0 of 41 | 16 values, setup");
    expect(stateValues().join("")).toBe("0123456789abcdef");
    expect(text('[data-testid="size-note"]')).toContain("teaching size");
    await button("Go to end").first().click();
    await expect
      .poll(header)
      .toBe("Encrypt, step 41 of 41 | 16 values, output digit 24 of 24");
  });

  test("a step names both pointers and the cell the output comes from", async () => {
    await mount();
    await button("Step forward").first().click();
    await expect.poll(header).toContain("key schedule 1 of 16");
    expect(text('[data-testid="pointers"]')).toBe("i = 0, j = 0");
    await button("Go to end").first().click();
    await expect
      .poll(() => text('[data-testid="pointers"]'))
      .toMatch(/^i = 8, j = [0-9a-f]\. Output from S\[[0-9a-f]\]$/);
    expect(document.querySelectorAll(".rc4-state .rc4-cell--i")).toHaveLength(
      1,
    );
    expect(document.querySelectorAll(".rc4-state .rc4-cell--j")).toHaveLength(
      1,
    );
  });

  test("the switch shows the real state and keeps the place", async () => {
    await mount();
    await button("Go to end").first().click();
    await expect.poll(header).toContain("step 41 of 41");
    await button("256 values").click();
    await expect
      .poll(header)
      .toBe("Encrypt, step 269 of 269 | 256 values, output byte 12 of 12");
    expect(new Set(stateValues()).size).toBe(256);
    // RFC 6229, key 0102030405.
    expect(tape("stream").slice(0, 8).join(" ")).toBe(
      "b2 39 63 05 f0 3d c0 27",
    );
    await button("16 values").click();
    await expect.poll(header).toContain("step 40 of 41");
  });

  test("Decrypt gives the message back, in both sizes", async () => {
    await mount();
    await button("Decrypt").click();
    await expect
      .poll(() => text('[data-testid="output"]'))
      .toBe("Decrypted message: Meet at nine");
    await button("256 values").click();
    await expect.poll(header).toContain("256 values");
    expect(text('[data-testid="output"]')).toBe(
      "Decrypted message: Meet at nine",
    );
  });
});

test("the worked step and the size switch fit without being cut off", async () => {
  await mount();
  await button("Go to end").first().click();
  await expect.poll(header).toContain("step 41 of 41");
  const formulas = Array.from(
    document.querySelectorAll<HTMLElement>("#how-it-works .katex-display"),
  );
  expect(formulas.length).toBeGreaterThan(0);
  for (const formula of formulas) {
    const box = formula.parentElement ?? formula;
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
  }
  await page.viewport(320, 700);
  const tops = Array.from(
    document.querySelectorAll(".rc4-size button"),
    (item) => item.getBoundingClientRect().top,
  );
  expect(new Set(tops).size).toBe(1);
});

describe("the input", () => {
  test("a typed key, a random key and an empty key are described", async () => {
    await mount();
    expect(text('[data-testid="key-note"]')).toContain("published");
    await button("New random key").click();
    await expect
      .poll(() => text('[data-testid="key-note"]'))
      .toContain("at random in your browser");
    await field("Key").fill("");
    await expect
      .poll(() => text('[data-testid="key-issue"]'))
      .toContain("Type a key of at least 1 byte.");
    expect(text("#how-it-works")).toContain("Fix the input above");
  });
});

describe("the second-byte bias", () => {
  test("the question comes before the chart, and the chart then grows to the full count", async () => {
    await mount();
    expect(document.querySelector("#what-it-leaks svg[role=img]")).toBeNull();
    await button("None, they are all equal").click();
    await expect
      .poll(() => text('#what-it-leaks [data-testid="keys-so-far"]'), LONG)
      .toBe("Keys so far: 65,536 of 65,536");
    expect(
      document.querySelector("#what-it-leaks svg[role=img]"),
    ).not.toBeNull();
    const result = text('[data-testid="bias-result"]');
    expect(result).toMatch(/^00 came up [\d,]+ times\./);
    expect(result).toContain("A fair share is 256");
    expect(text('[data-testid="guess-reply"]')).toContain(
      "You said they are all equal",
    );
  });

  test("the question can be skipped, and a smaller run says how often it works", async () => {
    await mount();
    await button("Skip the question").click();
    await expect
      .poll(() => text('#what-it-leaks [data-testid="keys-so-far"]'), LONG)
      .toBe("Keys so far: 65,536 of 65,536");
    expect(document.querySelector('[data-testid="guess-reply"]')).toBeNull();
    await page
      .getByRole("group", { name: "Number of random keys" })
      .first()
      .getByRole("button", { name: "4,096" })
      .click();
    await button("Count again").click();
    await expect
      .poll(() => text('#what-it-leaks [data-testid="keys-so-far"]'), LONG)
      .toBe("Keys so far: 4,096 of 4,096");
    expect(text("#what-it-leaks")).toContain("69 of 100");
  });

  test("the slider goes back to an earlier count", async () => {
    await mount();
    await button("Skip the question").click();
    const keys = () => text('#what-it-leaks [data-testid="keys-so-far"]');
    await expect.poll(keys, LONG).toBe("Keys so far: 65,536 of 65,536");
    const slider = page.getByRole("slider", { name: "Keys counted" });
    (slider.element() as HTMLElement).focus();
    (slider.element() as HTMLElement).dispatchEvent(
      new KeyboardEvent("keydown", { key: "Home", bubbles: true }),
    );
    await expect.poll(keys).toBe("Keys so far: 2,048 of 65,536");
  });
});

describe("the broadcast attack", () => {
  const result = () => text('[data-testid="broadcast-result"]');

  test("finds the second byte of the hidden message", async () => {
    await mount();
    expect(text("#how-it-breaks")).not.toContain(RC4_HIDDEN[0]);
    await button("Collect ciphertexts").click();
    await expect.poll(result, LONG).toContain("65,536 ciphertexts");
    expect(result()).toContain("68, which is h");
    await button("Show the message").click();
    await expect
      .poll(() => text('[data-testid="hidden-message"]'))
      .toBe(RC4_HIDDEN[0]);
  });

  test("works on the learner's own message, and refuses one that is too short", async () => {
    await mount();
    await button("Use your own message").click();
    await field("Your message").fill("Q");
    await button("Use this message").click();
    await expect
      .poll(() => text('[data-testid="own-issue"]'))
      .toContain("at least 2 bytes");
    await field("Your message").fill("OK then");
    await button("Use this message").click();
    await button("Collect ciphertexts").click();
    await expect.poll(result, LONG).toContain("4b, which is K");
  });
});

describe("the page", () => {
  test("every attack anchor exists", async () => {
    await mount();
    for (const id of attackMapAnchorIds(RC4_ATTACK_MAP)) {
      expect(document.getElementById(id), id).not.toBeNull();
    }
  });

  test("a shared link restores the size, the input and the step", async () => {
    const sent = encodeShare(
      buildRc4Payload({
        input: {
          ...exampleInput(),
          size: 256,
          message: { text: "Hello there", format: "text" },
        },
        stepId: "n256/o3",
        sectionId: null,
      }),
    );
    if (!sent.ok) throw new Error("no link");
    window.history.replaceState(null, "", `${BASE_URL}#s1=${sent.fragment}`);
    await mount();
    await expect
      .poll(header)
      .toBe("Encrypt, step 260 of 268 | 256 values, output byte 3 of 11");
    expect(text('[data-testid="key-note"]')).toContain("came from a link");
  });

  test("the 256-value state fits a phone", async () => {
    await page.viewport(320, 700);
    await mount();
    await button("256 values").click();
    await expect.poll(() => stateValues().length).toBe(256);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});
