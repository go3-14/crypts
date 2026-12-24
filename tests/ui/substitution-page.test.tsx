import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import SubstitutionPage from "../../app/algorithms/substitution/page";
import { SUBSTITUTION_EXAMPLE } from "../../app/algorithms/substitution/examples";
import { encryptSubstitution, inverseKey } from "../../app/engine/substitution";

const KEY = SUBSTITUTION_EXAMPLE.key;
const KEY_LABEL = "Cipher alphabet for A to Z";
// The first two letters of the working passage, I and t, under the working key.
const FIRST_TWO_CIPHER = encryptSubstitution("It", KEY);

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/substitution"]}>
      <SubstitutionPage />
    </MemoryRouter>,
  );
}

function keyField(): HTMLTextAreaElement {
  const field = document.querySelector<HTMLTextAreaElement>(
    "textarea.substitution-key__field",
  );
  if (field === null) {
    throw new Error("the key field is not on the page");
  }
  return field;
}

// The text of the ciphertext tape, read again on each poll, because a step click updates the DOM later.
function ciphertextText(): string {
  return document.querySelector('[data-pane-id="out"]')?.textContent ?? "";
}

function keyMessage(): string | null {
  return (
    document.querySelector('[data-testid="key-message"]')?.textContent ?? null
  );
}

test("the page title is Simple substitution cipher, with the subtitle and the Broken status", async () => {
  await renderPage();
  await expect
    .element(
      page.getByRole("heading", {
        level: 1,
        name: "Simple substitution cipher",
      }),
    )
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        "Each plaintext letter is replaced by one fixed cipher letter. The key is a rearrangement of the alphabet.",
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText("Broken").first()).toBeVisible();
});

test("the four sections appear in order: Overview, How it works, What it leaks, How it breaks", async () => {
  await renderPage();
  const headings = Array.from(
    document.querySelectorAll("section.page-section > h2"),
  ).map((heading) => heading.textContent?.trim());
  expect(headings).toEqual([
    "Overview",
    "How it works",
    "What it leaks",
    "How it breaks",
  ]);
  const ids = Array.from(document.querySelectorAll("section.page-section")).map(
    (section) => section.id,
  );
  expect(ids).toEqual([
    "overview",
    "how-it-works",
    "what-it-leaks",
    "how-it-breaks",
  ]);
});

test("the key field is labelled Cipher alphabet for A to Z and holds the working key", async () => {
  await renderPage();
  await expect.element(page.getByLabelText(KEY_LABEL)).toHaveValue(KEY);
  expect(keyMessage()).toBeNull();
});

test("a valid rearrangement typed in the key field is accepted with no error", async () => {
  await renderPage();
  const qwerty = "QWERTYUIOPASDFGHJKLZXCVBNM";
  await page.getByLabelText(KEY_LABEL).fill(qwerty);
  await expect.element(page.getByLabelText(KEY_LABEL)).toHaveValue(qwerty);
  expect(keyMessage()).toBeNull();
  expect(keyField().getAttribute("aria-invalid")).toBe("false");
});

test("a key with a repeated letter shows the UI-SPEC key error, and the output stays on the last valid key", async () => {
  await renderPage();
  const forward = page.getByRole("button", { name: "Step forward" });
  await forward.click();
  await forward.click();

  // I is letter 8 of the alphabet. Replacing the A at place 9 with I makes I appear twice and A missing,
  // so the key is invalid and the page must keep the working key for the output.
  const invalid = KEY.replace("A", "I");
  await page.getByLabelText(KEY_LABEL).fill(invalid);

  await expect
    .poll(keyMessage)
    .toBe(
      "The key must use each letter once. I appears 2 times and A is missing. Showing results for the last valid key.",
    );
  expect(keyField().getAttribute("aria-invalid")).toBe("true");

  await expect.poll(ciphertextText).toContain(FIRST_TWO_CIPHER);
  expect(ciphertextText()).not.toContain("Ic");
});

test("a key of the wrong length names the count and keeps the last valid key", async () => {
  await renderPage();
  await page.getByLabelText(KEY_LABEL).fill(KEY.slice(0, 25));
  await expect
    .poll(keyMessage)
    .toBe(
      "The key needs 26 letters. This key has 25. Showing results for the last valid key.",
    );
});

test("a digit in the key names the character to remove", async () => {
  await renderPage();
  await page.getByLabelText(KEY_LABEL).fill(`${KEY.slice(0, 25)}1`);
  await expect
    .poll(keyMessage)
    .toBe(
      'Use letters A to Z only. Remove "1". Showing results for the last valid key.',
    );
});

test("a 26 letter key of the widest letters wraps inside its field at 320 pixels, with no overflow in the input panel", async () => {
  await page.viewport(320, 900);
  await renderPage();
  await page.getByLabelText(KEY_LABEL).fill("MWMWMWMWMWMWMWMWMWMWMWMWMW");
  const field = keyField();
  // The text wraps, so the field never scrolls sideways and stays inside the viewport.
  expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
  expect(field.getBoundingClientRect().right).toBeLessThanOrEqual(
    window.innerWidth,
  );
  const panel = document.querySelector(".input-panel");
  expect(panel?.getBoundingClientRect().right ?? 0).toBeLessThanOrEqual(
    window.innerWidth,
  );
  expect(field.value.length).toBe(26);
});

