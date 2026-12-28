import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import LabRoute from "../../app/routes/lab";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";

const EMPTY_COPY = "Paste text to see this measure.";

async function renderLab(state?: unknown) {
  await render(
    <MemoryRouter initialEntries={[{ pathname: "/lab", state }]}>
      <Routes>
        <Route path="/lab" element={<LabRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function textarea(): HTMLTextAreaElement {
  const el = document.getElementById("lab-text");
  if (!(el instanceof HTMLTextAreaElement)) {
    throw new Error("the lab text field is missing");
  }
  return el;
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("/lab renders the lab heading and the input", async () => {
  await renderLab();
  await expect
    .element(page.getByRole("heading", { name: "Text analysis lab", level: 1 }))
    .toBeVisible();
  await expect.element(page.getByLabelText("Text to analyse")).toBeVisible();
});

test("with a valid router state the text field holds the carried text", async () => {
  await renderLab({ text: "Hello" });
  await expect.poll(() => textarea().value).toBe("Hello");
});

test("with no router state the field holds the working example and no section shows the empty copy", async () => {
  await renderLab();
  await expect.poll(() => textarea().value).toBe(ANALYSIS_EXAMPLE.ciphertext);
  expect(document.body.textContent).not.toContain(EMPTY_COPY);
  expect(document.querySelector('[data-testid="input-empty"]')).toBeNull();
});

test("an invalid router state loads the working example, with no error shown", async () => {
  await renderLab({ text: 42 });
  await expect.poll(() => textarea().value).toBe(ANALYSIS_EXAMPLE.ciphertext);
  expect(document.body.textContent).not.toContain("could not be shown");
});

// A link whose fragment ends in a broken percent escape (C-12) must not throw in the lab's effect. The fragment is
// ignored, and the lab still renders its heading and its input.
test("a malformed percent escape in the address is ignored and the lab still renders", async () => {
  const errors: string[] = [];
  const onError = (event: ErrorEvent) => errors.push(event.message);
  window.addEventListener("error", onError);
  const before = window.location.href;
  window.history.replaceState(null, "", `${window.location.pathname}#%E0%A4%A`);
  try {
    await renderLab();
    await expect
      .element(
        page.getByRole("heading", { name: "Text analysis lab", level: 1 }),
      )
      .toBeVisible();
    await expect.element(page.getByLabelText("Text to analyse")).toBeVisible();
    expect(errors).toEqual([]);
  } finally {
    window.removeEventListener("error", onError);
    window.history.replaceState(null, "", before);
  }
});
