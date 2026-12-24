import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import CipherRoute, { ErrorBoundary } from "../../app/routes/cipher";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import { encrypt } from "../../app/engine/vigenere";

async function renderAt(path: string) {
  await render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/ciphers/:slug" element={<CipherRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function input(id: string): HTMLInputElement | HTMLTextAreaElement {
  const el = document.getElementById(id);
  if (
    !(el instanceof HTMLInputElement) &&
    !(el instanceof HTMLTextAreaElement)
  ) {
    throw new Error(`missing field ${id}`);
  }
  return el;
}

// The text of one cell of a tape row. The rows carry data-pane-id: in, key and out.
function cellText(paneId: string, index: number): string {
  const row = document.querySelector(`[data-pane-id="${paneId}"]`);
  const cell = row?.querySelectorAll(".tape__cell")[index];
  return (cell?.textContent ?? "").trim();
}

// The text of the whole output tape, with every cell in order.
function outputText(): string {
  const row = document.querySelector('[data-pane-id="out"]');
  return Array.from(row?.querySelectorAll(".tape__cell") ?? [])
    .map((cell) => (cell.textContent ?? "").trim())
    .join("");
}

// Gives the debounced leak section time to settle (150 ms) and React a frame.
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 400));
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("the Vigenère page renders its title and the teaching notice", async () => {
  await renderAt("/ciphers/vigenere");
  await expect
    .element(page.getByRole("heading", { name: "Vigenère cipher", level: 1 }))
    .toBeVisible();
  expect(document.body.textContent).toContain("For teaching only.");
});

test("PAGE-03: a key edit changes the output tape and the leak charts", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Step forward" }).click();
  expect(cellText("out", 0)).toBe("K");

  const leaksBefore =
    document.getElementById("what-it-leaks")?.textContent ?? "";
  await userEvent.fill(input("key-input"), "LEMON");
  await settle();
  // The output tape is the same step, now read with the new key.
  expect(cellText("out", 0)).toBe("T");
  const leaksAfter =
    document.getElementById("what-it-leaks")?.textContent ?? "";
  expect(leaksAfter).not.toBe(leaksBefore);
});

test("PAGE-03: the attack reads the new ciphertext after a key edit", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await userEvent.fill(input("key-input"), "LEMON");
  await settle();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();
  const first = document.querySelector(
    'table[aria-label="Ranked candidate keys"] tbody tr',
  );
  expect(first?.textContent ?? "").toContain("LEMON");
});

test("PAGE-03: decrypt reads the plaintext back at the end of the tape", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Decrypt" }).click();
  await userEvent.fill(input("text-input"), "LXFOPVEFRNHR");
  await userEvent.fill(input("key-input"), "LEMON");
  await settle();
  const player = document.querySelector<HTMLElement>(".tape-window");
  player?.focus();
  await userEvent.keyboard("{End}");
  await expect.element(page.getByText("Decrypt, step 12 of 12")).toBeVisible();
  expect(outputText()).toBe("ATTACKATDAWN");
});

test("PAGE-03: Reset to example applies at once, and asks first after an edit", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Reset to example" }).click();
  expect(document.querySelector('[role="dialog"]')).toBeNull();

  await userEvent.fill(input("text-input"), "HELLO");
  await page.getByRole("button", { name: "Reset to example" }).click();
  await expect
    .element(page.getByRole("heading", { name: "Replace input" }))
    .toBeVisible();
});

test("PAGE-02: the overview states the security status and its date", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  expect(document.getElementById("overview")?.textContent).toContain("Broken");
  expect(document.getElementById("overview")?.textContent).toContain(
    "as of 2026-12-23",
  );
});

test("PAGE-06: the index of coincidence note is closed until it is opened", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  const trigger = Array.from(document.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === "Index of coincidence",
  );
  expect(trigger?.getAttribute("aria-expanded")).toBe("false");
  expect(document.body.textContent).not.toContain(
    "The index of coincidence is the chance",
  );
  trigger?.click();
  await settle();
  expect(trigger?.getAttribute("aria-expanded")).toBe("true");
  expect(document.body.textContent).toContain(
    "The index of coincidence is the chance",
  );
});

