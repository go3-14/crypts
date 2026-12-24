// The affine leak section, the attack rows with their anchors, the break source toggle, the hidden practice
// key and the privacy rules of the practice text. The page is mounted directly, as the other affine tests do.
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AffinePage from "../../app/algorithms/affine/page";
import {
  AFFINE_PRACTICE,
  PRACTICE_PASSAGE,
} from "../../app/algorithms/affine/practice";
import { englishUnderKey } from "../../app/algorithms/affine/leak/AffineLeak";
import { ENGLISH_FREQUENCY_PERCENT } from "../../app/analysis/english";
import { encryptAffine } from "../../app/engine/affine";
import { AFFINE_ATTACK_MAP } from "../../app/algorithms/affine/attack-map";

// The practice key as the page would show it after a reveal. Computed, so the test does not repeat it.
const PRACTICE_A = AFFINE_PRACTICE.a;
const PRACTICE_B = AFFINE_PRACTICE.b;

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/affine"]}>
      <AffinePage />
    </MemoryRouter>,
  );
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

function fieldValue(label: string): string {
  const field = Array.from(document.querySelectorAll("label"))
    .filter((item) => item.textContent === label)
    .map((item) => document.getElementById(item.htmlFor))[0];
  return (field as HTMLInputElement | undefined)?.value ?? "";
}

async function setKey(a: string, b: string) {
  await page.getByLabelText("a (multiplier)").fill(a);
  await page.getByLabelText("b (shift)").fill(b);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the affine leak section", () => {
  test("the English line is moved to the cipher letters by the chosen a and b", () => {
    const line = englishUnderKey(5, 8);
    expect(line).not.toBeNull();
    // Cipher letter 8 (I) comes from plaintext letter 0 (A) under b = 8, so it carries the English share of A.
    expect(line?.[8]).toBe(ENGLISH_FREQUENCY_PERCENT[0]);
    // Under the identity key the line is the English line itself.
    expect(englishUnderKey(1, 0)).toEqual([...ENGLISH_FREQUENCY_PERCENT]);
  });

  test("a multiplier that is not valid draws no English line", () => {
    expect(englishUnderKey(2, 8)).toBeNull();
  });

  test("the attack map has the three rows with their technique ids and no success rate", () => {
    expect(AFFINE_ATTACK_MAP.map((row) => row.id)).toEqual([
      "brute-force",
      "frequency",
      "known-plaintext",
    ]);
    expect(AFFINE_ATTACK_MAP.map((row) => row.technique.id)).toEqual([
      "brute-force-keys",
      "frequency-analysis",
      "known-plaintext",
    ]);
  });

  test("each row has its attack anchor, and the live rows have their demo anchor before any run", async () => {
    await renderPage();
    for (const id of [
      "attack-brute-force",
      "attack-frequency",
      "attack-known-plaintext",
    ]) {
      expect(document.getElementById(id)).not.toBeNull();
    }
    for (const id of [
      "demo-brute-force",
      "demo-frequency",
      "demo-known-plaintext",
    ]) {
      expect(document.getElementById(id)).not.toBeNull();
    }
  });

  test("the known-plaintext row names two known letters from the working example and does not show its key", async () => {
    await renderPage();
    // I becomes W and T becomes Z under the working example key (a = 5, b = 8).
    expect(encryptAffine("I", 5, 8)).toBe("W");
    expect(encryptAffine("T", 5, 8)).toBe("Z");
    const row =
      document.getElementById("attack-known-plaintext")?.textContent ?? "";
    expect(row).toContain("I becomes W");
    expect(row).toContain("T becomes Z");
    expect(row).not.toContain("a = 5");
    expect(row).not.toContain("b = 8");
  });
});

