import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { renderToStaticMarkup } from "react-dom/server";
import { render } from "vitest-browser-react";
import { CopyLink, planLink } from "../../../app/share/CopyLink";
import { encodeShare, type SharePayloadV1 } from "../../../app/share/codec";
import { COPY_LINK_COPY, fillCopy } from "../../../app/share/copyLinkCopy";
import {
  SHARE_PARAM,
  useFragmentState,
  writeFragmentParams,
  type FragmentState,
} from "../../../app/share/useFragmentState";
import { SectionNav } from "../../../app/ui/algorithm/SectionNav";

const LIMIT = 2000;

// The Phase 2 AES example (FIPS 197 Appendix B), as a version 1 payload.
const SHORT: SharePayloadV1 = {
  v: 1,
  a: "aes",
  m: "e",
  s: "aes/r0/add",
  i: "3243f6a8885a308d313198a2e0370734",
  k: "2b7e151628aed2a6abf7158809cf4f3c",
  f: "hex",
  n: 128,
};

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";

// A deterministic letter string. Random-looking text does not deflate, so it
// makes links whose length is easy to control.
function letters(count: number, seed: number): string {
  let state = seed;
  let out = "";
  for (let i = 0; i < count; i++) {
    state = (Math.imul(state, 1103515245) + 12345) & 0x7fffffff;
    out += LETTERS.charAt((state >>> 16) % LETTERS.length);
  }
  return out;
}

function addressNow(): string {
  const { origin, pathname, search } = window.location;
  return `${origin}${pathname}${search}`;
}

function linkFor(payload: SharePayloadV1): string {
  const encoded = encodeShare(payload);
  if (!encoded.ok) throw new Error("payload should encode for this check");
  return `${addressNow()}#${writeFragmentParams(new Map([[SHARE_PARAM, encoded.fragment]]))}`;
}

function stubClipboard(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
}

const copyButton = () =>
  page.getByRole("button", { name: COPY_LINK_COPY.button, exact: true });

function statusText(): string {
  return document.querySelector(".copy-link__status")?.textContent ?? "";
}

describe("Copy link control", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("shows the length of the full link and enables the button", async () => {
    await render(<CopyLink buildPayload={() => SHORT} />);

    const expected = fillCopy(COPY_LINK_COPY.lengthLine, {
      n: linkFor(SHORT).length,
      limit: LIMIT,
    });
    await expect
      .element(page.getByText(expected, { exact: true }))
      .toBeInTheDocument();
    await expect.element(copyButton()).toBeEnabled();
  });

  it("keeps the warning visible and puts the status in a polite live region", async () => {
    await render(<CopyLink buildPayload={() => SHORT} />);

    await expect
      .element(page.getByText(COPY_LINK_COPY.warning, { exact: true }))
      .toBeVisible();
    const region = document.querySelector(".copy-link__status");
    expect(region?.getAttribute("aria-live")).toBe("polite");
  });

  it("confirms a copy, clears the status after three seconds and keeps the button label", async () => {
    const writeText = vi.fn(async (_text: string) => {});
    stubClipboard(writeText);
    const onCopied = vi.fn();
    await render(<CopyLink buildPayload={() => SHORT} onCopied={onCopied} />);

    await copyButton().click();

    await expect
      .element(page.getByText(COPY_LINK_COPY.copied, { exact: true }))
      .toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(linkFor(SHORT));
    expect(onCopied).toHaveBeenCalledTimes(1);
    expect(document.querySelector(".copy-link button")?.textContent).toBe(
      COPY_LINK_COPY.button,
    );

    await vi.waitFor(() => expect(statusText()).toBe(""), { timeout: 4500 });
    expect(document.querySelector(".copy-link button")?.textContent).toBe(
      COPY_LINK_COPY.button,
    );
  });

  it("refuses a link that would be too long, disables the button and creates no link", async () => {
    const long: SharePayloadV1 = { ...SHORT, i: letters(2000, 3) };
    await render(<CopyLink buildPayload={() => long} />);

    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeDisabled();
    const plan = planLink(long, addressNow());
    expect(plan.kind).toBe("too-long");
    const note = fillCopy(COPY_LINK_COPY.tooLongNote, {
      n: plan.kind === "too-long" ? plan.length : 0,
      limit: LIMIT,
    });
    await expect
      .element(page.getByText(note, { exact: true }))
      .toBeInTheDocument();
    expect(document.querySelector(".copy-link__field")).toBeNull();
  });

  it("applies the limit to the full link, not only to the encoded fragment", async () => {
    // Find a payload the codec accepts whose full link is still over the limit.
    // The page address is added in front of the fragment, so such a payload exists.
    let boundary: SharePayloadV1 | null = null;
    for (let count = 1; count <= 2000 && boundary === null; count++) {
      const candidate: SharePayloadV1 = { ...SHORT, i: letters(count, 11) };
      const encoded = encodeShare(candidate);
      if (!encoded.ok) break;
      if (linkFor(candidate).length > LIMIT) boundary = candidate;
    }
    expect(boundary).not.toBeNull();
    if (boundary === null) return;
    expect(encodeShare(boundary).ok).toBe(true);

    await render(<CopyLink buildPayload={() => boundary} />);
    await expect
      .element(page.getByRole("button", { name: COPY_LINK_COPY.buttonTooLong }))
      .toBeDisabled();
  });

  it("shows the refusal message and a readonly link field when the browser refuses the copy", async () => {
    stubClipboard(async () => {
      throw new Error("refused");
    });
    await render(<CopyLink buildPayload={() => SHORT} />);

    await copyButton().click();

    await expect
      .element(page.getByText(COPY_LINK_COPY.refused, { exact: true }))
      .toBeInTheDocument();
    const field =
      document.querySelector<HTMLTextAreaElement>(".copy-link__field");
    expect(field).not.toBeNull();
    expect(field?.readOnly).toBe(true);
    expect(field?.value).toBe(linkFor(SHORT));
    expect(getComputedStyle(field as HTMLTextAreaElement).overflowWrap).toBe(
      "anywhere",
    );
  });

  it("shows the refusal message when the browser has no clipboard", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: undefined,
    });
    await render(<CopyLink buildPayload={() => SHORT} />);

    await copyButton().click();

    await expect
      .element(page.getByText(COPY_LINK_COPY.refused, { exact: true }))
      .toBeInTheDocument();
  });
});

