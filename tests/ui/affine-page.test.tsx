import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AffinePage from "../../app/algorithms/affine/page";

// The page is mounted directly, not through the cipher route, so the catalogue flag for affine stays
// off and the test still reaches the page.
async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/affine"]}>
      <AffinePage />
    </MemoryRouter>,
  );
}

function valueOf(label: string): string {
  const field = Array.from(document.querySelectorAll("label"))
    .filter((item) => item.textContent === label)
    .map((item) => document.getElementById(item.htmlFor))[0];
  return (field as HTMLInputElement | undefined)?.value ?? "";
}

function solveList(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".affine-solve__list");
}

test("a = 30 shows the range error, keeps the typed value, draws no picture and gives no output", async () => {
  await renderPage();
  await page.getByLabelText("a (multiplier)").fill("30");
  await expect
    .element(page.getByText("Enter a whole number from 0 to 25.").first())
    .toBeVisible();
  expect(valueOf("a (multiplier)")).toBe("30");
  expect(document.querySelector('[data-variant="wide"]')).toBeNull();
  await expect
    .element(
      page.getByText(
        "No output: a and b must be whole numbers from 0 to 25. No ciphertext is made with this key.",
      ),
    )
    .toBeVisible();
});

test("a = 2 names the common factor with 26, draws the collisions and gives no output", async () => {
  await renderPage();
  await page.getByLabelText("a (multiplier)").fill("2");
  await expect
    .element(
      page.getByText(
        "a = 2 is not valid. a must have no common factor with 26. The picture shows what goes wrong, and no ciphertext is made with this key.",
      ),
    )
    .toBeVisible();
  const tags = Array.from(
    document.querySelectorAll(".mapping-picture__tag"),
  ).map((tag) => tag.textContent);
  expect(tags).toContain("A: 2 letters map here");
  expect(tags.length).toBe(13);
  await expect
    .element(
      page.getByText(
        "No output: a = 2 is not valid. The picture shows the mapping, but no ciphertext is made with this key.",
      ),
    )
    .toBeVisible();
  expect(document.querySelector(".affine-no-output")).not.toBeNull();
});

test("with three of four letters the solve panel names the missing letter and shows no result", async () => {
  await renderPage();
  await page.getByLabelText("Plaintext letter 1").fill("A");
  await page.getByLabelText("Ciphertext letter 1").fill("F");
  await page.getByLabelText("Plaintext letter 2").fill("B");
  await expect
    .element(
      page.getByText("Enter all four letters to solve the pairs.", {
        exact: false,
      }),
    )
    .toBeVisible();
  expect(document.body.textContent).toContain("Missing: Ciphertext letter 2.");
  expect(solveList()).toBeNull();
});

test("the same plaintext letter with different cipher letters shows the conflict copy and no key list", async () => {
  await renderPage();
  await page.getByLabelText("Plaintext letter 1").fill("A");
  await page.getByLabelText("Ciphertext letter 1").fill("A");
  await page.getByLabelText("Plaintext letter 2").fill("A");
  await page.getByLabelText("Ciphertext letter 2").fill("B");
  await expect
    .element(
      page.getByText(
        "One plaintext letter cannot become two ciphertext letters. Check the pairs.",
      ),
    )
    .toBeVisible();
  expect(solveList()).toBeNull();
});

test("the same pair twice shows the same-thing copy, not the twelve keys", async () => {
  await renderPage();
  await page.getByLabelText("Plaintext letter 1").fill("A");
  await page.getByLabelText("Ciphertext letter 1").fill("A");
  await page.getByLabelText("Plaintext letter 2").fill("A");
  await page.getByLabelText("Ciphertext letter 2").fill("A");
  await expect
    .element(
      page.getByText(
        "These two pairs say the same thing, so they give no information. Choose a second plaintext letter.",
      ),
    )
    .toBeVisible();
  expect(solveList()).toBeNull();
});

test("one key fits: it shows the one-key copy, and Use this key writes a and b into the key area", async () => {
  await renderPage();
  await page.getByLabelText("Plaintext letter 1").fill("A");
  await page.getByLabelText("Ciphertext letter 1").fill("F");
  await page.getByLabelText("Plaintext letter 2").fill("B");
  await page.getByLabelText("Ciphertext letter 2").fill("C");
  await expect
    .element(page.getByText("One key fits both pairs: a = 23, b = 5."))
    .toBeVisible();
  await page.getByRole("button", { name: "Use this key" }).click();
  expect(valueOf("a (multiplier)")).toBe("23");
  expect(valueOf("b (shift)")).toBe("5");
});

test("several keys: twelve keys are listed in ascending order of a, then b", async () => {
  await renderPage();
  await page.getByLabelText("Plaintext letter 1").fill("A");
  await page.getByLabelText("Ciphertext letter 1").fill("A");
  await page.getByLabelText("Plaintext letter 2").fill("N");
  await page.getByLabelText("Ciphertext letter 2").fill("N");
  await expect
    .element(
      page.getByText(
        "12 keys fit both pairs. Add a third letter pair to choose between them.",
      ),
    )
    .toBeVisible();
  const items = Array.from(document.querySelectorAll(".affine-solve__key")).map(
    (item) => item.textContent,
  );
  expect(items.length).toBe(12);
  expect(items[0]).toBe("a = 1, b = 0");
  expect(items[items.length - 1]).toBe("a = 25, b = 0");
});

test("zero keys without a conflict shows the no-key copy, and the refused a is counted", async () => {
  await renderPage();
  await page.getByLabelText("Plaintext letter 1").fill("A");
  await page.getByLabelText("Ciphertext letter 1").fill("A");
  await page.getByLabelText("Plaintext letter 2").fill("B");
  await page.getByLabelText("Ciphertext letter 2").fill("A");
  await expect
    .element(
      page.getByText("No valid key fits both pairs. Check the four letters."),
    )
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        "1 other solutions use a with a common factor with 26, so they are not keys.",
      ),
    )
    .toBeVisible();
  expect(solveList()).toBeNull();
});
