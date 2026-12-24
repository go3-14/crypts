import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import CaesarPage from "../../app/algorithms/caesar/page";
import {
  CaesarFrequencyBreak,
  slideBars,
} from "../../app/algorithms/caesar/leak/CaesarLeak";
import { CAESAR_ATTACK_MAP } from "../../app/algorithms/caesar/attack-map";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { caesarEncrypt } from "../../app/engine/monoalphabetic";

// The page and the break are mounted directly, so the catalogue flag does not matter here.
async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/caesar"]}>
      <CaesarPage />
    </MemoryRouter>,
  );
}

// The bar heights of one letter chart, by letter, read from the drawn rectangles.
function barHeights(root: Element | null): Map<string, string> {
  const heights = new Map<string, string>();
  for (const rect of root?.querySelectorAll("rect[data-letter]") ?? []) {
    heights.set(
      rect.getAttribute("data-letter") ?? "",
      rect.getAttribute("height") ?? "",
    );
  }
  return heights;
}

// The two leak charts: the plaintext chart is first, the ciphertext chart second.
function leakCharts(): Element[] {
  return Array.from(
    document.querySelectorAll("#what-it-leaks figure.letter-bars"),
  );
}

function overlayChart(): Element | null {
  return document.querySelector("#demo-frequency figure.letter-bars");
}

function referencePath(root: Element | null): string | null {
  return root?.querySelector("[data-reference]")?.getAttribute("d") ?? null;
}