describe("Fragment state with section links", () => {
  const SECTIONS = [
    { id: "overview", label: "Overview" },
    { id: "how-it-works", label: "How it works" },
    { id: "what-it-leaks", label: "What it leaks" },
  ];

  const probe: { current: FragmentState | null } = { current: null };

  function FragmentProbe() {
    const state = useFragmentState();
    probe.current = state;
    return <output>{state.value ?? "none"}</output>;
  }

  let originalUrl = "";

  function setHash(hash: string) {
    const { pathname, search } = window.location;
    window.history.replaceState(null, "", `${pathname}${search}${hash}`);
  }

  beforeEach(() => {
    originalUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    probe.current = null;
  });

  afterEach(() => {
    window.history.replaceState(window.history.state, "", originalUrl);
  });

  it("reads no fragment value during server rendering, even when the hash holds one", () => {
    setHash("#s1=v1.abc");
    const markup = renderToStaticMarkup(<FragmentProbe />);
    expect(markup).toContain(">none<");
    expect(markup).not.toContain("v1.abc");
  });

  it("reads the s1 parameter after mount and ignores the section id beside it", async () => {
    setHash("#how-it-works&s1=v1.abc");
    await render(<FragmentProbe />);
    await expect
      .element(page.getByText("v1.abc", { exact: true }))
      .toBeVisible();
  });

  it("writes with replace, keeps the section id and the path, and removes only s1", async () => {
    setHash("#how-it-works");
    const { pathname, search } = window.location;
    const historyLength = window.history.length;
    await render(<FragmentProbe />);
    await expect.element(page.getByText("none", { exact: true })).toBeVisible();

    probe.current?.setValue("v1.new");
    await expect
      .element(page.getByText("v1.new", { exact: true }))
      .toBeVisible();
    expect(window.location.hash).toBe("#how-it-works&s1=v1.new");
    expect(window.location.pathname).toBe(pathname);
    expect(window.location.search).toBe(search);
    expect(window.history.length).toBe(historyLength);

    probe.current?.setValue(null);
    await expect.element(page.getByText("none", { exact: true })).toBeVisible();
    expect(window.location.hash).toBe("#how-it-works");
  });

  it("keeps the share state when a section is chosen in the section navigation", async () => {
    setHash("#s1=v1.abc");
    await render(
      <>
        <FragmentProbe />
        <SectionNav sections={SECTIONS} />
        {SECTIONS.map((section) => (
          <div key={section.id} id={section.id} style={{ height: "900px" }}>
            {section.label}
          </div>
        ))}
      </>,
    );
    await expect
      .element(page.getByText("v1.abc", { exact: true }))
      .toBeVisible();

    await page
      .getByRole("button", { name: "How it works", exact: true })
      .click();

    await expect
      .element(page.getByRole("button", { name: "How it works", exact: true }))
      .toHaveAttribute("aria-current", "true");
    expect(window.location.hash).toBe("#s1=v1.abc");
    await expect
      .element(page.getByText("v1.abc", { exact: true }))
      .toBeVisible();
  });
});

describe("Copy link while the page restores its address and while the section changes", () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, "clipboard");
  });

  it("stays disabled while the page has not handled the address, and enables once it has", async () => {
    stubClipboard(async () => {});
    const screen = await render(
      <CopyLink buildPayload={() => SHORT} pending />,
    );
    await expect.element(copyButton()).toBeDisabled();
    await screen.rerender(
      <CopyLink buildPayload={() => SHORT} pending={false} />,
    );
    await expect.element(copyButton()).toBeEnabled();
  });

  it("keeps Link copied when the section in view changes after the copy", async () => {
    let section = "how-it-works";
    stubClipboard(async () => {});
    const buildPayload = (): SharePayloadV1 => ({ ...SHORT, sec: section });
    const screen = await render(<CopyLink buildPayload={buildPayload} />);
    await copyButton().click();
    await expect.poll(() => statusText()).toBe(COPY_LINK_COPY.copied);

    // A scroll changes the section in view. The copied link is the same share state, so the status stays.
    section = "what-it-leaks";
    await screen.rerender(<CopyLink buildPayload={buildPayload} />);
    await expect.poll(() => statusText()).toBe(COPY_LINK_COPY.copied);
  });
});