test("an unknown slug shows the not-found content", async () => {
  await renderAt("/ciphers/no-such-page");
  await expect
    .element(page.getByRole("heading", { name: "No page at this address" }))
    .toBeVisible();
});

test("a planned slug shows the planned page", async () => {
  // Caesar is open now, so the planned check uses Enigma, which is still planned (plan 03-11).
  await renderAt("/ciphers/enigma");
  await expect
    .element(
      page.getByText("This page is planned and not built yet.", {
        exact: false,
      }),
    )
    .toBeVisible();
});

// The step counter reads "step N of M" in the player header. Returns N and M.
function stepCounter(): { index: number; last: number } | null {
  const match = /step (\d+) of (\d+)/.exec(document.body.textContent ?? "");
  if (match === null) {
    return null;
  }
  return { index: Number(match[1]), last: Number(match[2]) };
}

test("CR-01: shortening the text past the current step keeps the page and clamps the step", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Go to end" }).click();
  await expect
    .element(page.getByText("Encrypt, step 374 of 374"))
    .toBeVisible();

  await userEvent.fill(input("text-input"), "HELLO");
  await settle();
  // The page is still there, and the step is the new last step.
  expect(document.body.textContent).not.toContain("Application Error");
  expect(stepCounter()).toEqual({ index: 5, last: 5 });
});

test("CR-01: clearing the text at a late step keeps the page", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Go to end" }).click();
  await expect
    .element(page.getByText("Encrypt, step 374 of 374"))
    .toBeVisible();

  await userEvent.clear(input("text-input"));
  await settle();
  expect(document.body.textContent).not.toContain("Application Error");
  const counter = stepCounter();
  expect(counter).not.toBeNull();
  expect(counter?.index).toBe(counter?.last);
});

test("CR-01: loading the too-short example at a late step keeps the page", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Go to end" }).click();
  await expect
    .element(page.getByText("Encrypt, step 374 of 374"))
    .toBeVisible();

  await page.getByRole("button", { name: "Load a too-short example" }).click();
  await settle();
  expect(document.body.textContent).not.toContain("Application Error");
  const counter = stepCounter();
  expect(counter?.index).toBe(counter?.last);
  expect(counter?.last).toBeLessThan(374);
});

test("CR-01: the route error boundary shows a plain message and a reload button", async () => {
  await render(<ErrorBoundary />);
  await expect
    .element(
      page.getByRole("heading", { name: "This page could not be shown" }),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Reload this page" }))
    .toBeVisible();
});

test("CR-02: editing the text after a finished run clears the result", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();
  expect(
    document.querySelectorAll(
      'table[aria-label="Ranked candidate keys"] tbody tr',
    ).length,
  ).toBeGreaterThan(0);

  await userEvent.fill(input("text-input"), "HELLO WORLD");
  await settle();
  expect(document.body.textContent).not.toContain("Finished.");
  expect(
    document.querySelectorAll(
      'table[aria-label="Ranked candidate keys"] tbody tr',
    ).length,
  ).toBe(0);
});

test("CR-02: changing the key after a finished run clears the result", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();

  await userEvent.fill(input("key-input"), "LEMON");
  await settle();
  expect(document.body.textContent).not.toContain("Finished.");
  expect(
    document.querySelectorAll(
      'table[aria-label="Ranked candidate keys"] tbody tr',
    ).length,
  ).toBe(0);
});

test("CR-02: Use this key applies the key, clears the result and says so", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();

  await page.getByRole("button", { name: "Use this key" }).first().click();
  await settle();
  expect(document.body.textContent).not.toContain("Finished.");
  expect(
    document.querySelectorAll(
      'table[aria-label="Ranked candidate keys"] tbody tr',
    ).length,
  ).toBe(0);
  expect(document.body.textContent).toContain(
    "Key applied. Run the attack again to compare.",
  );
});

