import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AtbashPage from "../../app/algorithms/atbash/page";
import { ATBASH_EXAMPLE } from "../../app/algorithms/atbash/examples";
import {
  ATBASH_KEY,
  buildAtbashPayload,
  type AtbashShareState,
} from "../../app/algorithms/atbash/share";
import AffinePage from "../../app/algorithms/affine/page";
import { applyAffinePayload } from "../../app/algorithms/affine/share";
import {
  decodeShare,
  encodeShare,
  type SharePayloadV1,
} from "../../app/share/codec";
import {
  COPY_LINK_COPY,
  LINK_BANNER_COPY,
  fillCopy,
} from "../../app/share/copyLinkCopy";
import { readLink } from "../../app/share/readLink";
import { readShareParam, SHARE_PARAM } from "../../app/share/useFragmentState";

const BASE_URL = window.location.href.split("#")[0] ?? "";

// The keys a shared Atbash link may carry. The break state is never one of them, because Atbash has none.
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

// A link for an Atbash state, as the page would write it.
function atbashLink(state: Partial<AtbashShareState> = {}): string {
  return fragmentFor(
    buildAtbashPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: ATBASH_EXAMPLE.plaintext,
      sectionId: null,
      ...state,
    }),
  );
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

function AtbashInRouter() {
  return (
    <MemoryRouter>
      <AtbashPage />
    </MemoryRouter>
  );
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

describe("Atbash page: Copy link writes the page state", () => {
  it("writes a version 1 link with the input, the reversed alphabet as k and a real step, in the fragment only", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<AtbashInRouter />);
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
    expect(payload.a).toBe("atbash");
    expect(payload.f).toBe("text");
    expect(payload.m).toBe("e");
    expect(payload.i).toBe(ATBASH_EXAMPLE.plaintext);
    expect(payload.k).toBe(ATBASH_KEY);
    expect(payload.s).toBe("enc/c2");
    expect(
      Object.keys(payload).every((key) => ALLOWED_KEYS.includes(key)),
    ).toBe(true);
  });

  it("keeps the query string empty, so the input never reaches the query", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<AtbashInRouter />);
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    const link = new URL(copied[0] ?? "");
    expect(link.search).toBe(new URL(BASE_URL).search);
    expect(new URLSearchParams(link.search).has(SHARE_PARAM)).toBe(false);
  });

  it("says Too long to share when the text is over the link limit", async () => {
    await render(<AtbashInRouter />);
    const field = document.getElementById("text-input");
    if (!(field instanceof HTMLTextAreaElement)) {
      throw new Error("no text input");
    }
    await userEvent.fill(field, "a".repeat(2001));
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeVisible();
  });
});

describe("Atbash page: restoring a link", () => {
  it("restores decrypt mode, the input and the step from a link", async () => {
    setFragment(
      `#s1=${atbashLink({ mode: "decrypt", stepId: "dec/c2", text: "Svool" })}`,
    );
    await render(<AtbashInRouter />);
    await expect.poll(() => fieldValue("text-input")).toBe("Svool");
    await expect
      .element(page.getByText(/Decrypt, step 2 of/).first())
      .toBeVisible();
  });

  it("refuses a link whose k is not the reversed alphabet, keeps the example and shows the cannot-read banner", async () => {
    const payload = buildAtbashPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      sectionId: null,
    });
    setFragment(`#s1=${fragmentFor({ ...payload, k: "5,8" })}`);
    await render(<AtbashInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(ATBASH_EXAMPLE.plaintext);
  });

  it("names the affine page when an affine link is opened here", async () => {
    const payload = buildAtbashPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      sectionId: null,
    });
    setFragment(`#s1=${fragmentFor({ ...payload, a: "affine", k: "5,8" })}`);
    await render(<AtbashInRouter />);
    await expect
      .element(
        page.getByText(
          LINK_BANNER_COPY.wrongCipher.replace("{page}", "Affine cipher"),
        ),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByRole("link", {
          name: fillCopy(LINK_BANNER_COPY.openOn, { page: "Affine cipher" }),
        }),
      )
      .toBeVisible();
  });
});

describe("Atbash page: the link to the affine page", () => {
  it("reads the link back through the affine page's own link reader, with a = 25 and b = 25", async () => {
    await render(<AtbashInRouter />);
    const anchor = document.querySelector<HTMLAnchorElement>(
      'a[href*="/ciphers/affine#"]',
    );
    expect(anchor).not.toBeNull();
    const hash = new URL(anchor?.href ?? "").hash;
    const read = readLink(readShareParam(hash));
    expect(read.kind).toBe("payload");
    if (read.kind !== "payload") return;
    const applied = applyAffinePayload(read.payload);
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(applied.state.a).toBe(25);
    expect(applied.state.b).toBe(25);
    expect(applied.state.stepId).toBe("enc/start");
  });

  it("opens the affine page with a = 25 and b = 25 showing", async () => {
    const atbash = await render(<AtbashInRouter />);
    const anchor = document.querySelector<HTMLAnchorElement>(
      'a[href*="/ciphers/affine#"]',
    );
    const hash = new URL(anchor?.href ?? "").hash;
    // Leave the Atbash page, then open the affine page on the same address the link names.
    await atbash.unmount();
    setFragment(hash);
    await render(<AffineInRouter />);
    await expect.poll(() => numberValue("a (multiplier)")).toBe("25");
    expect(numberValue("b (shift)")).toBe("25");
  });
});
