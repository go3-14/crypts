import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { LINK_BANNER_COPY, fillCopy } from "./copyLinkCopy";
import "./copyLink.css";

export type BadLinkKind =
  "wrong-cipher" | "cannot-read" | "unknown-version" | "step-not-found";

export interface WrongCipherTarget {
  // The name of the page the link is for, for example "AES" or "Vigenère".
  page: string;
  // The route and the fragment that keep the shared state, through the router so the
  // site base path is applied. For example "/ciphers/aes#s1=v1.…".
  href: string;
}

export interface BannerState {
  kind: BadLinkKind;
  target?: WrongCipherTarget;
  // Unique per banner, so each new banner mounts and scrolls into view even when its kind repeats.
  serial: number;
}

let bannerSerial = 0;

// A banner for the page to show. Each call makes a new serial.
export function bannerOf(
  kind: BadLinkKind,
  target?: WrongCipherTarget,
): BannerState {
  bannerSerial += 1;
  return target === undefined
    ? { kind, serial: bannerSerial }
    : { kind, target, serial: bannerSerial };
}

// The bottom edge of the sticky header and section nav, measured from their stuck position (their
// top offset plus height), so it is right whatever the scroll position is.
export function stickyBottom(): number {
  let bottom = 0;
  for (const element of document.querySelectorAll<HTMLElement>(
    ".site-header, .section-nav",
  )) {
    const top = Number.parseFloat(getComputedStyle(element).top) || 0;
    bottom = Math.max(bottom, top + element.offsetHeight);
  }
  return bottom;
}

const BANNER_GAP = 16;

// Scrolls the page so the whole banner sits below the sticky header and section nav. The page does not
// move focus: the output element is announced by the live region on its own.
export function scrollBannerIntoView(element: HTMLElement): void {
  const top =
    element.getBoundingClientRect().top +
    window.scrollY -
    stickyBottom() -
    BANNER_GAP;
  window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
}

// The banner for a link the page does not use (UI spec, Bad or old link opened). An output element
// has the status role, so it is announced politely, and it is not dismissible. The page clears it
// when the learner changes the input. It scrolls itself into view when it appears.
export function BadLinkBanner({
  kind,
  target,
}: {
  kind: BadLinkKind;
  target?: WrongCipherTarget;
}) {
  const ref = useRef<HTMLOutputElement>(null);
  useEffect(() => {
    if (ref.current !== null) scrollBannerIntoView(ref.current);
  }, []);
  return (
    <output ref={ref} className="bad-link-banner" data-kind={kind}>
      <span className="bad-link-banner__text">{messageFor(kind, target)}</span>
      {kind === "wrong-cipher" && target !== undefined ? (
        <span className="bad-link-banner__action">
          <Link to={target.href}>
            {fillCopy(LINK_BANNER_COPY.openOn, { page: target.page })}
          </Link>
        </span>
      ) : null}
    </output>
  );
}

function messageFor(kind: BadLinkKind, target?: WrongCipherTarget): string {
  switch (kind) {
    case "wrong-cipher":
      return fillCopy(LINK_BANNER_COPY.wrongCipher, {
        page: target?.page ?? "",
      });
    case "cannot-read":
      return LINK_BANNER_COPY.cannotRead;
    case "unknown-version":
      return LINK_BANNER_COPY.unknownVersion;
    case "step-not-found":
      return LINK_BANNER_COPY.stepNotFound;
  }
}