test("VG-01: the too-short example explains why it fails and CIPHER is not ranked first", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Load a too-short example" }).click();
  await settle();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();

  await expect.element(page.getByText("Often fails.")).toBeVisible();
  expect(document.body.textContent).toContain(
    "This text has 31 letters, too few for the letter patterns to show. Even 12-letter keys fail more than half the time at this length, and longer keys are harder. Try a longer text.",
  );
  const topKey = document.querySelector(
    'table[aria-label="Ranked candidate keys"] tbody tr .ranked-table__key',
  );
  expect(topKey?.textContent ?? "").not.toContain("CIPHER");
});

test("WR-14: a text with no letters disables Run and says why", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await userEvent.fill(input("text-input"), "123 !?");
  await settle();
  await expect
    .element(page.getByRole("button", { name: "Run attack" }))
    .toBeDisabled();
  await expect
    .element(
      page.getByText(
        "Enter at least one letter from A to Z to run the attack.",
      ),
    )
    .toBeVisible();
});

test("WR-05: brute force on one letter is refused with a reason and Run stays disabled", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Brute force" }).click();
  await userEvent.fill(input("text-input"), "A");
  await settle();
  await expect
    .element(page.getByRole("button", { name: "Run attack" }))
    .toBeDisabled();
  await expect
    .element(page.getByText("Enter at least two letters to run brute force."))
    .toBeVisible();
  expect(document.body.textContent).not.toContain("keys tried before");
});

test("WR-06: a key whose repeating unit is over 20 letters warns, a repeated short key does not", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await userEvent.fill(input("key-input"), "ABCDEFGHIJKLMNOPQRSTU");
  await settle();
  await expect
    .element(
      page.getByText("shortest repeating unit has 21 letters", {
        exact: false,
      }),
    )
    .toBeVisible();

  await userEvent.fill(input("key-input"), "CIPHERCIPHERCIPHERCIPHER");
  await settle();
  expect(document.body.textContent).not.toContain("searches lengths up to 20");
});

test("WR-04: a cancelled brute force run shows the best keys tried so far, marked partial", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Brute force" }).click();
  // Five key letters: 11.9 million keys, so the run is still going when Cancel is pressed.
  for (let i = 0; i < 4; i++) {
    await page.getByRole("button", { name: "More Key length to try" }).click();
  }
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Trying keys:/)).toBeVisible();
  await page.getByRole("button", { name: "Cancel attack" }).click();

  await expect
    .element(page.getByText(/Partial\. Cancelled after .* keys tried\./))
    .toBeVisible();
  expect(document.body.textContent).toContain(
    "best keys tried before the run stopped",
  );
  const rows = document.querySelectorAll(
    'table[aria-label="Ranked candidate keys"] tbody tr',
  );
  expect(rows.length).toBeGreaterThan(0);
});

test("WR-08: switching to Decrypt carries the output over, so encrypt then decrypt round-trips", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await userEvent.fill(input("text-input"), "ATTACKATDAWN");
  await userEvent.fill(input("key-input"), "LEMON");
  await settle();
  await page.getByRole("button", { name: "Decrypt" }).click();
  await settle();
  expect(input("text-input").value).toBe("LXFOPVEFRNHR");
  await page.getByRole("button", { name: "Encrypt" }).click();
  await settle();
  expect(input("text-input").value).toBe("ATTACKATDAWN");
});

test("WR-08: in Decrypt mode the analysis example loads its ciphertext, not its plaintext", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Decrypt" }).click();
  await settle();
  await page.getByRole("button", { name: "Reset to example" }).click();
  await settle();
  expect(input("text-input").value).toBe(
    encrypt(ANALYSIS_EXAMPLE.plaintext, ANALYSIS_EXAMPLE.key),
  );
  expect(input("text-input").value.startsWith("It is a truth")).toBe(false);
});

test("WR-09: choosing an example asks first when typed input would be lost, and Keep keeps it", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await userEvent.fill(input("text-input"), "HELLO");
  await settle();
  await page.getByRole("combobox", { name: "Example" }).click();
  await page
    .getByRole("option", {
      name: "Worked example, ATTACKATDAWN with key LEMON",
    })
    .click();
  await expect
    .element(page.getByRole("heading", { name: "Replace input" }))
    .toBeVisible();
  expect(input("text-input").value).toBe("HELLO");
  await page.getByRole("button", { name: "Keep my input" }).click();
  await settle();
  expect(input("text-input").value).toBe("HELLO");
});

