import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import PlayfairPage from "../../app/algorithms/playfair/page";
import {
  PLAYFAIR_EXAMPLE,
  PLAYFAIR_EXAMPLES,
  PLAYFAIR_KEYWORD,
  PLAYFAIR_WORKING_TEXT,
  PLAYFAIR_TOO_SHORT_EXAMPLE,
} from "../../app/algorithms/playfair/examples";
import { PLAYFAIR_PRACTICE } from "../../app/algorithms/playfair/practice";
import { PLAYFAIR_ATTACK_MAP } from "../../app/algorithms/playfair/attack-map";
import { buildPlayfairTrace } from "../../app/algorithms/playfair/trace";
import { playfairRuleKind } from "../../app/algorithms/playfair/ui/PlayfairSquare";
import { playfairSquare, playfairPrepare } from "../../app/engine/playfair";
import { PLAYFAIR_ATTACK_KEY } from "../../app/algorithms/playfair/ui/breaks/SquareSearchPanel";

// The page's own worker is not started in these tests: the search is covered by playfair-breaks.test.tsx.
class IdleWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  postMessage() {}
  terminate() {}
}
vi.stubGlobal("Worker", IdleWorker);

const BRIGHTEN = "BRIGHTEN";
const REVEAL = "The practice key is BRIGHTEN.";

afterEach(async () => {
  await page.viewport(1280, 900);
});

function text(): string {
  return document.body.textContent ?? "";
}

function headings(): string[] {
  return Array.from(document.querySelectorAll("section h2")).map(
    (heading) => heading.textContent ?? "",
  );
}

function keywordField(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(
    ".playfair-key__input",
  );
  if (input === null) throw new Error("the keyword field is not mounted");
  return input;
}

function textField(): HTMLTextAreaElement {
  const field = document.querySelector<HTMLTextAreaElement>("#text-input");
  if (field === null) throw new Error("the text field is not mounted");
  return field;
}

function giveUpButton(): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) =>
      candidate.textContent?.trim() === "Give up and show the practice key",
  );
  if (found === undefined) throw new Error("no give-up button");
  return found;
}

function squareCell(label: string): Element | null {
  return document.querySelector(`[aria-label="${label}"]`);
}

