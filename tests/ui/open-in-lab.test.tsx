import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import CaesarPage from "../../app/algorithms/caesar/page";
import LabRoute from "../../app/routes/lab";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { caesarEncrypt } from "../../app/engine/monoalphabetic";
import { CIPHER_PAGES } from "../../app/share/cipherPages";
import { OPEN_IN_LAB_COPY } from "../../app/share/OpenInLab";
import { parseLabHandoff } from "../../app/share/routerState";

// The marker is a recognisable text that must never reach the address, the storage or a request.
const MARKER = "MARKERTEXTCAESAR";

// Shows the router's address and the navigation state, so a test can read what the lab received.
function LocationProbe() {
  const location = useLocation();
  return (
    <pre data-testid="location-probe">
      {JSON.stringify({
        pathname: location.pathname,
        search: location.search,
        hash: location.hash,
        state: location.state,
      })}
    </pre>
  );
}

async function renderApp(path = "/ciphers/caesar") {
  await render(
    <MemoryRouter initialEntries={[path]}>
      <LocationProbe />
      <Routes>
        <Route path="/ciphers/caesar" element={<CaesarPage />} />
        <Route path="/lab" element={<LabRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function probe(): {
  pathname: string;
  search: string;
  hash: string;
  state: { text?: string; page?: string } | null;
} {
  const el = document.querySelector('[data-testid="location-probe"]');
  return JSON.parse(el?.textContent ?? "{}");
}

function textInput(): HTMLTextAreaElement {
  const el = document.getElementById("text-input");
  if (!(el instanceof HTMLTextAreaElement)) {
    throw new Error("the page text field is missing");
  }
  return el;
}

function labTextarea(): HTMLTextAreaElement | null {
  const el = document.getElementById("lab-text");
  return el instanceof HTMLTextAreaElement ? el : null;
}

function openInLabButton(): HTMLButtonElement {
  const button = Array.from(document.querySelectorAll("button")).find(
    (item) => item.textContent === OPEN_IN_LAB_COPY.button,
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error("the Open in the lab button is missing");
  }
  return button;
}

function storedValues(): string[] {
  const values: string[] = [];
  for (const store of [window.localStorage, window.sessionStorage]) {
    for (let i = 0; i < store.length; i++) {
      values.push(store.getItem(store.key(i) ?? "") ?? "");
    }
  }
  return values;
}

const ENCRYPTED_EXAMPLE = caesarEncrypt(
  CAESAR_EXAMPLE.plaintext,
  CAESAR_EXAMPLE.shift,
);

describe("Open in the lab on the Caesar page", () => {
  it("pressing it navigates to /lab with the whole output and the page name in state", async () => {
    await renderApp();
    await page.getByRole("button", { name: "Open in the lab" }).click();
    await expect.poll(() => probe().pathname).toBe("/lab");
    expect(probe().state).toEqual({
      text: ENCRYPTED_EXAMPLE,
      page: CIPHER_PAGES.caesar.name,
    });
  });

  it("the address after the hand-off is /lab with an empty query and an empty fragment", async () => {
    await renderApp();
    await page.getByRole("button", { name: "Open in the lab" }).click();
    await expect.poll(() => probe().pathname).toBe("/lab");
    expect(probe().search).toBe("");
    expect(probe().hash).toBe("");
  });

  it("the lab shows the handed-off text in its input and names the Caesar page", async () => {
    await renderApp();
    await page.getByRole("button", { name: "Open in the lab" }).click();
    await expect.poll(() => labTextarea()?.value ?? "").toBe(ENCRYPTED_EXAMPLE);
    await expect
      .element(page.getByText("Ciphertext from the Caesar cipher page"))
      .toBeVisible();
  });

  it("no storage value holds the text, and the text is not in the address", async () => {
    await renderApp();
    await page.getByRole("button", { name: "Open in the lab" }).click();
    await expect.poll(() => labTextarea()?.value ?? "").toBe(ENCRYPTED_EXAMPLE);
    for (const value of storedValues()) {
      expect(value).not.toContain(ENCRYPTED_EXAMPLE.slice(0, 40));
    }
    expect(window.location.href).not.toContain(ENCRYPTED_EXAMPLE.slice(0, 20));
  });

  it("in Decrypt mode it carries the typed text, the ciphertext as it stands", async () => {
    await renderApp();
    await page.getByRole("button", { name: "Decrypt", exact: true }).click();
    await page.getByLabelText("Ciphertext").fill(MARKER);
    await expect.poll(() => textInput().value).toBe(MARKER);
    openInLabButton().click();
    await expect.poll(() => probe().pathname).toBe("/lab");
    expect(probe().state?.text).toBe(MARKER);
    expect(probe().state?.page).toBe(CIPHER_PAGES.caesar.name);
  });

  it("with empty text the button is disabled and the reason is visible", async () => {
    await renderApp();
    await page.getByLabelText("Plaintext").fill("");
    await expect.poll(() => textInput().value).toBe("");
    await expect.poll(() => openInLabButton().disabled).toBe(true);
    await expect.element(page.getByText(OPEN_IN_LAB_COPY.noText)).toBeVisible();
  });
});

describe("the lab reads the hand-off as untrusted state", () => {
  it("keeps a page name of up to 60 characters", () => {
    expect(parseLabHandoff({ text: "ABC", page: "Caesar cipher" })).toEqual({
      ok: true,
      text: "ABC",
      page: "Caesar cipher",
    });
  });

  it("drops a page name that is not a string, empty or over 60 characters, and keeps the text", () => {
    expect(parseLabHandoff({ text: "ABC", page: 7 })).toEqual({
      ok: true,
      text: "ABC",
    });
    expect(parseLabHandoff({ text: "ABC", page: "" })).toEqual({
      ok: true,
      text: "ABC",
    });
    expect(parseLabHandoff({ text: "ABC", page: "x".repeat(61) })).toEqual({
      ok: true,
      text: "ABC",
    });
  });

  it("refuses a state with no string text", () => {
    expect(parseLabHandoff({ page: "Caesar cipher" })).toEqual({ ok: false });
    expect(parseLabHandoff(null)).toEqual({ ok: false });
  });
});
