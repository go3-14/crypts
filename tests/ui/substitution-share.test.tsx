import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { deflateSync } from "fflate";
import SubstitutionPage from "../../app/algorithms/substitution/page";
import { SUBSTITUTION_EXAMPLE } from "../../app/algorithms/substitution/examples";
import {
  PRACTICE_KEY,
  PRACTICE_CIPHERTEXT,
} from "../../app/algorithms/substitution/practice";
import {
  SUBSTITUTION_SHARE_TEXT_LIMIT,
  buildSubstitutionPayload,
} from "../../app/algorithms/substitution/share";
import { base64urlEncode } from "../../app/share/base64url";
import {
  COPY_LINK_COPY,
  LINK_BANNER_COPY,
  fillCopy,
} from "../../app/share/copyLinkCopy";
import { OPEN_IN_LAB_COPY } from "../../app/share/OpenInLab";
import {
  decodeShare,
  encodeShare,
  type SharePayloadV1,
} from "../../app/share/codec";
import { SHARE_PARAM } from "../../app/share/useFragmentState";

const BASE_URL = window.location.href.split("#")[0] ?? "";

// The keys a shared substitution link may carry. The break state is never one of them.
const ALLOWED_KEYS = ["v", "a", "m", "s", "i", "f", "k", "sec"];

// A valid rearrangement of A to Z that is not the working key.
const OTHER_KEY = "QWERTYUIOPASDFGHJKLZXCVBNM";

// Sets the address fragment before a page mounts, as a learner arriving from a link does.
function setFragment(fragment: string) {
  window.history.replaceState(null, "", `${BASE_URL}${fragment}`);
}

function fragmentFor(payload: SharePayloadV1): string {
  const built = encodeShare(payload);
  if (!built.ok) throw new Error(`payload should encode: ${built.reason}`);
  return built.fragment;
}

// A link for a substitution state, as the page would write it.
function substitutionLink(
  state: Partial<Parameters<typeof buildSubstitutionPayload>[0]> = {},
): string {
  return fragmentFor(
    buildSubstitutionPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: SUBSTITUTION_EXAMPLE.plaintext,
      key: SUBSTITUTION_EXAMPLE.key,
      sectionId: null,
      ...state,
    }),
  );
}

// A payload built by hand, so the page sees a value the encoder would not normally produce.
function rawLink(payload: SharePayloadV1): string {
  return `v1.${base64urlEncode(deflateSync(new TextEncoder().encode(JSON.stringify(payload))))}`;
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

function fieldValue(id: string): string {
  const element = document.getElementById(id);
  if (
    !(element instanceof HTMLInputElement) &&
    !(element instanceof HTMLTextAreaElement)
  ) {
    throw new Error(`no text field ${id}`);
  }
  return element.value;
}

function textField(): HTMLInputElement | HTMLTextAreaElement {
  return document.getElementById("text-input") as
    HTMLInputElement | HTMLTextAreaElement;
}

function keyField(): HTMLTextAreaElement {
  const field = document.querySelector<HTMLTextAreaElement>(
    "textarea.substitution-key__field",
  );
  if (field === null) throw new Error("the key field is not on the page");
  return field;
}

// The guess fields of the hand board, read in order. A board with no guesses reads all empty.
function guessValues(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(
      'input[aria-label^="Your guess for "]',
    ),
  ).map((field) => field.value);
}

function SubstitutionInRouter() {
  return (
    <MemoryRouter>
      <SubstitutionPage />
    </MemoryRouter>
  );
}

// Reads the share fragment a Copy link press wrote, and checks it decodes.
function decodedFrom(copied: string): SharePayloadV1 {
  const link = new URL(copied);
  const fragment = new URLSearchParams(link.hash.slice(1)).get(SHARE_PARAM);
  const decoded = decodeShare(fragment ?? "");
  if (!decoded.ok) throw new Error(`the link should decode: ${decoded.reason}`);
  return decoded.payload;
}

beforeEach(async () => {
  window.history.replaceState(null, "", BASE_URL);
  await page.viewport(1280, 900);
});

afterEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

