import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import RailFencePage from "../../app/algorithms/rail-fence/page";
import {
  RAIL_EXAMPLE,
  RAIL_EXAMPLES,
  RAIL_TOO_SHORT_TEXT,
} from "../../app/algorithms/rail-fence/examples";
import { RAIL_PRACTICE } from "../../app/algorithms/rail-fence/practice";
import { buildRailPayload } from "../../app/algorithms/rail-fence/share";
import { RAIL_FENCE_ATTACK_MAP } from "../../app/algorithms/rail-fence/attack-map";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import { lettersOf } from "../../app/engine/vigenere";
import { railEncrypt } from "../../app/engine/railfence";

const WORKED_CIPHER = "WECRLTEERDSOEEFEAOCAIVDEN";
const REVEAL = "The practice key is 4 rails.";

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

function railsInput(): HTMLInputElement {
  const found = document.querySelector<HTMLInputElement>(".rail-key__input");
  if (found === null) throw new Error("the rail count field is not mounted");
  return found;
}

function zigzagRows(): number {
  return document.querySelectorAll(".rail-zigzag th[scope='row']").length;
}

describe("the rail fence page", () => {
  test("renders the four sections in order, with the broken status", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(headings()).toEqual([
      "Overview",
      "How it works",
      "What it leaks",
      "How it breaks",
    ]);
    expect(text()).toContain("Broken");
  });

  test("the working example with 3 rails gives WECRLTEERDSOEEFEAOCAIVDEN", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(zigzagRows()).toBe(3);
    expect(text()).toContain(WORKED_CIPHER);
    expect(railEncrypt("WEAREDISCOVEREDFLEEATONCE", 3)).toBe(WORKED_CIPHER);
  });

  test("the worked ciphertext is computed by the engine, not typed (B-13)", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    const line =
      document.querySelector(".rail-page__working")?.textContent ?? "";
    expect(line).toContain(
      `encrypts to ${railEncrypt(RAIL_EXAMPLE.plaintext, RAIL_EXAMPLE.rails)}.`,
    );
  });

  test("decrypt mode has no zigzag and no step player, only the decrypted text (B-08)", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    const decrypt = Array.from(document.querySelectorAll("button")).find(
      (button) => button.textContent?.trim() === "Decrypt",
    );
    if (decrypt === undefined) throw new Error("no Decrypt toggle");
    decrypt.click();
    await vi.waitFor(() => {
      expect(text()).toContain("Decrypted text: ");
    });
    expect(zigzagRows()).toBe(0);
    expect(document.querySelector(".rail-zigzag")).toBeNull();
    expect(document.querySelector(".player-layout")).toBeNull();
    expect(text()).not.toContain("Encrypt, step");
  });

  test("the limit note counts letters: 401 letters trigger it, 400 do not (B-07)", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    const field = document.querySelector<HTMLTextAreaElement>("#text-input");
    if (field === null) throw new Error("no text field");
    await userEvent.fill(field, "AB".repeat(200));
    expect(text()).not.toContain("are shown in the step player");
    await userEvent.fill(field, "A".repeat(401));
    expect(text()).toContain(
      "Only the first 400 letters are shown in the step player.",
    );
  });

  test("a rail count of 1 shows the range copy and keeps the zigzag at 3 rails", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    await page.elementLocator(railsInput()).fill("1");
    await expect
      .poll(() => text().includes("Enter a whole number from 2 to 10."))
      .toBe(true);
    expect(railsInput().value).toBe("1");
    expect(zigzagRows()).toBe(3);
  });

  test("a rail count of 11 shows the same range copy", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    await page.elementLocator(railsInput()).fill("11");
    await expect
      .poll(() => text().includes("Enter a whole number from 2 to 10."))
      .toBe(true);
  });

  test("the practice count is absent until the give-up is confirmed, and that is the only reveal button", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(text()).not.toContain(REVEAL);
    expect(text()).not.toContain("practice key is");
    const revealButtons = Array.from(
      document.querySelectorAll("button"),
    ).filter((button) => (button.textContent ?? "").includes("practice key"));
    expect(revealButtons).toHaveLength(1);
    await page
      .getByRole("button", { name: "Give up and show the practice key" })
      .click();
    await page.getByRole("button", { name: "Show the key" }).click();
    await expect.poll(() => text().includes(REVEAL)).toBe(true);
  });

  test("the working example says it is a textbook example, not a book passage, with no Not applicable", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(text()).toContain(
      "A standard textbook example, not a passage from a book.",
    );
    // "Not applicable" stays only in the quantum marker fact. The source line never carries it.
    expect(text()).not.toContain("Retrieved Not applicable");
    expect(text()).not.toContain("Not a book passage");
  });

  test("the formula is words in the facts list, not KaTeX", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    const overview = document.getElementById("overview");
    expect(overview?.textContent).toContain(
      "Write the letters down the rails in a zigzag. Read the rails one after another.",
    );
    expect(overview?.querySelector(".katex")).toBeNull();
  });

  test("the step player shows no tape, and the zigzag is the picture", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(document.querySelector("#how-it-works .rail-zigzag")).not.toBeNull();
    expect(document.querySelector("#how-it-works .tape")).toBeNull();
  });

  test("the practice ciphertext and its source line are on the page", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(text()).toContain(RAIL_PRACTICE.ciphertext);
    expect(text()).toContain(
      "Pride and Prejudice, chapter 3, Project Gutenberg eBook 1342. The rail count is not shown.",
    );
  });

  test("the attack map row carries the brute force anchor and the live container", async () => {
    await render(
      <MemoryRouter initialEntries={["/ciphers/rail-fence"]}>
        <RailFencePage />
      </MemoryRouter>,
    );
    expect(RAIL_FENCE_ATTACK_MAP.map((row) => row.id)).toEqual([
      "brute-force-rails",
    ]);
    expect(document.getElementById("attack-brute-force-rails")).not.toBeNull();
    expect(document.getElementById("demo-brute-force-rails")).not.toBeNull();
  });
});

describe("rail fence examples and share", () => {
  test("the too-short example is the first 30 letters of the Caesar opening", () => {
    const short = RAIL_EXAMPLES.find((item) => item.id === "too-short");
    expect(short?.label).toBe("Too-short example, 30 letters");
    expect(short?.plaintext).toBe(RAIL_TOO_SHORT_TEXT);
    expect(lettersOf(RAIL_TOO_SHORT_TEXT)).toBe(
      lettersOf(CAESAR_EXAMPLE.plaintext).slice(0, 30),
    );
    expect(lettersOf(RAIL_TOO_SHORT_TEXT)).toHaveLength(30);
    expect(short?.source?.note).toContain("Chapter 1");
  });

  test("a share link carries the rail count and never the practice count", () => {
    const payload = buildRailPayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: "WEAREDISCOVEREDFLEEATONCE",
      rails: 3,
      sectionId: null,
    });
    expect(payload.k).toBe("3");
    expect(payload.a).toBe("rail");
    expect(Object.keys(payload)).not.toContain("hiddenRails");
    expect(JSON.stringify(payload)).not.toContain(
      `"k":"${RAIL_PRACTICE.hiddenRails}"`,
    );
  });
});
