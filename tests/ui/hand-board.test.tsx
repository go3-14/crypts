import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import SubstitutionPage from "../../app/algorithms/substitution/page";
import { SUBSTITUTION_EXAMPLE } from "../../app/algorithms/substitution/examples";
import { HandBoard } from "../../app/algorithms/substitution/ui/HandBoard";
import { encryptSubstitution } from "../../app/engine/substitution";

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
  // A row without a guess has nothing to lock, and the refusal is announced.
  await page.getByRole("button", { name: "Lock guess for H" }).click();
  await expect
    .element(page.getByRole("alert"))
    .toHaveTextContent("Enter a guess for H before locking it.");
  expect(lockToggle("H").getAttribute("aria-pressed")).toBe("false");
  field("H").focus();
  await userEvent.keyboard("E");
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
        "Most common pairs in your text, ignoring spaces: CH (1 time), HQ (1 time), QZ (1 time).",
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

// The board at a fixed width, as on a tablet (768 pixels) or a phone (360 pixels). The wrapper and the
// window are both set, so the table layout and the stacked phone layout are the ones a learner sees.
async function renderBoardAt(width: number) {
  await render(
    <div style={{ width: `${width}px` }}>
      <HandBoard ciphertext={CIPHER} />
    </div>,
  );
}

test("at 768 pixels the table fits with no horizontal scroll, and a row keeps its field and toggle on one line", async () => {
  // The stacked phone layout follows the window width, so the window is set as well as the wrapper.
  await page.viewport(768, 900);
  await renderBoardAt(768);
  const wrapper = document.querySelector<HTMLElement>(".hand-board");
  expect(wrapper, "the board wrapper is rendered").not.toBeNull();
  expect((wrapper?.scrollWidth ?? 0) <= (wrapper?.clientWidth ?? 0) + 1).toBe(
    true,
  );
  const fieldBox = field("C").getBoundingClientRect();
  const toggleBox = lockToggle("C").getBoundingClientRect();
  expect(Math.abs(fieldBox.top - toggleBox.top)).toBeLessThan(8);
  expect(fieldBox.height).toBeGreaterThanOrEqual(40);
  expect(toggleBox.height).toBeGreaterThanOrEqual(40);
});

test("at 360 pixels the rows stack with no horizontal scroll and 44 pixel targets", async () => {
  // The stacked phone layout follows the window width, so the window is set as well as the wrapper.
  await page.viewport(360, 900);
  await renderBoardAt(360);
  const wrapper = document.querySelector<HTMLElement>(".hand-board");
  expect((wrapper?.scrollWidth ?? 0) <= (wrapper?.clientWidth ?? 0) + 1).toBe(
    true,
  );
  expect(field("C").getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(lockToggle("C").getBoundingClientRect().height).toBeGreaterThanOrEqual(
    44,
  );
});

// The page. The board breaks the page's output in Encrypt mode, so the working example's ciphertext is
// the board's text. Its first letter is I, which the working key maps to A.
const WORKING_KEY = SUBSTITUTION_EXAMPLE.key;
const FIRST_CIPHER = encryptSubstitution(
  SUBSTITUTION_EXAMPLE.plaintext.slice(0, 1),
  WORKING_KEY,
);

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/substitution"]}>
      <SubstitutionPage />
    </MemoryRouter>,
  );
}

function keyField(): HTMLTextAreaElement {
  const el = document.querySelector<HTMLTextAreaElement>(
    "textarea.substitution-key__field",
  );
  if (el === null) throw new Error("the key field is not on the page");
  return el;
}

function outputText(): string {
  return document.querySelector('[data-pane-id="out"]')?.textContent ?? "";
}

test("a guess on the page board does not change the key field or the output", async () => {
  await renderPage();
  const before = outputText();
  await page.getByLabelText(`Your guess for ${FIRST_CIPHER}`).fill("E");
  await expect
    .element(page.getByLabelText(`Your guess for ${FIRST_CIPHER}`))
    .toHaveValue("E");
  expect(keyField().value).toBe(WORKING_KEY);
  expect(outputText()).toBe(before);
});

test("the page board starts empty and its section holds no key text", async () => {
  await renderPage();
  const fields = document.querySelectorAll<HTMLInputElement>(
    'input[aria-label^="Your guess for "]',
  );
  expect(fields.length).toBe(26);
  expect(Array.from(fields).every((field) => field.value === "")).toBe(true);
  const section = document.querySelector("#how-it-breaks")?.textContent ?? "";
  expect(section).toContain("Break it by hand");
  expect(section).not.toContain(WORKING_KEY);
});

test("the page board breaks the output, so a guess shows on the first plaintext letter", async () => {
  await renderPage();
  // The page opens on the practice ciphertext. This test checks the board on the learner's own output.
  await page
    .getByRole("button", { name: "Ciphertext from the input", exact: true })
    .click();
  await page.getByLabelText(`Your guess for ${FIRST_CIPHER}`).fill("Q");
  await expect
    .element(page.getByLabelText(`Your guess for ${FIRST_CIPHER}`))
    .toHaveValue("Q");
  const plain =
    document.querySelector('[data-testid="plain-so-far"]')?.textContent ?? "";
  expect(plain.startsWith("Q")).toBe(true);
});

test("a conflicting guess on the page board is refused and the key stays", async () => {
  await renderPage();
  await page.getByLabelText(`Your guess for ${FIRST_CIPHER}`).fill("Q");
  const other = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
    .replace(FIRST_CIPHER, "")
    .charAt(0);
  await page.getByLabelText(`Your guess for ${other}`).fill("Q");
  expect(
    (
      document.querySelector(
        `input[aria-label="Your guess for ${other}"]`,
      ) as HTMLInputElement
    ).value,
  ).toBe("");
  expect(keyField().value).toBe(WORKING_KEY);
});

// A phone keyboard often sends no usable key press, only an input event with the whole field value.
function onScreenInput(letter: string, value: string) {
  const el = field(letter);
  const setValue = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;
  setValue?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

test("an on-screen keyboard replaces the guess wherever the cursor is", async () => {
  await renderBoard();
  const guess = page.getByLabelText("Your guess for C");
  onScreenInput("C", "a");
  await expect.element(guess).toHaveValue("A");
  onScreenInput("C", "bA");
  await expect.element(guess).toHaveValue("B");
  onScreenInput("C", "Bd");
  await expect.element(guess).toHaveValue("D");
  onScreenInput("C", "Dd");
  await expect.element(guess).toHaveValue("D");
});
