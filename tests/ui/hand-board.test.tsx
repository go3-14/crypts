import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { HandBoard } from "../../app/algorithms/substitution/ui/HandBoard";

// Five ciphertext letters. C, H, Q and Z are present, so the board has rows with and without counts.
const CIPHER = "CHQZZ";

async function renderBoard() {
  await render(<HandBoard ciphertext={CIPHER} />);
}

function field(letter: string): HTMLInputElement {
  const el = document.querySelector<HTMLInputElement>(
    `input[aria-label="Your guess for ${letter}"]`,
  );
  if (el === null) throw new Error(`no guess field for ${letter}`);
  return el;
}

function lockToggle(letter: string): HTMLButtonElement {
  const el = document.querySelector<HTMLButtonElement>(
    `button[aria-label="Lock guess for ${letter}"]`,
  );
  if (el === null) throw new Error(`no lock toggle for ${letter}`);
  return el;
}

function plainSoFar(): string {
  return (
    document.querySelector('[data-testid="plain-so-far"]')?.textContent ?? ""
  );
}

test("the board renders 26 rows, each with a guess field and a lock toggle", async () => {
  await renderBoard();
  const fields = document.querySelectorAll(
    'input[aria-label^="Your guess for "]',
  );
  const toggles = document.querySelectorAll(
    'button[aria-label^="Lock guess for "]',
  );
  expect(fields.length).toBe(26);
  expect(toggles.length).toBe(26);
  expect(lockToggle("C").getAttribute("aria-pressed")).toBe("false");
});

test("typing a letter sets the guess, and Enter locks that row", async () => {
  await renderBoard();
  field("C").focus();
  await userEvent.keyboard("q");
  await expect
    .element(page.getByLabelText("Your guess for C"))
    .toHaveValue("Q");
  await userEvent.keyboard("{Enter}");
  await expect
    .element(page.getByRole("button", { name: "Lock guess for C" }))
    .toHaveAttribute("aria-pressed", "true");
  expect(lockToggle("C").textContent).toContain("Locked");
});

test("the lock toggle works by pointer and changes the pressed state", async () => {
  await renderBoard();
  await page.getByRole("button", { name: "Lock guess for H" }).click();
  await expect
    .element(page.getByRole("button", { name: "Lock guess for H" }))
    .toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Lock guess for H" }).click();
  await expect
    .element(page.getByRole("button", { name: "Lock guess for H" }))
    .toHaveAttribute("aria-pressed", "false");
});

test("Backspace clears an unlocked guess", async () => {
  await renderBoard();
  field("C").focus();
  await userEvent.keyboard("Q");
  await userEvent.keyboard("{Backspace}");
  expect(field("C").value).toBe("");
});

test("a locked guess keeps its value, and the locked-field copy says why", async () => {
  await renderBoard();
  field("C").focus();
  await userEvent.keyboard("Q");
  await userEvent.keyboard("{Enter}");
  field("C").focus();
  await userEvent.keyboard("R");
  await userEvent.keyboard("{Backspace}");
  expect(field("C").value).toBe("Q");
  await expect
    .element(
      page.getByText("C is locked. Unlock it before changing the guess.", {
        exact: true,
      }),
    )
    .toBeVisible();
});

test("a letter already guessed for another row is refused, and the message names that row", async () => {
  await renderBoard();
  field("C").focus();
  await userEvent.keyboard("Q");
  field("H").focus();
  await userEvent.keyboard("Q");
  expect(field("H").value).toBe("");
  expect(field("C").value).toBe("Q");
  await expect
    .element(
      page.getByText(
        "Q is already the guess for C. Each plaintext letter can be the guess for one ciphertext letter. Clear that guess first.",
        { exact: true },
      ),
    )
    .toBeVisible();
});

test("the count line reads filled and locked totals, and names no correct guess", async () => {
  await renderBoard();
  field("C").focus();
  await userEvent.keyboard("Q");
  await userEvent.keyboard("{Enter}");
  field("H").focus();
  await userEvent.keyboard("T");
  await expect
    .element(
      page.getByText("2 of 26 letters guessed. 1 locked.", { exact: true }),
    )
    .toBeVisible();
});

test("the hints give the most common pairs in the text and the English pairs line", async () => {
  await renderBoard();
  // CHQZZ has the pairs CH, HQ, QZ and ZZ, each once. The first three in alphabetical order are listed.
  await expect
    .element(
      page.getByText(
        "Most common pairs in your text: CH (1 time), HQ (1 time), QZ (1 time).",
        { exact: true },
      ),
    )
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        "Most common pairs in English: TH, HE, IN, ER, AN, RE, ON, AT, EN and ND.",
        { exact: true },
      ),
    )
    .toBeVisible();
});

test("the plaintext so far shows the guessed letters and a middle dot for each unknown letter", async () => {
  await renderBoard();
  expect(plainSoFar()).toBe("·····");
  field("C").focus();
  await userEvent.keyboard("Q");
  expect(plainSoFar()).toBe("Q····");
});

test("the table fits its wrapper with no horizontal scroll", async () => {
  await renderBoard();
  const wrapper = document.querySelector<HTMLElement>(".hand-board");
  expect(wrapper, "the board wrapper is rendered").not.toBeNull();
  expect((wrapper?.scrollWidth ?? 0) <= (wrapper?.clientWidth ?? 0) + 1).toBe(
    true,
  );
});
