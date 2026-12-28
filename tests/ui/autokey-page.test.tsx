// The Autokey page (plan 04-39). The attack worker hook and the quadgram loader are stubbed, so the page runs
// without workers. The tests check the frame, the primer field, the practice primer rule (it is not shown
// before a confirmed give-up), the clearing rule, the break source, the anchors and the decrypt mode.
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AutokeyPage from "../../app/algorithms/autokey/page";

vi.mock("../../app/workers/useAttack", () => ({
  useAttack: () => ({
    state: { status: "idle", progress: null, result: null, message: null },
    start: () => undefined,
    cancel: () => undefined,
    preload: () => undefined,
    reset: () => undefined,
  }),
}));

vi.mock(
  "../../app/algorithms/autokey/ui/breaks/shared",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../app/algorithms/autokey/ui/breaks/shared")
      >();
    return {
      ...actual,
      useQuadgramTable: () => ({
        table: { binary: new Uint8Array(4), meta: {} },
        failed: false,
      }),
    };
  },
);

const PRIMER_ERROR =
  "Enter 1 to 12 letters. Digits and symbols are not part of a primer.";
const PRIMER_EMPTY =
  "Enter a primer to encrypt. The primer is the start of the key.";
const REVEAL = "The practice primer is SISTER.";
const GIVE_UP = "Give up and show the practice key";

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/autokey"]}>
      <AutokeyPage />
    </MemoryRouter>,
  );
}

function primerField(): HTMLInputElement {
  const field = document.querySelector<HTMLInputElement>(".autokey-key__input");
  if (field === null) throw new Error("the primer field is not rendered");
  return field;
}

function headingsInOrder(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>("section.page-section > h2"),
  ).map((heading) => heading.textContent ?? "");
}

test("the four sections appear in order, with the Overview summary and no quantum marker needed", async () => {
  await renderPage();
  expect(headingsInOrder()).toEqual([
    "Overview",
    "How it works",
    "What it leaks",
    "How it breaks",
  ]);
  await expect
    .element(
      page.getByText(
        "Autokey starts with a short primer. After the primer, the key is the plaintext itself, so the key does not repeat the way a Vigenère key does. This page shows why the repeat test fails on Autokey, and which attacks still work.",
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText("Not applicable")).toBeVisible();
});

test("the primer defaults to LEMON and a valid output is shown", async () => {
  await renderPage();
  expect(primerField().value.toUpperCase()).toBe("LEMON");
  await expect
    .element(page.getByText("Encrypt, step 0 of", { exact: false }).first())
    .toBeVisible();
});

test("a primer with digits shows the error copy and keeps the last valid output", async () => {
  await renderPage();
  const header = document.querySelector(".player-header")?.textContent ?? "";
  await page.getByLabelText("Primer").fill("LEMON1");
  await expect.element(page.getByText(PRIMER_ERROR)).toBeVisible();
  const after = document.querySelector(".player-header")?.textContent ?? "";
  expect(after).toBe(header);
});

test("an empty primer shows the empty copy", async () => {
  await renderPage();
  await page.getByLabelText("Primer").fill("");
  await expect.element(page.getByText(PRIMER_EMPTY)).toBeVisible();
});

test("the practice primer is not in the page before a confirmed give-up", async () => {
  await renderPage();
  expect(document.body.textContent ?? "").not.toContain(REVEAL);
  await page.getByText("Ciphertext from the input").click();
  await page.getByText("Practice ciphertext").click();
  expect(document.body.textContent ?? "").not.toContain(REVEAL);
});

test("giving up opens the dialog, Keep trying keeps the key hidden, and Show the key reveals it", async () => {
  await renderPage();
  await page.getByRole("button", { name: GIVE_UP }).click();
  await expect
    .element(page.getByRole("dialog").getByText("Show the practice key?"))
    .toBeVisible();
  await page.getByRole("button", { name: "Keep trying" }).click();
  expect(document.body.textContent ?? "").not.toContain(REVEAL);
  await page.getByRole("button", { name: GIVE_UP }).click();
  await page.getByRole("button", { name: "Show the key" }).click();
  await expect.element(page.getByText(REVEAL)).toBeVisible();
});

test("a change to the text clears a confirmed reveal", async () => {
  await renderPage();
  await page.getByRole("button", { name: GIVE_UP }).click();
  await page.getByRole("button", { name: "Show the key" }).click();
  await expect.element(page.getByText(REVEAL)).toBeVisible();
  await page.getByLabelText("Primer").fill("LEMONX");
  expect(document.body.textContent ?? "").not.toContain(REVEAL);
});

test("the own-ciphertext note shows for the input break in Encrypt mode", async () => {
  await renderPage();
  await page.getByText("Ciphertext from the input").click();
  await expect
    .element(
      page.getByText(
        "Your ciphertext was made with the primer shown in the key area above",
        {
          exact: false,
        },
      ),
    )
    .toBeVisible();
});

test("the anchors for the three attacks and their demos exist", async () => {
  await renderPage();
  for (const id of [
    "attack-primer-hill-climb",
    "attack-probable-word",
    "attack-per-chain",
    "demo-primer-hill-climb",
    "demo-probable-word",
    "demo-per-chain",
  ]) {
    expect(document.getElementById(id), id).not.toBeNull();
  }
});

test("Decrypt mode shows the decrypt header and the decrypt line", async () => {
  await renderPage();
  await page.getByText("Decrypt", { exact: true }).first().click();
  await expect
    .element(page.getByText("Decrypt, step 0 of", { exact: false }).first())
    .toBeVisible();
  await expect
    .element(
      page.getByText("In decryption each recovered letter joins the key", {
        exact: false,
      }),
    )
    .toBeVisible();
  await userEvent.keyboard("{Escape}");
});
