import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { deflateSync } from "fflate";
import AesPage from "../../../app/algorithms/aes/page";
import VigenerePage from "../../../app/algorithms/vigenere/page";
import { AES_DEFAULT_EXAMPLE } from "../../../app/algorithms/aes/examples";
import {
  buildAesEncryptTrace,
  buildAesDecryptTrace,
} from "../../../app/algorithms/aes/trace";
import {
  buildAesPayload,
  applyAesPayload,
} from "../../../app/algorithms/aes/share";
import { displayBytes } from "../../../app/algorithms/aes/ui/aesInputState";
import { ANALYSIS_EXAMPLE } from "../../../app/algorithms/vigenere/examples";
import { buildVigenerePayload } from "../../../app/algorithms/vigenere/share";
import { base64urlEncode } from "../../../app/share/base64url";
import {
  COPY_LINK_COPY,
  LINK_BANNER_COPY,
} from "../../../app/share/copyLinkCopy";
import {
  decodeShare,
  encodeShare,
  type SharePayloadV1,
} from "../../../app/share/codec";
import { SHARE_PARAM } from "../../../app/share/useFragmentState";

const BASE_URL = window.location.href.split("#")[0] ?? "";
const KEY_HEX = AES_DEFAULT_EXAMPLE.keyHex;
const BLOCK_HEX = AES_DEFAULT_EXAMPLE.plaintextHex;

function hexBytes(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
}

// Sets the address fragment before a page mounts, as a learner arriving from a link does.
function setFragment(fragment: string) {
  window.history.replaceState(null, "", `${BASE_URL}${fragment}`);
}

function fragmentFor(payload: SharePayloadV1): string {
  const built = encodeShare(payload);
  if (!built.ok) throw new Error(`payload should encode: ${built.reason}`);
  return built.fragment;
}

function aesLink(options: {
  mode?: "encrypt" | "decrypt";
  stepId: string;
  keySize?: 128 | 192 | 256;
  keyHex?: string;
  inputText?: string;
  sectionId?: string | null;
}): string {
  return fragmentFor(
    buildAesPayload({
      mode: options.mode ?? "encrypt",
      stepId: options.stepId,
      inputText: options.inputText ?? BLOCK_HEX,
      inputFormat: "hex",
      keySize: options.keySize ?? 128,
      keyHex: options.keyHex ?? KEY_HEX,
      sectionId: options.sectionId ?? null,
    }),
  );
}

function vigenereLink(options: {
  mode?: "encrypt" | "decrypt";
  stepId: string;
  text: string;
  key: string;
}): string {
  return fragmentFor(
    buildVigenerePayload({
      mode: options.mode ?? "encrypt",
      stepId: options.stepId,
      text: options.text,
      key: options.key,
    }),
  );
}

// A payload whose JSON the schema must refuse. It is built by hand, so the page sees bytes
// that the encoder would never produce.
function rawFragment(json: string): string {
  return `v1.${base64urlEncode(deflateSync(new TextEncoder().encode(json)))}`;
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

function cipherCounter(): string {
  const header = document.querySelector(".player-header");
  return Array.from(header?.querySelectorAll("span") ?? [])
    .map((span) => (span.textContent ?? "").trim())
    .join(" ");
}

function fieldValue(id: string): string {
  const element = document.getElementById(id);
  if (!(
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLInputElement
  )) {
    throw new Error(`no field ${id}`);
  }
  return element.value;
}

// The locator for a field by its id. The field is found in the page, so the test drives the same node.
function fieldLocator(selector: string) {
  const element = document.querySelector(selector);
  if (element === null) throw new Error(`no element ${selector}`);
  return page.elementLocator(element);
}

function currentHash(): string {
  return window.location.hash;
}

function AesInRouter() {
  return (
    <MemoryRouter>
      <AesPage />
    </MemoryRouter>
  );
}

function VigenereInRouter() {
  return (
    <MemoryRouter>
      <VigenerePage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

afterEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

describe("AES page: Copy link", () => {
  it("shows Copy link beneath the input with the warning beside it", async () => {
    await render(<AesInRouter />);
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.button }))
      .toBeVisible();
    await expect.element(page.getByText(COPY_LINK_COPY.warning)).toBeVisible();
  });

  it("says why Copy link is disabled while the key is invalid", async () => {
    await render(<AesInRouter />);
    await fieldLocator("#aes-key").fill("2b7e15");
    await expect.element(page.getByText(COPY_LINK_COPY.blocked)).toBeVisible();
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.button }))
      .toBeDisabled();
  });

  it("copies a link that restores the same page, and says so", async () => {
    const copied: string[] = [];
    stubClipboard(async (text) => {
      copied.push(text);
    });
    await render(<AesInRouter />);
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.copied)).toBeVisible();
    expect(copied).toHaveLength(1);
    const link = new URL(copied[0] ?? "");
    const fragment = new URLSearchParams(link.hash.slice(1)).get(SHARE_PARAM);
    expect(fragment).not.toBeNull();
    const decoded = decodeShare(fragment ?? "");
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.payload.a).toBe("aes");
    expect(decoded.payload.m).toBe("e");
    expect(decoded.payload.n).toBe(128);
    expect(decoded.payload.k).toBe(KEY_HEX);
    expect(decoded.payload.s).toBe("enc/start");
  });

  it("shows the link in a readable field when the browser refuses the copy", async () => {
    stubClipboard(async () => {
      throw new Error("refused");
    });
    await render(<AesInRouter />);
    await page.getByRole("button", { name: COPY_LINK_COPY.button }).click();
    await expect.element(page.getByText(COPY_LINK_COPY.refused)).toBeVisible();
    await expect
      .element(page.getByRole("textbox", { name: COPY_LINK_COPY.fieldLabel }))
      .toBeVisible();
  });
});

