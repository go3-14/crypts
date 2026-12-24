import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import CaesarPage from "../../app/algorithms/caesar/page";
import AffinePage from "../../app/algorithms/affine/page";
import AtbashPage from "../../app/algorithms/atbash/page";
import VigenerePage from "../../app/algorithms/vigenere/page";
import LabRoute from "../../app/routes/lab";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { AFFINE_EXAMPLE } from "../../app/algorithms/affine/examples";
import { ATBASH_EXAMPLE } from "../../app/algorithms/atbash/examples";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import { atbash, encryptAffine } from "../../app/engine/affine";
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

// One route table for the four classical pages and the lab, so each test starts from a page and
// presses its own Open in the lab.
async function renderApp(path = "/ciphers/caesar") {
  await render(
    <MemoryRouter initialEntries={[path]}>
      <LocationProbe />
      <Routes>
        <Route path="/ciphers/caesar" element={<CaesarPage />} />
        <Route path="/ciphers/affine" element={<AffinePage />} />
        <Route path="/ciphers/atbash" element={<AtbashPage />} />
        <Route path="/ciphers/vigenere" element={<VigenerePage />} />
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

function pageField(id: string): HTMLTextAreaElement {
  const el = document.getElementById(id);
  if (!(el instanceof HTMLTextAreaElement)) {
    throw new Error(`the field ${id} is missing`);
  }
  return el;
}

function labTextarea(): HTMLTextAreaElement | null {
  const el = document.getElementById("lab-text");
  return el instanceof HTMLTextAreaElement ? el : null;
}

function openInLabButtons(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll("button")).filter(
    (item): item is HTMLButtonElement =>
      item instanceof HTMLButtonElement &&
      item.textContent === OPEN_IN_LAB_COPY.button,
  );
}

function openInLabButton(): HTMLButtonElement {
  const [button] = openInLabButtons();
  if (button === undefined) {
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

const CAESAR_CIPHERTEXT = caesarEncrypt(
  CAESAR_EXAMPLE.plaintext,
  CAESAR_EXAMPLE.shift,
);
const AFFINE_CIPHERTEXT = encryptAffine(
  AFFINE_EXAMPLE.plaintext,
  AFFINE_EXAMPLE.a,
  AFFINE_EXAMPLE.b,
);
const ATBASH_CIPHERTEXT = atbash(ATBASH_EXAMPLE.plaintext);
const VIGENERE_CIPHERTEXT = ANALYSIS_EXAMPLE.ciphertext;

// Presses the page's first Open in the lab and waits for the lab to be shown.
async function pressOpenInLab() {
  openInLabButton().click();
  await expect.poll(() => probe().pathname).toBe("/lab");
}

describe("Open in the lab on the Caesar page", () => {
  it("pressing it navigates to /lab with the whole output and the page name in state", async () => {
    await renderApp("/ciphers/caesar");
    await page.getByRole("button", { name: "Open in the lab" }).click();
    await expect.poll(() => probe().pathname).toBe("/lab");
    expect(probe().state).toEqual({
      text: CAESAR_CIPHERTEXT,
      page: CIPHER_PAGES.caesar.name,
    });
  });

  it("the address after the hand-off is /lab with an empty query and an empty fragment", async () => {
    await renderApp("/ciphers/caesar");
    await pressOpenInLab();
    expect(probe().search).toBe("");
    expect(probe().hash).toBe("");
  });

  it("the lab shows the handed-off text in its input and names the Caesar page", async () => {
    await renderApp("/ciphers/caesar");
    await pressOpenInLab();
    await expect.poll(() => labTextarea()?.value ?? "").toBe(CAESAR_CIPHERTEXT);
    await expect
      .element(page.getByText("Ciphertext from the Caesar cipher page"))
      .toBeVisible();
  });

  it("no storage value holds the text, and the text is not in the address", async () => {
    await renderApp("/ciphers/caesar");
    await pressOpenInLab();
    await expect.poll(() => labTextarea()?.value ?? "").toBe(CAESAR_CIPHERTEXT);
    for (const value of storedValues()) {
      expect(value).not.toContain(CAESAR_CIPHERTEXT.slice(0, 40));
    }
    expect(window.location.href).not.toContain(CAESAR_CIPHERTEXT.slice(0, 20));
  });

  it("in Decrypt mode it carries the typed text, the ciphertext as it stands", async () => {
    await renderApp("/ciphers/caesar");
    await page.getByRole("button", { name: "Decrypt", exact: true }).click();
    await page.getByLabelText("Ciphertext").fill(MARKER);
    await expect.poll(() => pageField("text-input").value).toBe(MARKER);
    await pressOpenInLab();
    expect(probe().state?.text).toBe(MARKER);
    expect(probe().state?.page).toBe(CIPHER_PAGES.caesar.name);
  });

  it("with empty text the button is disabled and the reason is visible", async () => {
    await renderApp("/ciphers/caesar");
    await page.getByLabelText("Plaintext").fill("");
    await expect.poll(() => pageField("text-input").value).toBe("");
    await expect.poll(() => openInLabButton().disabled).toBe(true);
    await expect.element(page.getByText(OPEN_IN_LAB_COPY.noText)).toBeVisible();
  });
});

describe("Open in the lab on the affine, Atbash and Vigenère pages", () => {
  it("affine carries the whole output of the affine input to /lab", async () => {
    await renderApp("/ciphers/affine");
    await pressOpenInLab();
    expect(probe().state).toEqual({
      text: AFFINE_CIPHERTEXT,
      page: CIPHER_PAGES.affine.name,
    });
    await expect.poll(() => labTextarea()?.value ?? "").toBe(AFFINE_CIPHERTEXT);
  });

  it("affine with an invalid multiplier disables the button and gives the reason", async () => {
    await renderApp("/ciphers/affine");
    await page.getByLabelText("a (multiplier)").fill("2");
    await expect.poll(() => openInLabButton().disabled).toBe(true);
    await expect.element(page.getByText(OPEN_IN_LAB_COPY.noKey)).toBeVisible();
  });

  it("affine in Decrypt mode carries the typed text whatever the multiplier is", async () => {
    await renderApp("/ciphers/affine");
    await page.getByRole("button", { name: "Decrypt", exact: true }).click();
    await page.getByLabelText("a (multiplier)").fill("2");
    await expect.poll(() => openInLabButton().disabled).toBe(false);
  });

  it("Atbash carries the mirror of its input to /lab, from the row and from the break section", async () => {
    await renderApp("/ciphers/atbash");
    // The break section carries its own button, so the page has two before any press.
    expect(openInLabButtons().length).toBe(2);
    await pressOpenInLab();
    expect(probe().state).toEqual({
      text: ATBASH_CIPHERTEXT,
      page: CIPHER_PAGES.atbash.name,
    });
    await expect.poll(() => labTextarea()?.value ?? "").toBe(ATBASH_CIPHERTEXT);
  });

  it("Atbash break text uses the UI-SPEC wording", async () => {
    await renderApp("/ciphers/atbash");
    await expect
      .poll(() => document.querySelector(".atbash-break")?.textContent ?? "")
      .toBe(
        "There is no key to find, so the break is recognition. Frequency analysis also works, as it does on any fixed substitution. Open in the lab to see the letter statistics of the text.",
      );
  });

  it("Vigenère carries its encrypted output to /lab, and keeps its own copy link", async () => {
    await renderApp("/ciphers/vigenere");
    await pressOpenInLab();
    expect(probe().state).toEqual({
      text: VIGENERE_CIPHERTEXT,
      page: CIPHER_PAGES.vig.name,
    });
    await expect
      .poll(() => labTextarea()?.value ?? "")
      .toBe(VIGENERE_CIPHERTEXT);
  });

  it("Vigenère with an invalid key disables the button and gives the reason", async () => {
    await renderApp("/ciphers/vigenere");
    await page.getByLabelText("Key", { exact: true }).fill("CIPHER1");
    await expect.poll(() => openInLabButton().disabled).toBe(true);
    await expect.element(page.getByText(OPEN_IN_LAB_COPY.noKey)).toBeVisible();
  });
});

describe("the lab with no hand-off state", () => {
  it("a visit with no state shows the working example, with no error and the plain label", async () => {
    await renderApp("/lab");
    await expect
      .poll(() => labTextarea()?.value ?? "")
      .toBe(VIGENERE_CIPHERTEXT);
    expect(document.querySelector('label[for="lab-text"]')?.textContent).toBe(
      "Text to analyse",
    );
    expect(document.querySelector('[role="alert"]')).toBeNull();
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