test("the working example loads the passage and a valid key, and its source has no key", async () => {
  await renderPage();
  const plaintext = document.getElementById("text-input");
  expect(plaintext).toBeInstanceOf(HTMLTextAreaElement);
  expect(
    (plaintext as HTMLTextAreaElement).value.startsWith("It is a truth"),
  ).toBe(true);
  expect(keyField().value).toBe(KEY);
  const source = document.querySelector('[data-testid="example-source"]');
  expect(source?.textContent).toContain("Project Gutenberg, eBook 1342");
  expect(source?.textContent).toContain("Public domain in the United States");
  expect(source?.textContent).not.toContain(KEY);
});

test("the Encrypt mode is the default and the working key encrypts the first letters", async () => {
  await renderPage();
  await expect
    .element(page.getByRole("button", { name: "Encrypt", exact: true }))
    .toHaveAttribute("aria-pressed", "true");
  const forward = page.getByRole("button", { name: "Step forward" });
  await forward.click();
  await forward.click();
  await expect.poll(ciphertextText).toContain(FIRST_TWO_CIPHER);
});

test("What it leaks shows two frequency charts with 26 bars each, and the counts move to the cipher letter", async () => {
  await renderPage();
  const leaks = document.getElementById("what-it-leaks");
  const figures = leaks?.querySelectorAll("figure.letter-bars") ?? [];
  expect(figures.length).toBe(2);
  const [plainFigure, cipherFigure] = Array.from(figures);
  const bars = (figure: Element | undefined) =>
    Array.from(figure?.querySelectorAll("rect[data-letter]") ?? []);
  const plainBars = bars(plainFigure);
  const cipherBars = bars(cipherFigure);
  expect(plainBars.length).toBe(26);
  expect(cipherBars.length).toBe(26);

  // Each plaintext letter's count is the cipher letter's count: the bar for letter L in the plaintext
  // chart has the same height as the bar for key[L] in the ciphertext chart.
  const height = (rect: Element | undefined) =>
    rect?.getAttribute("height") ?? "";
  for (let i = 0; i < 26; i++) {
    const letter = String.fromCharCode(65 + i);
    const cipherLetter = KEY.charAt(i);
    const plain = plainBars.find(
      (rect) => rect.getAttribute("data-letter") === letter,
    );
    const cipher = cipherBars.find(
      (rect) => rect.getAttribute("data-letter") === cipherLetter,
    );
    expect(height(plain)).toBe(height(cipher));
  }

  expect(plainFigure?.textContent ?? "").toContain("Plaintext:");
  expect(cipherFigure?.textContent ?? "").toContain("Ciphertext:");
  expect(leaks?.textContent ?? "").toContain(
    "Each letter count is the same as the plaintext count, moved to the cipher letter that stands for it.",
  );
});

test("How it breaks has the break source, the hand board, the search, and no attack rows yet", async () => {
  await renderPage();
  const breaks = document.getElementById("how-it-breaks");
  expect(breaks?.querySelector("h2")?.textContent).toBe("How it breaks");
  // Buttons in this section: two break source options, 26 lock toggles, the restarts step buttons (2), Run
  // search and, in practice mode, Check the board. Cancel search shows only while a run is live.
  expect(breaks?.querySelectorAll("button").length ?? 0).toBe(32);
  expect(breaks?.querySelector("h3")?.textContent).toBe("Break it by hand");
  expect(document.body.textContent ?? "").toMatch(/Run search/);
  expect(document.body.textContent ?? "").not.toMatch(/Cancel search/);
});

test("the inverse key is closed by default, and opens to show the inverse of the working key", async () => {
  await renderPage();
  const trigger = page.getByRole("button", { name: "Show the inverse key" });
  await expect.element(trigger).toHaveAttribute("aria-expanded", "false");
  await trigger.click();
  await expect
    .element(
      page.getByText("Inverse key (cipher letter to plaintext letter)", {
        exact: true,
      }),
    )
    .toBeVisible();
  const expected = Array.from(inverseKey(KEY)).join(" ");
  const row = document.querySelector(".substitution-key__inverse-row");
  expect(row?.textContent).toBe(expected);
});

test("a key that does not check shows the last valid key banner, and a valid key removes it", async () => {
  await renderPage();
  expect(
    document.querySelector('[data-testid="last-valid-banner"]'),
  ).toBeNull();
  await page.getByLabelText(KEY_LABEL).fill(KEY.slice(0, 25));
  await expect
    .element(page.getByTestId("last-valid-banner"))
    .toHaveTextContent(`Showing results for the last valid key: ${KEY}.`);
  await page.getByLabelText(KEY_LABEL).fill(KEY);
  await expect.element(page.getByLabelText(KEY_LABEL)).toHaveValue(KEY);
  expect(
    document.querySelector('[data-testid="last-valid-banner"]'),
  ).toBeNull();
});

test("the step player has a Key row between the input and the output", async () => {
  await renderPage();
  const keyRow = document.querySelector('[data-pane-id="key"]');
  expect(keyRow, "the key row is rendered").not.toBeNull();
  expect(keyRow?.textContent).toContain("Key");
});
