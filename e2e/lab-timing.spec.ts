import { expect, test, type Page } from "@playwright/test";
import { ANALYSIS_EXAMPLE } from "../app/algorithms/vigenere/examples";

// Timing of the text lab on the built site (plan 03-19, UI-SPEC loading row for the lab). The analysis
// runs on the main thread in the same render as the input, so each timing is the time from the input
// event to the next painted frame. The limit is 100 milliseconds for the 4,000 letter text and for the
// working example. Each measurement is printed, so the numbers can go in the summary.

const LIMIT_MS = 100;
const LENGTH = 4000;

// A seeded letter stream with no spaces, so the text is one long unbroken run of letters.
function unbrokenLetters(count: number, seed: number): string {
  let state = seed;
  let out = "";
  for (let i = 0; i < count; i++) {
    state = (state * 1103515245 + 12345) % 2147483648;
    out += "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[state % 26];
  }
  return out;
}

// Sets the text box the way a keystroke does, then waits for the frame in which the page shows the
// new count. It returns the time from the input event to that frame, and the count line.
async function typeAndTime(
  page: Page,
  text: string,
): Promise<{ ms: number; countLine: string }> {
  return page.evaluate(async (value) => {
    const box = document.getElementById("lab-text");
    if (!(box instanceof HTMLTextAreaElement)) {
      throw new Error("the lab text field is missing");
    }
    const setter = Object.getOwnPropertyDescriptor(
      HTMLTextAreaElement.prototype,
      "value",
    )?.set;
    if (!setter) {
      throw new Error("no value setter on the text field");
    }
    const expected = `${Array.from(value).length} characters`;
    const countText = () =>
      document.querySelector('[data-testid="text-count"]')?.textContent ?? "";
    const start = performance.now();
    setter.call(box, value);
    box.dispatchEvent(new Event("input", { bubbles: true }));
    for (
      let frame = 0;
      frame < 600 && !countText().includes(expected);
      frame++
    ) {
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() => resolve()),
      );
    }
    const ms = performance.now() - start;
    return { ms, countLine: countText() };
  }, text);
}

// Opens the lab and waits until React has attached its handlers to the text field. The field is
// pre-rendered, so typing before that point would reach the page without any analysis.
async function openLab(page: Page): Promise<void> {
  await page.goto("lab");
  await expect(
    page.getByRole("heading", { name: "Text analysis lab", level: 1 }),
  ).toBeVisible();
  await page.waitForFunction(() => {
    const field = document.getElementById("lab-text");
    return (
      field !== null &&
      Object.keys(field).some((key) => key.startsWith("__reactProps"))
    );
  });
  await expect(page.locator("#letters .leak-sr-only").first()).toContainText(
    "is the most common letter",
  );
}

test("the 4,000 letter text is analysed and shown in under 100 milliseconds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openLab(page);
  const timings: number[] = [];
  for (let run = 0; run < 3; run++) {
    // Each run types a different text of the same length, so no run reuses the previous result.
    const text = unbrokenLetters(LENGTH, 987654321 + run);
    const { ms, countLine } = await typeAndTime(page, text);
    expect(countLine).toContain(
      `${LENGTH} characters. Letters analysed: ${LENGTH}.`,
    );
    timings.push(ms);
  }
  const worst = Math.max(...timings);
  console.log(
    `LAB TIMING 4000 letters: ${timings.map((ms) => ms.toFixed(1)).join(", ")} ms (worst ${worst.toFixed(1)} ms)`,
  );
  expect(worst).toBeLessThan(LIMIT_MS);
});

test("the working example is analysed and shown in under 100 milliseconds", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openLab(page);
  // The box is emptied first, so the example is a real change and its analysis runs in full.
  await typeAndTime(page, "");
  const { ms, countLine } = await typeAndTime(
    page,
    ANALYSIS_EXAMPLE.ciphertext,
  );
  expect(countLine).toContain("characters. Letters analysed:");
  console.log(`LAB TIMING working example: ${ms.toFixed(1)} ms`);
  expect(ms).toBeLessThan(LIMIT_MS);
});

test("the lab does not widen the page at 360 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await openLab(page);
  await typeAndTime(page, unbrokenLetters(LENGTH, 24680));
  const width = await page.evaluate(() => {
    const wide = Array.from(document.querySelectorAll("body *"))
      .filter((el) => el.getBoundingClientRect().right > 360)
      .slice(0, 14)
      .map(
        (el) =>
          `${el.tagName}.${(el.getAttribute("class") ?? "").slice(0, 40)} ${Math.round(el.getBoundingClientRect().right)}`,
      );
    return {
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
      wide,
    };
  });
  console.log("WIDE " + JSON.stringify(width.wide));
  expect(width.scroll).toBeLessThanOrEqual(width.client);
  expect(width.client).toBe(360);
});