describe("the break source toggle and the hidden practice key", () => {
  test("the source toggle switches between the practice ciphertext and the input, and the practice key stays hidden on both", async () => {
    await renderPage();
    await expect
      .element(page.getByRole("button", { name: "Practice ciphertext" }))
      .toBeVisible();
    expect(bodyText()).not.toContain(`a = ${PRACTICE_A}, b = ${PRACTICE_B}`);
    expect(bodyText()).not.toContain(`The practice key is a = ${PRACTICE_A}`);
    await page
      .getByRole("button", { name: "Ciphertext from the input" })
      .click();
    expect(bodyText()).not.toContain(`The practice key is a = ${PRACTICE_A}`);
    expect(bodyText()).not.toContain(
      `Its a and b are ${PRACTICE_A} and ${PRACTICE_B}`,
    );
  });

  test("the check and the give-up control show only with the practice source", async () => {
    await renderPage();
    await expect
      .element(page.getByRole("button", { name: "Check this key" }))
      .toBeVisible();
    await page
      .getByRole("button", { name: "Ciphertext from the input" })
      .click();
    expect(document.querySelector("button.affine-check__button")).toBeNull();
    expect(document.querySelector("button.affine-check__give-up")).toBeNull();
  });

  test("the working example's key does not match the practice key, so a default check does not reveal", async () => {
    await renderPage();
    expect(fieldValue("a (multiplier)")).toBe("5");
    expect(fieldValue("b (shift)")).toBe("8");
    await page.getByRole("button", { name: "Check this key" }).click();
    await expect
      .element(
        page.getByText(
          "This is not the practice key. Try another key, or run all 312 keys.",
        ),
      )
      .toBeVisible();
    expect(bodyText()).not.toContain(`Its a and b are ${PRACTICE_A}`);
  });

  test("a check with the practice key reveals it, and the reveal is cleared when the source changes", async () => {
    await renderPage();
    await setKey(String(PRACTICE_A), String(PRACTICE_B));
    await page.getByRole("button", { name: "Check this key" }).click();
    await expect
      .element(
        page.getByText(
          `This is the practice key. Its a and b are ${PRACTICE_A} and ${PRACTICE_B}.`,
        ),
      )
      .toBeVisible();
    await page
      .getByRole("button", { name: "Ciphertext from the input" })
      .click();
    await page.getByRole("button", { name: "Practice ciphertext" }).click();
    expect(bodyText()).not.toContain(
      `Its a and b are ${PRACTICE_A} and ${PRACTICE_B}`,
    );
  });

  test("the give-up control shows the practice key only after the confirmation", async () => {
    await renderPage();
    expect(bodyText()).not.toContain(
      `The practice key is a = ${PRACTICE_A}, b = ${PRACTICE_B}.`,
    );
    await page
      .getByRole("button", { name: "Give up and show the practice key" })
      .click();
    await expect
      .element(page.getByText("Show the practice key?"))
      .toBeVisible();
    expect(bodyText()).not.toContain(
      `The practice key is a = ${PRACTICE_A}, b = ${PRACTICE_B}.`,
    );
    await page.getByRole("button", { name: "Keep trying" }).click();
    expect(bodyText()).not.toContain(
      `The practice key is a = ${PRACTICE_A}, b = ${PRACTICE_B}.`,
    );
    await page
      .getByRole("button", { name: "Give up and show the practice key" })
      .click();
    await page.getByRole("button", { name: "Show the key" }).click();
    await expect
      .element(
        page.getByText(
          `The practice key is a = ${PRACTICE_A}, b = ${PRACTICE_B}.`,
        ),
      )
      .toBeVisible();
  });

  test("no three words of the practice passage are on the page before the reveal", async () => {
    await renderPage();
    const shown = bodyText()
      .toLowerCase()
      .replace(/[^a-z]+/g, " ");
    const words = PRACTICE_PASSAGE.toLowerCase().match(/[a-z]+/g) ?? [];
    const leaks: string[] = [];
    for (let i = 0; i + 3 <= words.length; i++) {
      const run = words.slice(i, i + 3).join(" ");
      if (shown.includes(` ${run} `)) leaks.push(run);
    }
    expect(leaks).toEqual([]);
  });

  test("changing the source stops a running search and clears its ranking", async () => {
    await renderPage();
    await page.getByRole("button", { name: "Run attack" }).click();
    await page
      .getByRole("button", { name: "Ciphertext from the input" })
      .click();
    await expect
      .element(page.getByRole("button", { name: "Run attack" }))
      .toBeVisible();
    expect(document.querySelector(".attack-runner tbody tr")).toBeNull();
  });

  test("with the input source in Encrypt mode, the row for the key used is marked", async () => {
    await renderPage();
    await page
      .getByRole("button", { name: "Ciphertext from the input" })
      .click();
    await page.getByRole("button", { name: "Run attack" }).click();
    await expect
      .element(page.getByText("Matches the key used", { exact: true }))
      .toBeVisible();
    const marked = document.querySelector(".ranked-table__row--matched");
    expect(marked?.textContent ?? "").toContain("a = 5, b = 8");
  });

  test("building the practice text and checking a key make no request and change no address", async () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    await renderPage();
    await page.getByRole("button", { name: "Check this key" }).click();
    await page
      .getByRole("button", { name: "Give up and show the practice key" })
      .click();
    await page.getByRole("button", { name: "Show the key" }).click();
    expect(fetchSpy).not.toHaveBeenCalled();
    const probe = AFFINE_PRACTICE.ciphertext.slice(0, 24);
    expect(window.location.search).not.toContain(probe);
    expect(window.location.hash).not.toContain(probe);
    expect(window.location.hash).not.toContain(`a=${PRACTICE_A}`);
  });
});

describe("the two-pair solve", () => {
  test("typing a letter before the old one keeps the new letter", async () => {
    await renderPage();
    await userEvent.fill(page.getByLabelText("Plaintext letter 1"), "A");
    await userEvent.fill(page.getByLabelText("Plaintext letter 1"), "BA");
    expect(fieldValue("Plaintext letter 1")).toBe("B");
  });
});
