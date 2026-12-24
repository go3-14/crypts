import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { deflateSync } from "fflate";
import AffinePage from "../../app/algorithms/affine/page";
import { AFFINE_EXAMPLE } from "../../app/algorithms/affine/examples";
import {
  buildAffinePayload,
  type AffineShareState,
} from "../../app/algorithms/affine/share";
import { base64urlEncode } from "../../app/share/base64url";
import {
  COPY_LINK_COPY,
  LINK_BANNER_COPY,
  fillCopy,
} from "../../app/share/copyLinkCopy";
import {
  decodeShare,
  encodeShare,
  type SharePayloadV1,
} from "../../app/share/codec";
import { SHARE_PARAM } from "../../app/share/useFragmentState";

const BASE_URL = window.location.href.split("#")[0] ?? "";

// The keys a shared affine link may carry. The break state is never one of them.
const ALLOWED_KEYS = ["v", "a", "m", "s", "i", "f", "k", "sec"];

// Sets the address fragment before a page mounts, as a learner arriving from a link does.
function setFragment(fragment: string) {
  window.history.replaceState(null, "", `${BASE_URL}${fragment}`);
}

function fragmentFor(payload: SharePayloadV1): string {
  const built = encodeShare(payload);
  if (!built.ok) throw new Error(`payload should encode: ${built.reason}`);
  return built.fragment;
}

// A link for an affine state, as the page would write it.
function affineLink(state: Partial<AffineShareState> = {}): string {
  return fragmentFor(
    buildAffinePayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: AFFINE_EXAMPLE.plaintext,
      a: AFFINE_EXAMPLE.a,
      b: AFFINE_EXAMPLE.b,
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
  if (!(element instanceof HTMLTextAreaElement)) {
    throw new Error(`no text area ${id}`);
  }
  return element.value;
}

// The value of a labelled number field, read through its label.
function numberValue(label: string): string {
  const field = Array.from(document.querySelectorAll("label"))
    .filter((item) => item.textContent === label)
    .map((item) => document.getElementById(item.htmlFor))[0];
  return (field as HTMLInputElement | undefined)?.value ?? "";
}

function AffineInRouter() {
  return (
    <MemoryRouter>
      <AffinePage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

afterEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

describe("Affine page: Copy link writes the page state", () => {
  it("writes a version 1 link with the input, a, b and a real step, in the fragment only", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<AffineInRouter />);
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    expect(copied).toHaveLength(1);
    const link = new URL(copied[0] ?? "");
    const fragment = new URLSearchParams(link.hash.slice(1)).get(SHARE_PARAM);
    const decoded = decodeShare(fragment ?? "");
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    const payload = decoded.payload;
    expect(payload.a).toBe("affine");
    expect(payload.f).toBe("text");
    expect(payload.m).toBe("e");
    expect(payload.i).toBe(AFFINE_EXAMPLE.plaintext);
    expect(payload.k).toBe(`${AFFINE_EXAMPLE.a},${AFFINE_EXAMPLE.b}`);
    expect(payload.s).toBe("enc/c2");
    expect(
      Object.keys(payload).every((key) => ALLOWED_KEYS.includes(key)),
    ).toBe(true);
  });
});

describe("Affine page: restoring a link", () => {
  it("restores the page with a = 25 and b = 25 from a link", async () => {
    setFragment(`#s1=${affineLink({ a: 25, b: 25, stepId: "enc/c1" })}`);
    await render(<AffineInRouter />);
    await expect.poll(() => numberValue("a (multiplier)")).toBe("25");
    expect(numberValue("b (shift)")).toBe("25");
    expect(fieldValue("text-input")).toBe(AFFINE_EXAMPLE.plaintext);
  });

  it("keeps the query string empty and never restores a break state from a link", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<AffineInRouter />);
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    const link = new URL(copied[0] ?? "");
    // The harness adds its own query to the page address, so the test compares with the page's query.
    expect(link.search).toBe(new URL(BASE_URL).search);
    expect(new URLSearchParams(link.search).has(SHARE_PARAM)).toBe(false);
    const fragment = new URLSearchParams(link.hash.slice(1)).get(SHARE_PARAM);
    const decoded = decodeShare(fragment ?? "");
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    const json = JSON.stringify(decoded.payload);
    expect(json).not.toMatch(/practice|reveal|check|rank|search|solve|guess/i);
  });

  it("refuses a = 26, keeps the working example and shows the cannot-read banner", async () => {
    const payload = buildAffinePayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      a: 5,
      b: 8,
      sectionId: null,
    });
    setFragment(`#s1=${rawLink({ ...payload, k: "26,8" })}`);
    await render(<AffineInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(AFFINE_EXAMPLE.plaintext);
    expect(numberValue("a (multiplier)")).toBe(String(AFFINE_EXAMPLE.a));
    expect(numberValue("b (shift)")).toBe(String(AFFINE_EXAMPLE.b));
  });

  it("names the Caesar page when a Caesar link is opened here", async () => {
    const payload = buildAffinePayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      a: 5,
      b: 8,
      sectionId: null,
    });
    setFragment(`#s1=${rawLink({ ...payload, a: "caesar", k: "3" })}`);
    await render(<AffineInRouter />);
    await expect
      .element(
        page.getByText(
          LINK_BANNER_COPY.wrongCipher.replace("{page}", "Caesar cipher"),
        ),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByRole("link", {
          name: fillCopy(LINK_BANNER_COPY.openOn, { page: "Caesar cipher" }),
        }),
      )
      .toBeVisible();
  });
});
