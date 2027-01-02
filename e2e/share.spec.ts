import { expect, test, type Page } from "@playwright/test";
import { buildVigenerePayload } from "../app/algorithms/vigenere/share";
import { buildCaesarPayload } from "../app/algorithms/caesar/share";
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

// The player header of the open page, as one line of text: the mode and the step.
async function playerHeader(page: Page): Promise<string> {
  return (await page.locator(".player-header").first().innerText())
    .replace(/\s+/g, " ")
    .trim();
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

// Round trips for the four new classical values and the Vigenère page: a link is copied with its text, key,
// mode, step and section, then opened on a fresh page (about:blank first) and checked in every field. The
// clipboard is stubbed in the page, so the link is read as the page wrote it, and the address is not changed
// by Copy link (the link goes to the clipboard only).

type RoundTripPage = {
  slug: string;
  name: string;
  // True when the page writes a section into its link. Vigenère does not.
  carriesSection: boolean;
  // Sets the key the page keeps in the link. Returns a reader for that key, used before and after the copy.
  setKey: (page: Page) => Promise<() => Promise<string>>;
  // The text a fresh page shows after the link is opened, when it differs from the text typed. Absent means the
  // text comes back as typed.
  restoredText?: (typed: string, mode: "Encrypt" | "Decrypt") => string;
  // The modes this round trip runs in. Absent means both. The Hill page has no step player in Decrypt mode (it shows
  // the decrypted text instead), so its step and link round trip is checked in Encrypt only.
  modes?: readonly ("Encrypt" | "Decrypt")[];
  // False when the page does not restore the step from a link (the rail fence page restores text, mode and count only).
  restoresStep?: boolean;
};

const ROUND_TRIP_TEXT = "ROUND TRIP TEXT";

// Columnar is not in this list: its page has no mode control, so its link is checked in e2e/columnar.spec.ts.
// Enigma is not in this list. Its link carries the ciphertext and opens in Decrypt mode, so its link is checked in
// e2e/enigma.spec.ts instead.

const ROUND_TRIP_PAGES: RoundTripPage[] = [
  {
    slug: "caesar",
    name: "Caesar cipher",
    carriesSection: true,
    setKey: async (page) => {
      for (let i = 0; i < 4; i += 1) {
        await page
          .getByRole("button", { name: "Increase shift", exact: true })
          .click();
      }
      const readout = page.locator('[data-testid="shift-readout"]');
      return async () =>
        (await readout.innerText()).replace(/\s+/g, " ").trim();
    },
  },
  {
    slug: "affine",
    name: "Affine cipher",
    carriesSection: true,
    setKey: async (page) => {
      await page.getByLabel("a (multiplier)").fill("7");
      await page.getByLabel("b (shift)").fill("11");
      return async () =>
        `${await page.getByLabel("a (multiplier)").inputValue()}/${await page.getByLabel("b (shift)").inputValue()}`;
    },
  },
  {
    slug: "atbash",
    name: "Atbash cipher",
    carriesSection: true,
    setKey: async () => async () => "no key",
  },
  {
    slug: "one-time-pad",
    name: "One-time pad",
    carriesSection: true,
    // A typed pad, long enough for the text. The link must bring back every byte of it.
    setKey: async (page) => {
      await page.locator("#key-input").fill("a5 ".repeat(20).trim());
      return async () => page.locator("#key-input").inputValue();
    },
  },
  {
    slug: "chacha20",
    name: "ChaCha20",
    carriesSection: true,
    // The key, the nonce and the counter share one field of the link, so all three are read back.
    setKey: async (page) => {
      await page.locator("#key-input").fill("a5 ".repeat(32).trim());
      await page.locator("#nonce-input").fill("07 ".repeat(12).trim());
      await page.locator("#counter-input").fill("42");
      return async () =>
        [
          await page.locator("#key-input").inputValue(),
          await page.locator("#nonce-input").inputValue(),
          await page.locator("#counter-input").inputValue(),
        ].join("|");
    },
  },
  {
    slug: "rc4",
    name: "RC4",
    carriesSection: true,
    // The state size travels with the key, so both are read back.
    setKey: async (page) => {
      await page
        .getByRole("button", { name: "256 values", exact: true })
        .click();
      await page.locator("#key-input").fill("a5 0b 3c 77 19");
      return async () =>
        [
          await page.locator("#key-input").inputValue(),
          await page.getByTestId("size-note").textContent(),
        ].join("|");
    },
  },
  {
    slug: "substitution",
    name: "Simple substitution cipher",
    carriesSection: true,
    setKey: async (page) => {
      await page
        .locator("textarea.substitution-key__field")
        .fill("BDFHJLNPRTVXZACEGIKMOQSUWY");
      return async () =>
        page.locator("textarea.substitution-key__field").inputValue();
    },
  },
  {
    slug: "vigenere",
    name: "Vigenère cipher",
    // The Vigenère link has no section field (its share module never writes one), so only the four new
    // values are checked for a section.
    carriesSection: false,
    setKey: async (page) => {
      await page.locator("#key-input").fill("LEMON");
      return async () => page.locator("#key-input").inputValue();
    },
  },
  {
    slug: "autokey",
    name: "Autokey cipher",
    carriesSection: true,
    // The primer is the learner's own key. It is the only key field on the page.
    setKey: async (page) => {
      await page.getByLabel("Primer", { exact: true }).fill("QUEEN");
      return async () =>
        page.getByLabel("Primer", { exact: true }).inputValue();
    },
    // An Encrypt link carries the ciphertext, which has no spaces or punctuation, so the page opens the link with
    // the plaintext letters only. A Decrypt link carries the typed ciphertext as it was typed.
    restoredText: (typed, mode) =>
      mode === "Encrypt" ? typed.replace(/[^A-Za-z]/g, "") : typed,
  },
  {
    slug: "hill",
    name: "Hill cipher",
    carriesSection: true,
    // The 2 by 2 key is four number fields, read in row order. The key 7 8; 3 5 has an inverse mod 26.
    modes: ["Encrypt"],
    setKey: async (page) => {
      const cells: [number, number, string][] = [
        [1, 1, "7"],
        [1, 2, "8"],
        [2, 1, "3"],
        [2, 2, "5"],
      ];
      for (const [row, column, value] of cells) {
        await page
          .getByLabel(`Row ${row}, column ${column}`, { exact: true })
          .fill(value);
      }
      return async () =>
        page
          .locator('input[aria-label^="Row "]')
          .evaluateAll((els) =>
            els.map((el) => (el as HTMLInputElement).value).join(" "),
          );
    },
  },
  {
    slug: "playfair",
    name: "Playfair cipher",
    carriesSection: true,
    // The Playfair page builds its step player in Encrypt mode only (Decrypt shows the text), so the step round
    // trip is checked in Encrypt.
    modes: ["Encrypt"],
    // The keyword is the learner's own key. It is sent in k as typed, letters and spaces.
    setKey: async (page) => {
      await page.getByLabel("Keyword", { exact: true }).fill("MONARCHY");
      return async () =>
        page.getByLabel("Keyword", { exact: true }).inputValue();
    },
  },
  {
    slug: "rail-fence",
    name: "Rail fence cipher",
    // The rail link carries no section (the page writes sectionId null), so no section is compared.
    carriesSection: false,
    // Checked in Encrypt only: Decrypt mode shows the decrypted text and has no step player. The link restores the
    // text, mode and rail count, and never the step (plan 04-43), so the step is not compared.
    modes: ["Encrypt"],
    restoresStep: false,
    // The rail count is the learner's key. It is a number field in the input panel.
    setKey: async (page) => {
      const field = page.locator(".rail-key__number input");
      await field.fill("4");
      return async () => field.inputValue();
    },
  },
];

// The section in view, by the same rule the page uses to write sec into a link: the last section whose top is
// within 160 pixels of the top of the window. Nothing is measured on the page itself.
async function sectionInView(page: Page): Promise<string> {
  return page.evaluate(() => {
    const ids = ["overview", "how-it-works", "what-it-leaks", "how-it-breaks"];
    let current = "";
    for (const id of ids) {
      const element = document.getElementById(id);
      if (element !== null && element.getBoundingClientRect().top <= 160) {
        current = id;
      }
    }
    return current;
  });
}

for (const mode of ["Encrypt", "Decrypt"] as const) {
  for (const target of ROUND_TRIP_PAGES) {
    if (target.modes !== undefined && !target.modes.includes(mode)) continue;
    test(`${target.slug} round trip in ${mode}: the text, key, step and section come back on a fresh page`, async ({
      page,
    }) => {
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
      await page.goto(`ciphers/${target.slug}`);
      await expect(
        page.getByRole("heading", { level: 1, name: target.name, exact: true }),
      ).toBeVisible();
      await page.locator("#text-input").fill(ROUND_TRIP_TEXT);
      await page.getByRole("button", { name: mode, exact: true }).click();
      const readKey = await target.setKey(page);

      const restoresStep = target.restoresStep !== false;
      if (restoresStep) {
        await page
          .getByRole("button", { name: "Step forward", exact: true })
          .first()
          .click();
        await expect
          .poll(() => playerHeader(page))
          .toMatch(new RegExp(`^${mode}, step 1 of `));
      }
      const canonicalStep = restoresStep ? await playerHeader(page) : "";
      const canonicalKey = await readKey();
      // The text as the page holds it at copy time. A mode switch can change it, so it is read here.
      const canonicalText = await page.locator("#text-input").inputValue();
      expect(canonicalText.length).toBeGreaterThan(0);

      let canonicalSection = "";
      if (target.carriesSection) {
        // Puts the section at the top of the window. scrollIntoView would stop at the section's scroll margin,
        // 120 pixels lower, and the page would not count the section as in view.
        await page.evaluate(() => {
          const element = document.getElementById("how-it-breaks");
          if (element === null) throw new Error("no how-it-breaks section");
          window.scrollTo({
            top: element.getBoundingClientRect().top + window.scrollY,
            behavior: "instant",
          });
        });
        await expect.poll(() => sectionInView(page)).toBe("how-it-breaks");
        canonicalSection = await sectionInView(page);
      }

      // A click through Playwright would scroll the button into view first and move the page off the section.
      // The learner presses Copy link while reading, so the click is dispatched in place.
      await page
        .getByRole("button", { name: "Copy link", exact: true })
        .first()
        .evaluate((element) => (element as HTMLButtonElement).click());

      const link = await page.evaluate(
        () => (window as unknown as { __copied: string }).__copied,
      );
      const fragment = link.slice(link.indexOf("#") + 1);
      expect(fragment).toMatch(/^s1=v1\./);
      // The copied link is on the clipboard. It does not go into the address.
      expect(new URL(page.url()).hash).not.toContain("s1=");

      // Leave the page first. A change of fragment alone keeps the page, and its fields would still hold the values.
      await page.goto("about:blank");
      await page.goto(`ciphers/${target.slug}#${fragment}`);
      await expect(page.locator("#text-input")).toHaveValue(
        target.restoredText
          ? target.restoredText(canonicalText, mode)
          : canonicalText,
      );
      if (restoresStep) {
        await expect
          .poll(() => playerHeader(page), { timeout: 60_000 })
          .toBe(canonicalStep);
      }
      await expect
        .poll(() => readKey(), { timeout: 60_000 })
        .toBe(canonicalKey);
      if (target.carriesSection) {
        // The page scrolls the copied section to a point below the sticky header, which the 160 pixel rule does not
        // count as in view. So the restored check is that the section is on screen, below the header.
        await expect
          .poll(
            () =>
              page.evaluate((id) => {
                const element = document.getElementById(id);
                if (element === null) return false;
                const top = element.getBoundingClientRect().top;
                const headerBottom =
                  document
                    .querySelector(".site-header")
                    ?.getBoundingClientRect().bottom ?? 0;
                return top >= headerBottom && top <= window.innerHeight / 2;
              }, canonicalSection),
            { timeout: 60_000 },
          )
          .toBe(true);
      }
    });
  }
}

// A deep link that carries both the share state and an attack anchor (C22). The state restores the text and the
// step, and the anchor scrolls the row into view below the sticky header. Neither overwrites the other.
test("deep link: a Caesar link with an attack anchor restores the text and scrolls to the row", async ({
  page,
}) => {
  const built = encodeShare(
    buildCaesarPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "DEEP LINK TEXT",
      shift: 7,
      sectionId: null,
    }),
  );
  if (!built.ok) throw new Error(`the link should encode: ${built.reason}`);
  await page.goto("ciphers/caesar");
  await expect(page.locator("#text-input")).toBeVisible();
  await page.goto(`ciphers/caesar#s1=${built.fragment}&attack-frequency`);
  await expect(page.locator("#text-input")).toHaveValue("DEEP LINK TEXT");
  await expect(page.locator('[data-testid="shift-readout"]')).toContainText(
    "7",
  );
  await expect
    .poll(() =>
      page.evaluate(() => {
        const row = document.getElementById("attack-frequency");
        const headerBottom =
          document.querySelector(".site-header")?.getBoundingClientRect()
            .bottom ?? 0;
        return row === null
          ? false
          : row.getBoundingClientRect().top >= headerBottom - 1;
      }),
    )
    .toBe(true);
});