describe("the leak charts and the slide", () => {
  test("the ciphertext leak chart does not move when the wheel shift changes", async () => {
    await renderPage();
    const before = barHeights(leakCharts()[1] ?? null);
    expect(before.size).toBe(26);
    await page
      .getByRole("button", { name: "Increase shift", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Increase shift", exact: true })
      .click();
    const after = barHeights(leakCharts()[1] ?? null);
    expect(after).toEqual(before);
  });

  test("the English reference line stays fixed while the decryption shift moves the bars", async () => {
    await renderPage();
    const referenceBefore = referencePath(overlayChart());
    expect(referenceBefore).not.toBeNull();
    const heightsBefore = barHeights(overlayChart());
    await page
      .getByRole("button", { name: "Increase decryption shift", exact: true })
      .click();
    expect(referencePath(overlayChart())).toBe(referenceBefore);
    expect(barHeights(overlayChart())).not.toEqual(heightsBefore);
  });

  test("at decryption shift 3, the E place carries the bar of the ciphertext H", async () => {
    await renderPage();
    // The break reads the practice ciphertext by default, so this test reads the learner's own ciphertext.
    await page
      .getByRole("button", { name: "Ciphertext from the input", exact: true })
      .click();
    for (let i = 0; i < 3; i++) {
      await page
        .getByRole("button", { name: "Increase decryption shift", exact: true })
        .click();
    }
    const overlay = barHeights(overlayChart());
    const leakH = barHeights(leakCharts()[1] ?? null).get("H");
    expect(leakH).toBeDefined();
    expect(overlay.get("E")).toBe(leakH);
  });

  test("the ciphertext summary names the most common ciphertext letter and its percentage", async () => {
    await renderPage();
    const summary =
      leakCharts()[1]?.querySelector(".leak-sr-only")?.textContent ?? "";
    expect(summary).toMatch(
      /^Ciphertext: [A-Z] is the most common letter, \d+\.\d percent\.$/,
    );
  });

  test("the slide and the fit line read a decryption at the current shift", async () => {
    await renderPage();
    await expect
      .element(page.getByRole("slider", { name: "Decryption shift" }))
      .toHaveAttribute(
        "aria-valuetext",
        "Decrypting with shift 0. Each ciphertext letter moves back 0 places.",
      );
    await expect
      .element(page.getByText(/^Fit: \d+\.\d\. Lower is closer to English\.$/))
      .toBeVisible();
  });

  test("slideBars moves each place to the ciphertext letter that decrypts to it", () => {
    const percent = Array.from({ length: 26 }, (_, i) => i);
    const slid = slideBars(percent, 3);
    expect(slid[4]).toBe(7);
    expect(slid[0]).toBe(3);
    expect(slid[23]).toBe(0);
  });
});

describe("the ranking is the reveal (D-02)", () => {
  test("the ciphertext from the input ranks 26 shifts with the key used on top", async () => {
    const ciphertext = caesarEncrypt(CAESAR_EXAMPLE.plaintext, 3);
    await render(
      <CaesarFrequencyBreak breakText={ciphertext} matchedShift={3} />,
    );
    expect(
      document.querySelector('table[aria-label="Ranked candidate keys"]'),
    ).toBeNull();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    const rows = document.querySelectorAll(
      'table[aria-label="Ranked candidate keys"] tbody tr',
    );
    expect(rows.length).toBe(26);
    const top = rows[0];
    expect(top?.textContent).toContain("Top");
    expect(top?.textContent).toContain("Matches the key you used");
    expect(top?.querySelector(".ranked-table__key")?.textContent).toContain(
      "3",
    );
    await expect
      .element(page.getByText("The full ranking is hidden", { exact: false }))
      .not.toBeInTheDocument();
  });

  test("the pick line appears only after the ranking, and Use this key moves the decryption shift", async () => {
    const ciphertext = caesarEncrypt(CAESAR_EXAMPLE.plaintext, 3);
    await render(
      <CaesarFrequencyBreak breakText={ciphertext} matchedShift={null} />,
    );
    expect(document.body.textContent ?? "").not.toMatch(/Your pick/);
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    await expect
      .element(
        page.getByText("Your pick, shift 0 (A), is rank", { exact: false }),
      )
      .toBeVisible();
    const useButtons = document.querySelectorAll(
      'table[aria-label="Ranked candidate keys"] tbody tr button',
    );
    (useButtons[0] as HTMLButtonElement).click();
    await expect
      .element(page.getByRole("slider", { name: "Decryption shift" }))
      .toHaveAttribute("aria-valuenow", "3");
    await expect
      .element(page.getByText("Your pick is the top rank."))
      .toBeVisible();
  });

  test("a text with fewer than two letters shows no rows and says so", async () => {
    await render(<CaesarFrequencyBreak breakText="A" matchedShift={null} />);
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    await expect
      .element(
        page.getByText("Not enough letters to rank the shifts yet.", {
          exact: false,
        }),
      )
      .toBeVisible();
    expect(
      document.querySelector('table[aria-label="Ranked candidate keys"]'),
    ).toBeNull();
    await expect
      .element(page.getByText("Fit: not enough letters to score yet."))
      .toBeVisible();
  });

  test("an empty text gives an empty slide, with no letters counted", async () => {
    await render(<CaesarFrequencyBreak breakText="" matchedShift={null} />);
    const summary =
      overlayChart()?.querySelector(".leak-sr-only")?.textContent ?? "";
    expect(summary).toBe(
      "Ciphertext at this decryption shift: None is the most common letter.",
    );
  });

  test("a long ciphertext ranks in 26 rows with short previews that wrap inside the table", async () => {
    let letters = "";
    while (letters.length < 4000) letters += CAESAR_EXAMPLE.plaintext;
    const ciphertext = caesarEncrypt(letters.slice(0, 4000), 9);
    await render(
      <CaesarFrequencyBreak breakText={ciphertext} matchedShift={null} />,
    );
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    const previews = Array.from(
      document.querySelectorAll<HTMLElement>(".ranked-table__preview"),
    );
    expect(previews.length).toBe(26);
    for (const preview of previews) {
      expect(preview.textContent?.length ?? 0).toBeLessThanOrEqual(32);
    }
    const first = previews[0];
    expect(first).toBeDefined();
    expect(getComputedStyle(first as HTMLElement).overflowWrap).toBe(
      "anywhere",
    );
  });
});

describe("the attack map and its anchors", () => {
  test("the Caesar rows are brute force, frequency and known plaintext, with technique ids", () => {
    expect(CAESAR_ATTACK_MAP.map((row) => row.id)).toEqual([
      "brute-force",
      "frequency",
      "known-plaintext",
    ]);
    expect(CAESAR_ATTACK_MAP.map((row) => row.technique.id)).toEqual([
      "brute-force-keys",
      "frequency-analysis",
      "known-plaintext",
    ]);
  });

  test("every row has its attack anchor, and the live demos have their wrappers before any run", async () => {
    await renderPage();
    for (const id of ["brute-force", "frequency", "known-plaintext"]) {
      expect(document.getElementById(`attack-${id}`)).not.toBeNull();
    }
    expect(document.getElementById("demo-brute-force")).not.toBeNull();
    expect(document.getElementById("demo-frequency")).not.toBeNull();
    expect(document.getElementById("demo-known-plaintext")).toBeNull();
  });

  test("the brute-force demo wraps the ranking and the frequency demo wraps the slide", async () => {
    await renderPage();
    const brute = document.getElementById("demo-brute-force");
    const frequency = document.getElementById("demo-frequency");
    expect(brute?.querySelector(".caesar-break__ranking")).not.toBeNull();
    expect(frequency?.querySelector(".caesar-break__view")).not.toBeNull();
  });
});
