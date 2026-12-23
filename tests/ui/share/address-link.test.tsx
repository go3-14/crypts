import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { BrowserRouter, useNavigate } from "react-router";
import AesPage from "../../../app/algorithms/aes/page";
import VigenerePage from "../../../app/algorithms/vigenere/page";
import { AES_DEFAULT_EXAMPLE } from "../../../app/algorithms/aes/examples";
import { buildAesPayload } from "../../../app/algorithms/aes/share";
import { displayBytes } from "../../../app/algorithms/aes/ui/aesInputState";
import { buildVigenerePayload } from "../../../app/algorithms/vigenere/share";
import { LINK_BANNER_COPY } from "../../../app/share/copyLinkCopy";
import { encodeShare } from "../../../app/share/codec";

// Opening a link while the page is open, and keeping a bad link's banner in view. These tests run the
// pages inside a BrowserRouter, as the site does, so a router navigation changes the real address.

const ORIGINAL_VIEWPORT = {
  width: window.innerWidth,
  height: window.innerHeight,
};
const PATH = window.location.pathname;
const KEY_HEX = AES_DEFAULT_EXAMPLE.keyHex;
const BLOCK_HEX = AES_DEFAULT_EXAMPLE.plaintextHex;
const KEY_256 = "00".repeat(32);

function fragmentFor(payload: Parameters<typeof encodeShare>[0]): string {
  const built = encodeShare(payload);
  if (!built.ok) throw new Error(`payload should encode: ${built.reason}`);
  return built.fragment;
}

function aesLink(options: {
  stepId?: string;
  keySize?: 128 | 192 | 256;
  keyHex?: string;
  inputText?: string;
  sectionId?: string | null;
}): string {
  return fragmentFor(
    buildAesPayload({
      mode: "encrypt",
      stepId: options.stepId ?? "enc/start",
      inputText: options.inputText ?? BLOCK_HEX,
      inputFormat: "hex",
      keySize: options.keySize ?? 128,
      keyHex: options.keyHex ?? KEY_HEX,
      sectionId: options.sectionId ?? null,
    }),
  );
}

function vigenereLink(text: string, key: string): string {
  return fragmentFor(
    buildVigenerePayload({
      mode: "encrypt",
      stepId: "enc/start",
      text,
      key,
    }),
  );
}

// Sets the address the way a learner pasting a link into the address bar does, and fires hashchange.
function pasteFragment(fragment: string) {
  window.location.hash = `s1=${fragment}`;
}

function fieldLocator(id: string) {
  const element = document.getElementById(id);
  if (element === null) throw new Error(`no field ${id}`);
  return page.elementLocator(element);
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

// Where the banner sits, against the sticky header and section nav, in the current viewport.
function bannerPlacement(): {
  top: number;
  bottom: number;
  stickyBottom: number;
  viewportHeight: number;
} {
  const banner = document.querySelector(".bad-link-banner");
  if (!(banner instanceof HTMLElement)) throw new Error("no banner");
  const rect = banner.getBoundingClientRect();
  let stickyBottom = 0;
  for (const element of document.querySelectorAll<HTMLElement>(
    ".site-header, .section-nav",
  )) {
    stickyBottom = Math.max(
      stickyBottom,
      element.getBoundingClientRect().bottom,
    );
  }
  return {
    top: rect.top,
    bottom: rect.bottom,
    stickyBottom,
    viewportHeight: window.innerHeight,
  };
}

async function expectBannerInView(): Promise<void> {
  await vi.waitFor(() => {
    const { top, bottom, stickyBottom, viewportHeight } = bannerPlacement();
    expect(top).toBeGreaterThanOrEqual(stickyBottom);
    expect(bottom).toBeLessThanOrEqual(viewportHeight);
  });
}

// A learner's navigation inside the router: the same route with a new hash, as a Link would do.
function NavigateTo({ fragment }: { fragment: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(`${PATH}#s1=${fragment}`)}>
      Go to link
    </button>
  );
}

function AesRouted({ navigateTo }: { navigateTo?: string }) {
  return (
    <BrowserRouter>
      {navigateTo === undefined ? null : <NavigateTo fragment={navigateTo} />}
      <AesPage />
    </BrowserRouter>
  );
}

