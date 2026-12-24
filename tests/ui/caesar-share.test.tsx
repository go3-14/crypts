import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { deflateSync } from "fflate";
import CaesarPage from "../../app/algorithms/caesar/page";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { buildCaesarTrace } from "../../app/algorithms/caesar/trace";
import {
  buildCaesarPayload,
  type CaesarShareState,
} from "../../app/algorithms/caesar/share";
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

// The working example as the step player counts it: one step per character, the first 400 only.
const EXAMPLE_CHARS = Array.from(CAESAR_EXAMPLE.plaintext).slice(0, 400).length;

// The keys a shared Caesar link may carry. The break state is never one of them.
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

// A link for a Caesar state, as the page would write it.
function caesarLink(state: Partial<CaesarShareState> = {}): string {
  return fragmentFor(
    buildCaesarPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: CAESAR_EXAMPLE.plaintext,
      shift: CAESAR_EXAMPLE.shift,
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

// The step counter in the player header, for example "Decrypt, step 3 of 11".
function stepCounter(): string {
  const match = /(Encrypt|Decrypt), step \d+ of \d+/.exec(
    document.body.textContent ?? "",
  );
  return match?.[0] ?? "";
}

function fieldValue(id: string): string {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLTextAreaElement)) {
    throw new Error(`no text area ${id}`);
  }
  return element.value;
}

function fieldLocator(selector: string) {
  const element = document.querySelector(selector);
  if (element === null) throw new Error(`no element ${selector}`);
  return page.elementLocator(element);
}

function CaesarInRouter() {
  return (
    <MemoryRouter>
      <CaesarPage />
    </MemoryRouter>
  );
}

// The letters of a text as the caesar trace would show them, for a step lookup in the tests.
function traceFor(mode: "encrypt" | "decrypt", text: string, shift: number) {
  return buildCaesarTrace({ mode, text, shift });
}

// A deterministic run of printable characters. Random-looking text does not compress, so a link made
// from it is long, which the too-long test needs.
function scrambledText(length: number): string {
  const symbols =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 !\"#$%&'()*+,-./:;<=>?@[]^_`{|}~";
  let state = 12345;
  let out = "";
  for (let i = 0; i < length; i++) {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    out += symbols[state % symbols.length];
  }
  return out;
}

beforeEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

afterEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