test("WR-09: choosing an example replaces the input after Replace input", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await userEvent.fill(input("text-input"), "HELLO");
  await settle();
  await page.getByRole("combobox", { name: "Example" }).click();
  await page
    .getByRole("option", {
      name: "Worked example, ATTACKATDAWN with key LEMON",
    })
    .click();
  await page.getByRole("button", { name: "Replace input" }).click();
  await settle();
  expect(input("text-input").value).toBe("ATTACKATDAWN");
});

test("WR-18: the Gutenberg example shows its source under the text field, with a link", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  const source = document.querySelector<HTMLElement>(
    '[data-testid="example-source"]',
  );
  expect(source?.textContent ?? "").toContain("Project Gutenberg, eBook 1342");
  const link = source?.querySelector("a");
  expect(link?.getAttribute("href")).toBe(
    "https://www.gutenberg.org/ebooks/1342",
  );
  expect(link?.getAttribute("rel")).toBe("noreferrer");
});

test("WR-15: the Kasiski table offers Show all past ten repeats and then shows them", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  // Key A leaves the English text as it is, so its three-letter sequences give more than ten repeats.
  await userEvent.fill(input("key-input"), "A");
  await settle();
  const showAll = Array.from(document.querySelectorAll("button")).find(
    (button) => (button.textContent ?? "").startsWith("Show all"),
  );
  expect(showAll).toBeDefined();
  const before = document.querySelectorAll(".leak-kasiski tbody tr").length;
  expect(before).toBe(10);
  expect(showAll?.textContent).toBe("Show all 23");
  showAll?.click();
  await settle();
  expect(
    document.querySelectorAll(".leak-kasiski tbody tr").length,
  ).toBeGreaterThan(before);
});

function activeLabel(): string {
  return (document.activeElement?.textContent ?? "").trim();
}

test("WR-10: focus moves to Cancel when a brute force run starts, and back to Run when it is cancelled", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Brute force" }).click();
  for (let i = 0; i < 4; i++) {
    await page.getByRole("button", { name: "More Key length to try" }).click();
  }
  await page.getByRole("button", { name: "Run attack" }).click();
  // Checked at once, before the run can end.
  await expect
    .element(page.getByRole("button", { name: "Cancel attack" }))
    .toBeVisible();
  expect(activeLabel()).toBe("Cancel attack");

  await page.getByRole("button", { name: "Cancel attack" }).click();
  await settle();
  expect(activeLabel()).toBe("Run attack");
});

test("WR-10: focus stays on Run after a quick run finishes", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();
  await settle();
  expect(activeLabel()).toBe("Run attack");
});

test("WR-11: the attack status is one polite live region that announces the finish with the top result", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Run attack" }).click();
  await expect.element(page.getByText(/Finished\./)).toBeVisible();
  const live = document.querySelector(
    'output[aria-live="polite"][data-announce="attack"]',
  );
  expect(live?.textContent ?? "").toContain(
    "Attack finished. 4 candidates shown. Top result: CIPHER.",
  );
});

test("WR-02: the known plaintext length to assume is the learner's value and does not follow the typed key", async () => {
  await renderAt("/ciphers/vigenere");
  await expect.element(page.getByText("Encrypt, step 0 of 374")).toBeVisible();
  await page.getByRole("button", { name: "Known plaintext" }).click();
  const assumed = page.getByLabelText("Key length to assume");
  await expect.element(assumed).toBeVisible();
  await page.getByRole("button", { name: "Less Key length to assume" }).click();
  const chosen = (assumed.element() as HTMLInputElement).value;

  // A nine-letter key is typed. The assumed length keeps the learner's value: it never takes the key's length.
  await userEvent.fill(input("key-input"), "ABCDEFGHI");
  await settle();
  expect((assumed.element() as HTMLInputElement).value).toBe(chosen);
});