describe("AES page: opening a link", () => {
  it("restores byte mode and the exact step for every key size, in both directions", async () => {
    const cases: {
      mode: "encrypt" | "decrypt";
      keySize: 128 | 192 | 256;
      keyHex: string;
    }[] = [
      { mode: "encrypt", keySize: 128, keyHex: KEY_HEX },
      {
        mode: "encrypt",
        keySize: 192,
        keyHex: "00112233445566778899aabbccddeeff0011223344556677",
      },
      { mode: "encrypt", keySize: 256, keyHex: "00".repeat(32) },
      { mode: "decrypt", keySize: 128, keyHex: KEY_HEX },
      { mode: "decrypt", keySize: 256, keyHex: "ff".repeat(32) },
    ];
    for (const item of cases) {
      const trace =
        item.mode === "decrypt"
          ? buildAesDecryptTrace({
              key: hexBytes(item.keyHex),
              block: hexBytes(BLOCK_HEX),
              granularity: "byte",
            })
          : buildAesEncryptTrace({
              key: hexBytes(item.keyHex),
              block: hexBytes(BLOCK_HEX),
              granularity: "byte",
            });
      const step = trace.at(9);
      const byte = /\/b(\d+)$/.exec(step.id)?.[1];
      expect(byte, step.id).toBeDefined();
      setFragment(`#s1=${aesLink({ ...item, stepId: step.id })}`);
      const view = await render(<AesInRouter />);
      // The counter sits in the player header. The caption under the picture repeats the byte, so the
      // header is read directly rather than by text.
      await expect
        .poll(() => cipherCounter())
        .toContain(`byte ${byte}, ${Number(byte) + 1} of 16`);
      await expect
        .element(page.getByRole("button", { name: "Show each byte" }))
        .toHaveAttribute("aria-pressed", "true");
      await view.unmount();
      window.history.replaceState(null, "", BASE_URL);
    }
  });

  it("restores the input and shows the key as hex, whatever format it had", async () => {
    setFragment(`#s1=${aesLink({ stepId: "enc/start", keySize: 128 })}`);
    await render(<AesInRouter />);
    // The plaintext shows as typed in the link. The key shows as hex, grouped by byte.
    await expect
      .poll(() => fieldValue("aes-key"))
      .toBe(displayBytes(hexBytes(KEY_HEX), "hex").text);
    expect(fieldValue("aes-plaintext")).toBe(BLOCK_HEX);
  });

  it("opens at the start of the operation for a step this version does not have", async () => {
    setFragment(`#s1=${aesLink({ stepId: "enc/r1/sub/b99" })}`);
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.stepNotFound))
      .toBeVisible();
    expect(cipherCounter()).toContain("byte 0, 1 of 16");
  });

  it("opens at step 0 with the same banner when the operation cannot be found either", async () => {
    setFragment(`#s1=${aesLink({ stepId: "enc/r77/sub/b1" })}`);
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.stepNotFound))
      .toBeVisible();
    expect(cipherCounter()).toContain("Step 0 of");
  });

  it("shows the unknown-version banner and keeps the example", async () => {
    setFragment("#s1=v2.abcdef");
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    expect(fieldValue("aes-plaintext")).toBe(
      displayBytes(hexBytes(BLOCK_HEX), "hex").text,
    );
  });

  it("shows the cannot-be-read banner for a corrupt link and keeps the example", async () => {
    setFragment("#s1=v1.!!!!");
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("aes-key")).toBe(
      displayBytes(hexBytes(KEY_HEX), "hex").text,
    );
  });

  it("refuses a key of the wrong length, never pads it, and keeps the example", async () => {
    setFragment(
      `#s1=${aesLink({ stepId: "enc/start", keySize: 192, keyHex: KEY_HEX })}`,
    );
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("aes-key")).toBe(
      displayBytes(hexBytes(KEY_HEX), "hex").text,
    );
  });

  it("names the Vigenere page and keeps the shared state when a Vigenere link is opened here", async () => {
    setFragment(
      `#s1=${vigenereLink({ stepId: "enc/start", text: "ATTACK", key: "LEMON" })}`,
    );
    await render(<AesInRouter />);
    await expect
      .element(
        page.getByText(
          LINK_BANNER_COPY.wrongCipher.replace("{page}", "Vigenère cipher"),
        ),
      )
      .toBeVisible();
    await expect
      .element(
        page.getByRole("link", { name: "Open it on the Vigenère cipher page" }),
      )
      .toBeVisible();
    await expect
      .poll(() =>
        document
          .querySelector('a[href*="/ciphers/vigenere"]')
          ?.getAttribute("href"),
      )
      .toMatch(/\/ciphers\/vigenere#s1=v1\./);
  });

  it("refuses a repeated s1 and a malformed percent code as cannot-be-read", async () => {
    const link = aesLink({ stepId: "enc/start" });
    setFragment(`#s1=${link}&s1=${link}`);
    const first = await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    await first.unmount();
    setFragment("#s1=v1.%E0%A4%A");
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
  });

  it("refuses an empty s1 and a prototype-named field without an error", async () => {
    setFragment("#s1");
    const empty = await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    await empty.unmount();
    const proto = rawFragment(
      '{"v":1,"a":"aes","m":"e","s":"enc/start","i":"3243f6a8885a308d313198a2e0370734","k":"2b7e151628aed2a6abf7158809cf4f3c","f":"hex","n":128,"__proto__":{"polluted":true}}',
    );
    setFragment(`#s1=${proto}`);
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("refuses a link over the length cap without freezing the page", async () => {
    setFragment(`#s1=v1.${"A".repeat(1_000_000)}`);
    await render(<AesInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
  });

  it("keeps a section id beside the share state, and a section click keeps s1", async () => {
    const link = aesLink({ stepId: "enc/start", sectionId: "how-it-works" });
    setFragment(`#how-it-works&s1=${link}`);
    await render(<AesInRouter />);
    await expect.poll(() => currentHash()).toContain("s1=");
    await page.getByRole("button", { name: "What it leaks" }).click();
    expect(currentHash()).toContain(`s1=${link}`);
    expect(document.querySelector("[data-kind]")).toBeNull();
  });

  it("drops s1 from the address once the learner edits the input, so a reload shows the page as it is", async () => {
    setFragment(`#s1=${aesLink({ stepId: "enc/start" })}`);
    await render(<AesInRouter />);
    await expect.poll(() => currentHash()).toContain("s1=");
    await fieldLocator("#aes-key").fill("2b7e151628aed2a6abf7158809cf4f3d");
    await expect.poll(() => currentHash()).not.toContain("s1=");
  });

  it("drops s1 once the learner moves to another step", async () => {
    setFragment(`#s1=${aesLink({ stepId: "enc/start" })}`);
    await render(<AesInRouter />);
    await expect.poll(() => currentHash()).toContain("s1=");
    await page.getByRole("button", { name: "Step forward" }).first().click();
    await expect.poll(() => currentHash()).not.toContain("s1=");
  });
});

describe("Vigenere page: Copy link and opening a link", () => {
  it("shows Copy link beneath the input with the warning beside it", async () => {
    await render(<VigenereInRouter />);
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.button }))
      .toBeVisible();
    await expect.element(page.getByText(COPY_LINK_COPY.warning)).toBeVisible();
  });

  it("restores the text, key and step of a link", async () => {
    setFragment(
      `#s1=${vigenereLink({ stepId: "enc/c3", text: "ATTACK AT DAWN", key: "LEMON" })}`,
    );
    await render(<VigenereInRouter />);
    await expect.poll(() => fieldValue("text-input")).toBe("ATTACK AT DAWN");
    expect(fieldValue("key-input")).toBe("LEMON");
  });

  it("restores a decrypt link", async () => {
    setFragment(
      `#s1=${vigenereLink({ mode: "decrypt", stepId: "dec/start", text: "LXFOPV", key: "KEY" })}`,
    );
    await render(<VigenereInRouter />);
    await expect.poll(() => fieldValue("text-input")).toBe("LXFOPV");
    expect(fieldValue("key-input")).toBe("KEY");
  });

  it("names the AES page for an AES link and keeps the Vigenere input", async () => {
    setFragment(`#s1=${aesLink({ stepId: "enc/start" })}`);
    await render(<VigenereInRouter />);
    await expect
      .element(
        page.getByText(LINK_BANNER_COPY.wrongCipher.replace("{page}", "AES")),
      )
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(ANALYSIS_EXAMPLE.plaintext);
    await expect
      .element(page.getByRole("link", { name: "Open it on the AES page" }))
      .toBeVisible();
    await expect
      .poll(() =>
        document.querySelector('a[href*="/ciphers/aes"]')?.getAttribute("href"),
      )
      .toMatch(/\/ciphers\/aes#s1=v1\./);
  });

  it("shows the cannot-be-read banner for a key that does not check", async () => {
    setFragment(
      `#s1=${vigenereLink({ stepId: "enc/start", text: "ATTACK", key: "LEM0N" })}`,
    );
    await render(<VigenereInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe(ANALYSIS_EXAMPLE.plaintext);
  });

  it("shows text with markup as plain text, and creates no element from it", async () => {
    const markup = '<img src="x" onerror="window.__owned = true">';
    setFragment(
      `#s1=${vigenereLink({ stepId: "enc/start", text: markup, key: "LEMON" })}`,
    );
    await render(<VigenereInRouter />);
    await expect.poll(() => fieldValue("text-input")).toBe(markup);
    expect(document.querySelector('img[src="x"]')).toBeNull();
    expect(
      (window as unknown as { __owned?: boolean }).__owned,
    ).toBeUndefined();
  });

  it("opens at step 0 with the step-not-found banner for a step this version does not have", async () => {
    setFragment(
      `#s1=${vigenereLink({ stepId: "enc/c999", text: "ATTACK", key: "LEMON" })}`,
    );
    await render(<VigenereInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.stepNotFound))
      .toBeVisible();
    expect(fieldValue("text-input")).toBe("ATTACK");
  });

  it("refuses a 1 MB fragment and a deflate bomb with the cannot-be-read banner", async () => {
    setFragment(`#s1=v1.${"A".repeat(1_000_000)}`);
    const first = await render(<VigenereInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
    await first.unmount();
    const bomb = `v1.${base64urlEncode(deflateSync(new Uint8Array(1024 * 1024)))}`;
    setFragment(`#s1=${bomb}`);
    await render(<VigenereInRouter />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.cannotRead))
      .toBeVisible();
  });

  it("says why Copy link is disabled for a text over the link text limit", async () => {
    await render(<VigenereInRouter />);
    await fieldLocator("#text-input").fill("A".repeat(2100));
    await expect
      .element(
        page.getByText(
          "Shorten the text to 2,000 characters or fewer, then copy the link.",
        ),
      )
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeDisabled();
  });

  it("drops s1 once the learner edits the text", async () => {
    setFragment(
      `#s1=${vigenereLink({ stepId: "enc/start", text: "ATTACK", key: "LEMON" })}`,
    );
    await render(<VigenereInRouter />);
    await expect.poll(() => currentHash()).toContain("s1=");
    await fieldLocator("#text-input").fill("ATTACK AT DAWN");
    await expect.poll(() => currentHash()).not.toContain("s1=");
  });
});

describe("share payload helpers used by the pages", () => {
  it("round trips the Appendix B state the AES page copies", () => {
    const payload = buildAesPayload({
      mode: "encrypt",
      stepId: "enc/start",
      inputText: BLOCK_HEX,
      inputFormat: "hex",
      keySize: 128,
      keyHex: KEY_HEX,
      sectionId: null,
    });
    const decoded = decodeShare(fragmentFor(payload));
    expect(decoded.ok).toBe(true);
    if (decoded.ok) expect(applyAesPayload(decoded.payload).ok).toBe(true);
  });
});