function VigenereRouted({ navigateTo }: { navigateTo?: string }) {
  return (
    <BrowserRouter>
      {navigateTo === undefined ? null : <NavigateTo fragment={navigateTo} />}
      <VigenerePage />
    </BrowserRouter>
  );
}

beforeEach(() => {
  window.history.replaceState(null, "", PATH);
});

afterEach(async () => {
  window.history.replaceState(null, "", PATH);
  await page.viewport(ORIGINAL_VIEWPORT.width, ORIGINAL_VIEWPORT.height);
});

describe("the banner is in view", () => {
  it("AES: a bad link's banner is below the sticky header at 1280 x 800", async () => {
    await page.viewport(1280, 800);
    window.history.replaceState(null, "", `${PATH}#s1=v9.abc`);
    await render(<AesRouted />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    await expectBannerInView();
  });

  it("AES: the banner is in view at 320 x 640", async () => {
    await page.viewport(320, 640);
    window.history.replaceState(null, "", `${PATH}#s1=v9.abc`);
    await render(<AesRouted />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    await expectBannerInView();
  });

  it("AES: a step this version lacks, naming a section, shows the banner first", async () => {
    await page.viewport(1280, 800);
    window.history.replaceState(
      null,
      "",
      `${PATH}#how-it-works&s1=${aesLink({ stepId: "enc/zz", sectionId: "how-it-works" })}`,
    );
    await render(<AesRouted />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.stepNotFound))
      .toBeVisible();
    await expectBannerInView();
  });

  it("Vigenere: a bad link's banner is in view at 1280 x 800", async () => {
    await page.viewport(1280, 800);
    window.history.replaceState(null, "", `${PATH}#s1=v9.abc`);
    await render(<VigenereRouted />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    await expectBannerInView();
  });

  it("Vigenere: the banner is in view at 320 x 640", async () => {
    await page.viewport(320, 640);
    window.history.replaceState(null, "", `${PATH}#s1=v9.abc`);
    await render(<VigenereRouted />);
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    await expectBannerInView();
  });
});

describe("a link pasted or navigated to while the page is open", () => {
  it("AES: a second link in the same tab restores its key", async () => {
    await render(<AesRouted />);
    pasteFragment(aesLink({ keySize: 256, keyHex: KEY_256 }));
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_256), "hex").text,
      ),
    );
  });

  it("AES: a bad link after a good one shows its banner and the example", async () => {
    await render(<AesRouted />);
    pasteFragment(aesLink({ keySize: 256, keyHex: KEY_256 }));
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_256), "hex").text,
      ),
    );
    pasteFragment("v9.abc");
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_HEX), "hex").text,
      ),
    );
  });

  it("AES: a plain section hash still scrolls to the section and keeps the state", async () => {
    await render(<AesRouted />);
    window.location.hash = "how-it-works";
    await vi.waitFor(() => {
      const section = document.getElementById("how-it-works");
      expect(section).not.toBeNull();
      expect(section?.getBoundingClientRect().top ?? 1e9).toBeLessThan(200);
    });
    expect(fieldValue("aes-key")).toBe(
      displayBytes(hexBytes(KEY_HEX), "hex").text,
    );
  });

  it("AES: a router navigation to a new link restores it", async () => {
    await render(
      <AesRouted navigateTo={aesLink({ keySize: 256, keyHex: KEY_256 })} />,
    );
    await page.getByRole("button", { name: "Go to link" }).click();
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_256), "hex").text,
      ),
    );
  });

  it("AES: Back and Forward between two links restore each link", async () => {
    await render(<AesRouted />);
    pasteFragment(aesLink({ keySize: 256, keyHex: KEY_256 }));
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_256), "hex").text,
      ),
    );
    pasteFragment(aesLink({ keySize: 192, keyHex: "11".repeat(24) }));
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes("11".repeat(24)), "hex").text,
      ),
    );
    window.history.back();
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_256), "hex").text,
      ),
    );
    window.history.forward();
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes("11".repeat(24)), "hex").text,
      ),
    );
  });

  it("AES: a link replaces the learner's edits, as opening it in a new tab would", async () => {
    await render(<AesRouted />);
    await fieldLocator("aes-plaintext").fill(
      "00112233445566778899aabbccddeeff",
    );
    const typed = fieldValue("aes-plaintext");
    expect(typed).not.toBe(displayBytes(hexBytes(BLOCK_HEX), "hex").text);
    pasteFragment(aesLink({ keySize: 256, keyHex: KEY_256 }));
    await vi.waitFor(() => expect(fieldValue("aes-plaintext")).toBe(BLOCK_HEX));
  });

  it("AES: dropping s1 after an edit does not restore the link", async () => {
    pasteFragment(aesLink({ keySize: 256, keyHex: KEY_256 }));
    await render(<AesRouted />);
    await vi.waitFor(() =>
      expect(fieldValue("aes-key")).toBe(
        displayBytes(hexBytes(KEY_256), "hex").text,
      ),
    );
    await fieldLocator("aes-plaintext").fill(
      "00112233445566778899aabbccddeeff",
    );
    await vi.waitFor(() => expect(window.location.hash).not.toContain("s1="));
    const typed = fieldValue("aes-plaintext");
    // Give any stray restore a chance to run before the check.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(fieldValue("aes-plaintext")).toBe(typed);
    expect(fieldValue("aes-key")).toBe(
      displayBytes(hexBytes(KEY_256), "hex").text,
    );
  });

  it("AES: the hashchange listener is removed on unmount", async () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const view = await render(<AesRouted />);
    await view.unmount();
    expect(remove.mock.calls.some(([type]) => type === "hashchange")).toBe(
      true,
    );
    remove.mockRestore();
  });

  it("Vigenere: a second link in the same tab restores its text and key", async () => {
    await render(<VigenereRouted />);
    pasteFragment(vigenereLink("ATTACK AT DAWN", "LEMON"));
    await vi.waitFor(() => {
      expect(fieldValue("text-input")).toBe("ATTACK AT DAWN");
      expect(fieldValue("key-input")).toBe("LEMON");
    });
  });

  it("Vigenere: a bad link after a good one shows its banner and the example", async () => {
    await render(<VigenereRouted />);
    pasteFragment(vigenereLink("ATTACK AT DAWN", "LEMON"));
    await vi.waitFor(() =>
      expect(fieldValue("text-input")).toBe("ATTACK AT DAWN"),
    );
    pasteFragment("v9.abc");
    await expect
      .element(page.getByText(LINK_BANNER_COPY.unknownVersion))
      .toBeVisible();
    await vi.waitFor(() =>
      expect(fieldValue("text-input")).not.toBe("ATTACK AT DAWN"),
    );
  });

  it("Vigenere: a router navigation to a new link restores it", async () => {
    await render(
      <VigenereRouted navigateTo={vigenereLink("MEET AT NOON", "KEY")} />,
    );
    await page.getByRole("button", { name: "Go to link" }).click();
    await vi.waitFor(() => {
      expect(fieldValue("text-input")).toBe("MEET AT NOON");
      expect(fieldValue("key-input")).toBe("KEY");
    });
  });

  it("Vigenere: Back and Forward between two links restore each link", async () => {
    await render(<VigenereRouted />);
    pasteFragment(vigenereLink("FIRST LINK", "ALPHA"));
    await vi.waitFor(() => expect(fieldValue("text-input")).toBe("FIRST LINK"));
    pasteFragment(vigenereLink("SECOND LINK", "BETA"));
    await vi.waitFor(() =>
      expect(fieldValue("text-input")).toBe("SECOND LINK"),
    );
    window.history.back();
    await vi.waitFor(() => expect(fieldValue("text-input")).toBe("FIRST LINK"));
    window.history.forward();
    await vi.waitFor(() =>
      expect(fieldValue("text-input")).toBe("SECOND LINK"),
    );
  });

  it("Vigenere: a plain section hash still scrolls to the section and keeps the text", async () => {
    await render(<VigenereRouted />);
    pasteFragment(vigenereLink("KEEP ME", "KEY"));
    await vi.waitFor(() => expect(fieldValue("text-input")).toBe("KEEP ME"));
    window.location.hash = "how-it-works";
    await vi.waitFor(() => {
      const section = document.getElementById("how-it-works");
      expect(section?.getBoundingClientRect().top ?? 1e9).toBeLessThan(200);
    });
    expect(fieldValue("text-input")).toBe("KEEP ME");
  });
});

function hexBytes(hex: string): Uint8Array {
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
}