describe("Caesar page: Copy link writes the page state", () => {
  it("writes a version 1 link with the input, shift and a real step, in the fragment only", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<CaesarInRouter />);
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    expect(copied).toHaveLength(1);
    const link = new URL(copied[0] ?? "");
    // The harness adds its own query to the page address, so the test compares with the page's query.
    expect(link.search).toBe(new URL(BASE_URL).search);
    expect(new URLSearchParams(link.search).has(SHARE_PARAM)).toBe(false);
    const fragment = new URLSearchParams(link.hash.slice(1)).get(SHARE_PARAM);
    const decoded = decodeShare(fragment ?? "");
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;

    const payload = decoded.payload;
    expect(payload.a).toBe("caesar");
    expect(payload.f).toBe("text");
    expect(payload.m).toBe("e");
    expect(payload.i).toBe(CAESAR_EXAMPLE.plaintext);
    expect(payload.k).toBe(String(CAESAR_EXAMPLE.shift));
    expect(payload.s).toBe("enc/c2");
    expect(
      traceFor("encrypt", payload.i, Number(payload.k)).find(payload.s),
    ).toBeGreaterThanOrEqual(0);
    expect(
      Object.keys(payload).every((key) => ALLOWED_KEYS.includes(key)),
    ).toBe(true);
  });

  it("restores the same input, shift and step from a copied link", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    const first = await render(<CaesarInRouter />);
    await page.getByRole("button", { name: "Decrypt", exact: true }).click();
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: "Step forward" }).click();
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();
    const link = new URL(copied[0] ?? "");
    await first.unmount();
    window.history.replaceState(null, "", `${BASE_URL}${link.hash}`);

    await render(<CaesarInRouter />);
    await expect
      .poll(() => stepCounter())
      .toBe(`Decrypt, step 2 of ${EXAMPLE_CHARS}`);
    await expect
      .element(page.getByRole("button", { name: "Decrypt", exact: true }))
      .toHaveAttribute("aria-pressed", "true");
    expect(fieldValue("text-input")).toBe(CAESAR_EXAMPLE.plaintext);
    await expect
      .element(page.getByRole("slider", { name: "Shift", exact: true }))
      .toHaveAttribute("aria-valuetext", "Shift 3 (D). H becomes K.");
  });

  it("restores a link that names another shift, input and step", async () => {
    setFragment(
      `#s1=${fragmentFor(
        buildCaesarPayload({
          mode: "decrypt",
          stepId: "dec/c3",
          text: "KHOOR ZRUOG",
          shift: 7,
          sectionId: null,
        }),
      )}`,
    );
    await render(<CaesarInRouter />);
    await expect.poll(() => stepCounter()).toBe("Decrypt, step 3 of 11");
    expect(fieldValue("text-input")).toBe("KHOOR ZRUOG");
    await expect
      .element(page.getByRole("slider", { name: "Shift", exact: true }))
      .toHaveAttribute("aria-valuetext", "Shift 7 (H). H becomes O.");
    expect(new URLSearchParams(window.location.search).has(SHARE_PARAM)).toBe(
      false,
    );
  });

  it("opens at the start of the operation for a step this version does not have", async () => {
    setFragment(
      `#s1=${fragmentFor(
        buildCaesarPayload({
          mode: "encrypt",
          stepId: "enc/c999",
          text: "HELLO",
          shift: 3,
          sectionId: null,
        }),
      )}`,
    );
    await render(<CaesarInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.stepNotFound))
      .toBeVisible();
    expect(stepCounter()).toBe("Encrypt, step 0 of 5");
  });

  it("never writes the ranking, the guessed shift or the reveal into the link", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<CaesarInRouter />);
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    await expect
      .element(
        page.getByRole("heading", { name: "All 26 shifts, ranked by fit" }),
      )
      .toBeVisible();
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();

    const link = new URL(copied[0] ?? "");
    const fragment = new URLSearchParams(link.hash.slice(1)).get(SHARE_PARAM);
    const decoded = decodeShare(fragment ?? "");
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    // The shift in the link is the learner's wheel value, never the practice shift the ranking reveals.
    expect(decoded.payload.k).toBe(String(CAESAR_EXAMPLE.shift));
    expect(
      Object.keys(decoded.payload).every((key) => ALLOWED_KEYS.includes(key)),
    ).toBe(true);
    const json = JSON.stringify(decoded.payload);
    expect(json).not.toMatch(/rank|pick|reveal|practice|chi/i);
  });

  it("returns the break to the practice ciphertext when a link is opened", async () => {
    setFragment(`#s1=${caesarLink({ stepId: "enc/c1" })}`);
    await render(<CaesarInRouter />);
    await expect
      .poll(() => stepCounter())
      .toBe(`Encrypt, step 1 of ${EXAMPLE_CHARS}`);
    await expect
      .element(page.getByRole("button", { name: "Practice ciphertext" }))
      .toHaveAttribute("aria-pressed", "true");
  });

  it("drops the link from the address once the learner changes the input", async () => {
    setFragment(`#s1=${caesarLink()}`);
    await render(<CaesarInRouter />);
    await expect.poll(() => window.location.hash.includes("s1=")).toBe(true);
    await fieldLocator("#text-input").fill("Changed text");
    await expect.poll(() => window.location.hash.includes("s1=")).toBe(false);
  });
});