describe("Substitution page: Copy link writes the page state", () => {
  it("writes a version 1 link with the input, the 26 letter key and a real step, in the fragment only", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<SubstitutionInRouter />);
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    expect(copied).toHaveLength(1);
    const link = new URL(copied[0] ?? "");
    // The harness adds its own query to the page address, so the test compares with the page's query.
    expect(link.search).toBe(new URL(BASE_URL).search);
    expect(new URLSearchParams(link.search).has(SHARE_PARAM)).toBe(false);

    const payload = decodedFrom(copied[0] ?? "");
    expect(payload.v).toBe(1);
    expect(payload.a).toBe("subst");
    expect(payload.f).toBe("text");
    expect(payload.m).toBe("e");
    expect(payload.i).toBe(SUBSTITUTION_EXAMPLE.plaintext);
    expect(payload.k).toBe(SUBSTITUTION_EXAMPLE.key);
    expect(payload.s).toBe("enc/c2");
    expect(
      Object.keys(payload).every((key) => ALLOWED_KEYS.includes(key)),
    ).toBe(true);
  });

  it("never carries the break state: the practice key, the guesses or the locks", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<SubstitutionInRouter />);
    // The practice source is the default. A guess and a lock on the hand board are break state.
    await page.getByRole("textbox", { name: "Your guess for A" }).fill("Q");
    await page.getByRole("button", { name: "Lock guess for A" }).click();
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    const payload = decodedFrom(copied[0] ?? "");
    const json = JSON.stringify(payload);
    expect(json).not.toContain(PRACTICE_KEY);
    expect(json).not.toContain(PRACTICE_CIPHERTEXT.slice(0, 40));
    expect(payload.k).toBe(SUBSTITUTION_EXAMPLE.key);
    expect(payload.k).not.toBe(PRACTICE_KEY);
    expect(
      Object.keys(payload).every((key) => ALLOWED_KEYS.includes(key)),
    ).toBe(true);
  });
});

describe("Substitution page: restoring a link", () => {
  it("restores the input, the key, the mode and the step, and starts the hand board empty", async () => {
    setFragment(
      `#s1=${substitutionLink({
        mode: "encrypt",
        stepId: "enc/c3",
        text: "It is a truth",
        key: OTHER_KEY,
      })}`,
    );
    await render(<SubstitutionInRouter />);
    await expect.poll(() => fieldValue("text-input")).toBe("It is a truth");
    expect(keyField().value).toBe(OTHER_KEY);
    await expect.element(page.getByText("Encrypt, step 3 of 13")).toBeVisible();
    expect(guessValues().every((value) => value === "")).toBe(true);
  });

  it("keeps the query string empty and never restores a break state from a link", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<SubstitutionInRouter />);
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    const payload = decodedFrom(copied[0] ?? "");
    const json = JSON.stringify(payload);
    expect(json).not.toMatch(/practice|reveal|check|rank|solve|guess|replay/i);
  });

  it.each([
    ["a repeated letter", "AABCDEFGHIJKLMNOPQRSTUVWXY"],
    ["a wrong length", "PHQGIUMEAYLNOFDXJKRCVSTZW"],
    [
      "a character that is not a letter",
      `${SUBSTITUTION_EXAMPLE.key.slice(0, 25)}1`,
    ],
  ])(
    "refuses a key with %s, keeps the working example and shows the cannot-read banner",
    async (_name, badKey) => {
      setFragment(
        `#s1=${rawLink({
          v: 1,
          a: "subst",
          m: "e",
          s: "enc/start",
          i: "HELLO",
          f: "text",
          k: badKey,
        })}`,
      );
      await render(<SubstitutionInRouter />);
      await expect
        .element(page.getByText(LINK_BANNER_COPY.cannotRead))
        .toBeVisible();
      expect(fieldValue("text-input")).toBe(SUBSTITUTION_EXAMPLE.plaintext);
      expect(keyField().value).toBe(SUBSTITUTION_EXAMPLE.key);
    },
  );
});

describe("Substitution page: the limits and the hand-off", () => {
  it("disables Copy link for a text over the limit and says why", async () => {
    await render(<SubstitutionInRouter />);
    await userEvent.fill(
      textField(),
      "A".repeat(SUBSTITUTION_SHARE_TEXT_LIMIT + 1),
    );
    await expect
      .element(
        page.getByText(
          fillCopy(COPY_LINK_COPY.overShareLimit, {
            limit: SUBSTITUTION_SHARE_TEXT_LIMIT,
          }),
        ),
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeDisabled();
  });

  it("disables Copy link and Open in the lab for an invalid key in Encrypt mode, and enables the lab in Decrypt mode", async () => {
    await render(<SubstitutionInRouter />);
    await userEvent.fill(keyField(), "PHQGIUMEAYLNOFDXJKRCVSTZW");
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.button }))
      .toBeDisabled();
    await expect.element(page.getByText(COPY_LINK_COPY.blocked)).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Open in the lab" }))
      .toBeDisabled();
    await expect.element(page.getByText(OPEN_IN_LAB_COPY.noKey)).toBeVisible();

    await page.getByRole("button", { name: "Decrypt", exact: true }).click();
    await expect
      .element(page.getByRole("button", { name: "Open in the lab" }))
      .toBeEnabled();
  });
});
