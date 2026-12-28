import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import { deflateSync } from "fflate";
import type { ComponentType } from "react";
import AesPage from "../../app/algorithms/aes/page";
import VigenerePage from "../../app/algorithms/vigenere/page";
import CaesarPage from "../../app/algorithms/caesar/page";
import AtbashPage from "../../app/algorithms/atbash/page";
import AffinePage from "../../app/algorithms/affine/page";
import SubstitutionPage from "../../app/algorithms/substitution/page";
import { base64urlEncode } from "../../app/share/base64url";
import { CIPHER_PAGES, type ShareAlgorithm } from "../../app/share/cipherPages";
import { fillCopy, LINK_BANNER_COPY } from "../../app/share/copyLinkCopy";
import type { SharePayloadV1 } from "../../app/share/codec";
import { SHARE_PARAM } from "../../app/share/useFragmentState";

// A link for one algorithm, opened on the page of another, must show the wrong-cipher banner that names the
// page the link belongs to and links to it. The map of pages is CIPHER_PAGES (app/share/cipherPages.ts), so the
// name and the route come from one place on every page. Each of the 30 ordered pairs of different ciphers is
// checked, not one pair per cipher.

const BASE_URL = window.location.href.split("#")[0] ?? "";

// The share values whose pages exist. The Phase 4 values join this map when their pages are built.
type LivePage = "aes" | "vig" | "caesar" | "atbash" | "affine" | "subst";

const PAGE_FOR: Record<LivePage, ComponentType> = {
  aes: AesPage,
  vig: VigenerePage,
  caesar: CaesarPage,
  atbash: AtbashPage,
  affine: AffinePage,
  subst: SubstitutionPage,
};

const ALGORITHMS = Object.keys(PAGE_FOR) as LivePage[];

// Every ordered pair (link's cipher, page it is opened on) with two different ciphers: 6 x 5 = 30.
const PAIRS: [LivePage, LivePage][] = ALGORITHMS.flatMap((opened) =>
  ALGORITHMS.filter((source) => source !== opened).map(
    (source) => [source, opened] as [LivePage, LivePage],
  ),
);

// A link for another algorithm, built by hand. The page checks the algorithm value first, so the other
// fields only need to pass the link schema.
function linkFor(algorithm: ShareAlgorithm): string {
  const payload: SharePayloadV1 = {
    v: 1,
    a: algorithm,
    m: "e",
    s: "enc/start",
    i: "HELLO",
    f: "text",
    k: "x",
  };
  return `v1.${base64urlEncode(deflateSync(new TextEncoder().encode(JSON.stringify(payload))))}`;
}

function setFragment(fragment: string) {
  window.history.replaceState(null, "", `${BASE_URL}#s1=${fragment}`);
}

beforeEach(async () => {
  window.history.replaceState(null, "", BASE_URL);
  await page.viewport(1280, 900);
});

afterEach(() => {
  window.history.replaceState(null, "", BASE_URL);
});

describe("wrong-cipher banner names the page the link belongs to", () => {
  it("covers all six ciphers, so there are thirty ordered pairs", () => {
    expect(PAIRS).toHaveLength(30);
    expect(new Set(PAIRS.map(([source]) => source)).size).toBe(6);
  });

  it.each(PAIRS)(
    "a %s link opened on the %s page names its own page and links to it",
    async (source, opened) => {
      setFragment(linkFor(source));
      const Page = PAGE_FOR[opened];
      await render(
        <MemoryRouter>
          <Page />
        </MemoryRouter>,
      );
      const target = CIPHER_PAGES[source];
      await expect
        .element(
          page.getByText(
            fillCopy(LINK_BANNER_COPY.wrongCipher, { page: target.name }),
          ),
        )
        .toBeVisible();
      await expect
        .element(
          page.getByRole("link", {
            name: fillCopy(LINK_BANNER_COPY.openOn, { page: target.name }),
          }),
        )
        .toBeVisible();
      const link = document.querySelector(`a[href^="${target.route}#"]`);
      expect(link).not.toBeNull();
      expect(link?.getAttribute("href") ?? "").toContain(`${SHARE_PARAM}=`);
    },
    60_000,
  );
});