describe("Caesar page: links that cannot be used", () => {
  it("refuses shift 26, keeps the example and shows the banner", async () => {
    const payload = buildCaesarPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      shift: 3,
      sectionId: null,
    });
    setFragment(`#s1=${rawLink({ ...payload, k: "26" })}`);
    await render(<CaesarInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(CAESAR_EXAMPLE.plaintext);
    await expect
      .element(page.getByRole("slider", { name: "Shift", exact: true }))
      .toHaveAttribute("aria-valuetext", "Shift 3 (D). H becomes K.");
  });

  it("refuses a shift with a leading zero or a sign, not only out-of-range values", async () => {
    const payload = buildCaesarPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      shift: 3,
      sectionId: null,
    });
    setFragment(`#s1=${rawLink({ ...payload, k: "+3" })}`);
    await render(<CaesarInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(CAESAR_EXAMPLE.plaintext);
  });

  it("names the AES page and keeps the shared state when an AES link is opened here", async () => {
    const payload = buildCaesarPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      shift: 3,
      sectionId: null,
    });
    setFragment(`#s1=${rawLink({ ...payload, a: "aes" })}`);
    await render(<CaesarInRouter />);
    await expect
      .element(
        page.getByText(LINK_BANNER_COPY.wrongCipher.replace("{page}", "AES")),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByRole("link", {
          name: fillCopy(LINK_BANNER_COPY.openOn, { page: "AES" }),
        }),
      )
      .toBeVisible();
    const href =
      page
        .getByRole("link", {
          name: fillCopy(LINK_BANNER_COPY.openOn, { page: "AES" }),
        })
        .element()
        .getAttribute("href") ?? "";
    expect(href).toMatch(/^\/ciphers\/aes#s1=v1\./);
  });

  it("shows the unknown-version banner and keeps the example", async () => {
    setFragment("#s1=v2.abcdef");
    await render(<CaesarInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(CAESAR_EXAMPLE.plaintext);
  });
});

describe("Caesar page: length and privacy beside Copy link", () => {
  it("shows the privacy warning and an enabled button for a normal input", async () => {
    await render(<CaesarInRouter />);
    await expect.element(page.getByText(COPY_LINK_COPY.warning)).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.button }))
      .toBeEnabled();
  });

  it("shows Too long to share and disables the button for an input over 2000 characters", async () => {
    await render(<CaesarInRouter />);
    await fieldLocator("#text-input").fill("a".repeat(2001));
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeDisabled();
  });

  it("shows Too long to share when the encoded link would be longer than 2000 characters", async () => {
    await render(<CaesarInRouter />);
    await fieldLocator("#text-input").fill(scrambledText(1990));
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeDisabled();
    await expect.element(page.getByText(COPY_LINK_COPY.warning)).toBeVisible();
  });
});

describe("Caesar page: section links", () => {
  it("scrolls to an attack row named in the address", async () => {
    setFragment("#attack-frequency");
    await render(<CaesarInRouter />);
    await expect
      .poll(() => {
        const element = document.getElementById("attack-frequency");
        return element === null
          ? null
          : element.getBoundingClientRect().top <= window.innerHeight &&
              element.getBoundingClientRect().top >= 0;
      })
      .toBe(true);
    expect(window.scrollY).toBeGreaterThan(0);
  });

  it("scrolls to a live demo named in the address", async () => {
    setFragment("#demo-brute-force");
    await render(<CaesarInRouter />);
    await expect
      .poll(() => {
        const element = document.getElementById("demo-brute-force");
        return element === null
          ? null
          : element.getBoundingClientRect().top <= window.innerHeight &&
              element.getBoundingClientRect().top >= 0;
      })
      .toBe(true);
    expect(window.scrollY).toBeGreaterThan(0);
  });
});

describe("the link payload type", () => {
  it("uses the shared picklist value caesar", () => {
    const payload = buildCaesarPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "HELLO",
      shift: 3,
      sectionId: null,
    });
    expect(payload.a).toBe("caesar");
    expect(payload.k).toBe("3");
  });
});
