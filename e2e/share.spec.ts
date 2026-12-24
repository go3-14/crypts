import { expect, test, type Page } from "@playwright/test";
import { buildVigenerePayload } from "../app/algorithms/vigenere/share";
import { encodeShare } from "../app/share/codec";

// A link opened on the built site, after the page has loaded: the banner placement against the
// sticky header and section nav, and a second link pasted, navigated to, or reached with Back and
// Forward in the same tab.

function vigenereFragment(text: string, key: string): string {
  const built = encodeShare(
    buildVigenerePayload({ mode: "encrypt", stepId: "enc/start", text, key }),
  );
  if (!built.ok) throw new Error(`the link should encode: ${built.reason}`);
  return built.fragment;
}

// The banner's top and bottom, the bottom of the sticky band, and the viewport height.
async function bannerPlacement(page: Page) {
  return page.evaluate(() => {
    const banner = document.querySelector(".bad-link-banner");
    if (!(banner instanceof HTMLElement)) throw new Error("no banner");
    const rect = banner.getBoundingClientRect();
    const stickyBottom = Math.max(
      0,
      ...[...document.querySelectorAll(".site-header, .section-nav")].map(
        (element) => element.getBoundingClientRect().bottom,
      ),
    );
    return {
      top: rect.top,
      bottom: rect.bottom,
      stickyBottom,
      viewportHeight: window.innerHeight,
    };
  });
}

for (const [width, height] of [
  [1280, 800],
  [320, 640],
] as const) {
  test(`banner: a bad link's banner is in view below the sticky header at ${width} x ${height}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto("ciphers/vigenere#s1=v9.abc");
    await expect(page.locator(".bad-link-banner")).toBeVisible();
    await expect
      .poll(async () => {
        const { top, bottom, stickyBottom, viewportHeight } =
          await bannerPlacement(page);
        return top >= stickyBottom && bottom <= viewportHeight;
      })
      .toBe(true);
  });
}

test("hashchange: a link pasted into the open tab restores its text and key", async ({
  page,
}) => {
  await page.goto("ciphers/vigenere");
  await expect(page.locator("#text-input")).toBeVisible();
  const fragment = vigenereFragment("PASTED LINK", "ZETA");
  await page.evaluate((value) => {
    window.location.hash = `s1=${value}`;
  }, fragment);
  await expect(page.locator("#text-input")).toHaveValue("PASTED LINK");
  await expect(page.locator("#key-input")).toHaveValue("ZETA");
});

test("hashchange: a second and a bad link in the same tab each take effect", async ({
  page,
}) => {
  await page.goto("ciphers/vigenere");
  await expect(page.locator("#text-input")).toBeVisible();
  await page.evaluate(
    (value) => {
      window.location.hash = `s1=${value}`;
    },
    vigenereFragment("FIRST", "ONE"),
  );
  await expect(page.locator("#text-input")).toHaveValue("FIRST");
  await page.evaluate(
    (value) => {
      window.location.hash = `s1=${value}`;
    },
    vigenereFragment("SECOND", "TWO"),
  );
  await expect(page.locator("#text-input")).toHaveValue("SECOND");
  await page.evaluate(() => {
    window.location.hash = "s1=v9.abc";
  });
  await expect(page.locator(".bad-link-banner")).toBeVisible();
  await expect(page.locator("#text-input")).not.toHaveValue("SECOND");
});

test("back and forward: each link in the tab's history is restored", async ({
  page,
}) => {
  await page.goto(`ciphers/vigenere#s1=${vigenereFragment("ALPHA LINK", "A")}`);
  await expect(page.locator("#text-input")).toHaveValue("ALPHA LINK");
  await page.evaluate(
    (value) => {
      window.location.hash = `s1=${value}`;
    },
    vigenereFragment("BETA LINK", "B"),
  );
  await expect(page.locator("#text-input")).toHaveValue("BETA LINK");
  await page.goBack();
  await expect(page.locator("#text-input")).toHaveValue("ALPHA LINK");
  await page.goForward();
  await expect(page.locator("#text-input")).toHaveValue("BETA LINK");
});

test("router navigation: a new link on the same route restores its text", async ({
  page,
}) => {
  await page.goto("ciphers/vigenere");
  await expect(page.locator("#text-input")).toBeVisible();
  const fragment = vigenereFragment("ROUTED", "R");
  // The app's router reacts to popstate with the new URL, as it does for a Link to the same route.
  await page.evaluate((value) => {
    history.pushState(null, "", `${location.pathname}#s1=${value}`);
    dispatchEvent(new PopStateEvent("popstate", { state: null }));
  }, fragment);
  await expect(page.locator("#text-input")).toHaveValue("ROUTED");
});

test("a plain section hash still scrolls to its section and keeps the text", async ({
  page,
}) => {
  await page.goto(`ciphers/vigenere#s1=${vigenereFragment("KEEP THIS", "K")}`);
  await expect(page.locator("#text-input")).toHaveValue("KEEP THIS");
  await page.evaluate(() => {
    window.location.hash = "how-it-works";
  });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const section = document.getElementById("how-it-works");
        return section === null ? 1e9 : section.getBoundingClientRect().top;
      }),
    )
    .toBeLessThan(200);
  await expect(page.locator("#text-input")).toHaveValue("KEEP THIS");
});

// The substitution page's share link, copied with its Copy link button and opened again in a new visit. The
// clipboard is stubbed in this page, so no other test sharing the system clipboard can change the link.
test("substitution: a copied link restores the same input and key when it is opened again", async ({
  page,
}) => {
  const key = "QWERTYUIOPASDFGHJKLZXCVBNM";
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          (window as unknown as { __copied: string }).__copied = text;
        },
      },
    });
  });
  await page.goto("ciphers/substitution");
  await expect(page.locator("#text-input")).toBeVisible();
  await page.locator("#text-input").fill("ROUND TRIP TEXT");
  await page.locator("textarea.substitution-key__field").fill(key);
  await page.getByRole("button", { name: "Copy link", exact: true }).click();
  await expect(page.getByText("Link copied.")).toBeVisible();
  const link = await page.evaluate(
    () => (window as unknown as { __copied: string }).__copied,
  );
  const fragment = link.slice(link.indexOf("#") + 1);
  expect(fragment).toMatch(/^s1=v1\./);

  // Leave the page first. A change of fragment alone keeps the page, and its fields would still hold the text.
  await page.goto("about:blank");
  await page.goto(`ciphers/substitution#${fragment}`);
  await expect(page.locator("#text-input")).toHaveValue("ROUND TRIP TEXT");
  await expect(page.locator("textarea.substitution-key__field")).toHaveValue(
    key,
  );
});