describe("the Playfair page frame", () => {
  test("renders the four sections in order, with the broken status and no quantum marker", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    expect(headings()).toEqual([
      "Overview",
      "How it works",
      "What it leaks",
      "How it breaks",
    ]);
    expect(text()).toContain("Broken");
    expect(text()).toContain("Not applicable");
  });

  test("draws the keyword square for PLAYFAIR, with J left out", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    const square = playfairSquare(PLAYFAIR_KEYWORD);
    expect(square.slice(0, 10).join("")).toBe("PLAYFIRBCD");
    expect(squareCell("row 1, column 1, letter P, key")).not.toBeNull();
    expect(squareCell("row 2, column 1, letter I, key")).not.toBeNull();
    expect(squareCell("row 2, column 2, letter R, key")).not.toBeNull();
  });

  test("shows 'Use letters only.' for a bad keyword and keeps the last valid output", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    await userEvent.fill(keywordField(), "PLAY1");
    expect(text()).toContain("Use letters only.");
    expect(squareCell("row 1, column 1, letter P, key")).not.toBeNull();
    expect(text()).not.toContain(BRIGHTEN);
  });

  test("a keyword with spaces is valid: the spaces are dropped and no message shows (B-03)", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    await userEvent.fill(keywordField(), "PLAY FAIR");
    expect(text()).not.toContain("Use letters only.");
    expect(keywordField().getAttribute("aria-invalid")).toBeNull();
    expect(squareCell("row 1, column 1, letter P, key")).not.toBeNull();
    expect(squareCell("row 1, column 2, letter L, key")).not.toBeNull();
  });

  test("Decrypt has no step player, so it shows no step limit note and decrypts the whole text (B-14)", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    await userEvent.fill(textField(), "AB".repeat(201));
    expect(text()).toContain("Only the first 400 characters are shown");
    const decryptToggle = Array.from(document.querySelectorAll("button")).find(
      (candidate) => candidate.textContent?.trim() === "Decrypt",
    );
    if (decryptToggle === undefined) throw new Error("no Decrypt toggle");
    decryptToggle.click();
    await vi.waitFor(() => {
      expect(text()).toContain("Decrypted text: ");
    });
    expect(text()).not.toContain("Only the first 400 characters are shown");
    const output =
      document.querySelector(".playfair-page__output")?.textContent ?? "";
    expect(output.replace("Decrypted text: ", "").length).toBe(402);
  });

  test("the first pair of the working example names its rule in the trace", () => {
    const trace = buildPlayfairTrace({
      text: PLAYFAIR_WORKING_TEXT,
      keyword: PLAYFAIR_KEYWORD,
    });
    const square = playfairSquare(PLAYFAIR_KEYWORD);
    const first = playfairPrepare(PLAYFAIR_WORKING_TEXT)[0] ?? "";
    const kind = playfairRuleKind(square, first);
    const word = {
      row: "same row",
      column: "same column",
      rectangle: "rectangle",
    }[kind];
    const step = trace.at(trace.find("enc/p1"));
    expect(step.note).toContain(`${first} is ${word}.`);
  });

  test("offers the too-short example of 100 letters from the working example, as plaintext", () => {
    expect(PLAYFAIR_EXAMPLES.map((example) => example.label)).toEqual([
      PLAYFAIR_EXAMPLE.label,
      "Too-short example, 100 letters",
    ]);
    expect(
      PLAYFAIR_WORKING_TEXT.startsWith(PLAYFAIR_TOO_SHORT_EXAMPLE.plaintext),
    ).toBe(true);
  });
});

describe("the Playfair break section", () => {
  test("the practice keyword is absent from the page until a confirmed give-up", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    expect(text()).toContain("How it breaks");
    expect(text()).toContain(
      "Pride and Prejudice, chapter 43, Project Gutenberg eBook 1342. The keyword is not shown.",
    );
    expect(text()).not.toContain(BRIGHTEN);
    expect(text()).not.toContain(REVEAL);
    giveUpButton().click();
    await vi.waitFor(() => expect(text()).toContain("Show the practice key?"));
    expect(text()).not.toContain(REVEAL);
    const showKey = Array.from(document.querySelectorAll("button")).find(
      (candidate) => candidate.textContent?.trim() === "Show the key",
    );
    expect(showKey).toBeDefined();
    showKey?.click();
    await vi.waitFor(() => expect(text()).toContain(REVEAL));
  });

  test("the attack map rows and their anchors are on the page", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    expect(PLAYFAIR_ATTACK_MAP.map((row) => row.id)).toEqual([
      "quadgram-anneal",
      "pair-scoring",
    ]);
    expect(document.getElementById("attack-quadgram-anneal")).not.toBeNull();
    expect(document.getElementById("attack-pair-scoring")).not.toBeNull();
    expect(document.getElementById("demo-quadgram-anneal")).not.toBeNull();
    expect(document.getElementById("demo-pair-scoring")).not.toBeNull();
    expect(PLAYFAIR_ATTACK_KEY.quadgram).toBe("playfair/quadgram-anneal");
  });

  test("the practice ciphertext is 603 letters of the chapter, and the working text never reads it", () => {
    expect(PLAYFAIR_PRACTICE.letters).toBe(603);
    expect(PLAYFAIR_WORKING_TEXT).not.toContain("Pemberley");
  });
});

describe("the Playfair page on a phone", () => {
  test("the square and the page fit 320 pixels without a horizontal scroll", async () => {
    await page.viewport(320, 900);
    await render(
      <MemoryRouter initialEntries={["/ciphers/playfair"]}>
        <PlayfairPage />
      </MemoryRouter>,
    );
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});
