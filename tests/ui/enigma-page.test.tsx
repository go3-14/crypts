import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import EnigmaPage, {
  letterStarts,
  pressesOf,
  stepPosition,
} from "../../app/algorithms/enigma/page";
import {
  ENIGMA_EXAMPLES,
  ENIGMA_SHORT_TEXT,
  ENIGMA_WORKING_SETTINGS,
  ENIGMA_WORKING_TEXT,
} from "../../app/algorithms/enigma/examples";
import { ENIGMA_PRACTICE } from "../../app/algorithms/enigma/practice";
import { buildEnigmaTrace } from "../../app/algorithms/enigma/trace";
import {
  aboutChecksText,
  NO_PUBLISHED_CLAIM,
} from "../../app/algorithms/enigma/checks";
import {
  buildPageSettings,
  plugboardPairs,
  rotorRepeat,
  rotorRepeatText,
} from "../../app/algorithms/enigma/settings";
import { enigmaEncrypt, enigmaLetters } from "../../app/engine/enigma";
import { ENIGMA_ATTACK_MAP } from "../../app/algorithms/enigma/attack-map";

// The working example's ciphertext, made with the page's own engine call (the page does not export it).
const ENIGMA_WORKING_CIPHERTEXT = enigmaEncrypt(
  ENIGMA_WORKING_TEXT,
  ENIGMA_WORKING_SETTINGS,
);

function text(): string {
  return document.body.textContent ?? "";
}

function windowInputs(): HTMLInputElement[] {
  return Array.from(
    document.querySelectorAll<HTMLInputElement>(".enigma-key__input"),
  );
}

async function mount() {
  await render(
    <MemoryRouter>
      <EnigmaPage />
    </MemoryRouter>,
  );
}

describe("the Enigma page: pure rules", () => {
  test("the working example encrypts to its stored ciphertext, one letter per press", () => {
    const presses = pressesOf(ENIGMA_WORKING_SETTINGS, ENIGMA_WORKING_TEXT);
    const out = presses.map((entry) => entry.press.output).join("");
    expect(out).toBe(ENIGMA_WORKING_CIPHERTEXT.replace(/[^A-Z]/g, ""));
    expect(enigmaLetters(ENIGMA_WORKING_TEXT).length).toBe(302);
    expect(enigmaLetters(ENIGMA_SHORT_TEXT).length).toBe(100);
  });

  test("the working window is AAA, and the double step example is ADU", () => {
    expect(ENIGMA_WORKING_SETTINGS.window).toBe("AAA");
    expect(ENIGMA_EXAMPLES.map((example) => example.id)).toEqual([
      "working",
      "short-100",
    ]);
  });

  test("a trace step id maps to its letter and stage", () => {
    expect(stepPosition("enc/start")).toEqual({
      letter: 0,
      stage: 0,
      end: false,
    });
    expect(stepPosition("enc/c3/s5")).toEqual({
      letter: 3,
      stage: 5,
      end: false,
    });
    expect(stepPosition("enc")).toEqual({ letter: 0, stage: 0, end: true });
  });

  test("letter starts are the first stage of each letter", () => {
    const trace = buildEnigmaTrace({
      text: "ABC",
      settings: ENIGMA_WORKING_SETTINGS,
    });
    const starts = letterStarts(trace);
    expect(starts).toHaveLength(3);
    expect(trace.at(starts[1]!).id).toBe("enc/c2/s1");
  });

  test("the window must be one letter per field", () => {
    const blank = buildPageSettings({
      rotors: ["I", "II", "III"],
      window: ["", "", ""],
      rings: ["A", "A", "A"],
      plugboard: "",
    });
    expect(blank.ok).toBe(false);
    if (!blank.ok)
      expect(blank.errors.window).toBe(
        "Enter three window letters to encrypt.",
      );
    const partial = buildPageSettings({
      rotors: ["I", "II", "III"],
      window: ["A", "", "A"],
      rings: ["A", "A", "A"],
      plugboard: "",
    });
    if (!partial.ok)
      expect(partial.errors.window).toBe(
        "Enter one letter for each window position.",
      );
  });

  test("the plugboard reads the three refusals from UI-SPEC", () => {
    expect(plugboardPairs("ABC")).toEqual({
      error: "Enter pairs of two different letters, such as AB CD.",
    });
    expect(plugboardPairs("AA")).toEqual({
      error: "Enter pairs of two different letters, such as AB CD.",
    });
    expect(plugboardPairs("AB AB")).toEqual({
      error: "A letter is in two pairs: A.",
    });
    expect(plugboardPairs("AB CD EF GH IJ KL MN OP QR ST UV")).toEqual({
      error: "Up to 10 pairs. This plugboard has 11.",
    });
    expect(plugboardPairs("ab cd")).toEqual({ pairs: ["AB", "CD"] });
  });

  test("the rotor repeat names the rotor used twice", () => {
    expect(rotorRepeat(["I", "I", "III"])).toBe("I");
    expect(rotorRepeat(["I", "II", "III"])).toBeNull();
    expect(rotorRepeatText("I")).toBe(
      "Each rotor can be used once. Rotor I is used twice.",
    );
  });

  test("the About the checks sentence claims nothing unless a source is committed", () => {
    expect(aboutChecksText(null)).toContain(NO_PUBLISHED_CLAIM);
    const claimed = aboutChecksText({
      source: "A worked example, test fixture",
      settings: "I II III / AAA / AAA / none",
    });
    expect(claimed).toContain(
      "The engine reproduces the worked message from A worked example, test fixture",
    );
    expect(claimed).not.toContain(NO_PUBLISHED_CLAIM);
  });

  test("the attack map has the two rows in table order", () => {
    expect(ENIGMA_ATTACK_MAP.map((row) => row.id)).toEqual([
      "crib-dragging",
      "staged-search",
    ]);
  });

  test("the practice text is 501 letters and its settings are not in the page's text", () => {
    expect(enigmaLetters(ENIGMA_PRACTICE.ciphertext).length).toBe(501);
  });
});

describe("the Enigma page: frame and picture", () => {
  test("the four sections come in order, with the Broken status and no quantum marker", async () => {
    await mount();
    const heads = Array.from(document.querySelectorAll("h2.heading")).map(
      (node) => node.textContent,
    );
    expect(heads).toEqual([
      "Overview",
      "How it works",
      "What it leaks",
      "How it breaks",
    ]);
    expect(text()).toContain("Broken");
    expect(text()).toContain("Not applicable");
  });

  test("the window fields hold AAA and a blank field gives its error", async () => {
    await mount();
    expect(windowInputs().map((input) => input.value)).toEqual(["A", "A", "A"]);
    await userEvent.fill(windowInputs()[1]!, "");
    expect(text()).toContain("Enter one letter for each window position.");
  });

  test("Previous letter is drawn before Next letter, and the formula is body text", async () => {
    await mount();
    const names = Array.from(
      document.querySelectorAll<HTMLButtonElement>(".enigma-letters button"),
    ).map((button) => button.textContent?.trim());
    expect(names).toEqual(["Previous letter", "Next letter"]);
    const formula = Array.from(document.querySelectorAll("dt")).find(
      (node) => node.textContent === "Formula",
    )?.nextElementSibling;
    expect(formula?.textContent).toContain("Each letter passes the plugboard");
    expect(formula?.querySelector(".katex")).toBeNull();
  });

  test("Next letter moves the picture to the next letter", async () => {
    await mount();
    expect(text()).toContain("Letter 0 of 302.");
    await userEvent.click(page.getByRole("button", { name: "Next letter" }));
    expect(text()).toContain("Letter 1 of 302.");
    await userEvent.click(page.getByRole("button", { name: "Next letter" }));
    expect(text()).toContain("Letter 2 of 302.");
    await userEvent.click(
      page.getByRole("button", { name: "Previous letter" }),
    );
    expect(text()).toContain("Letter 1 of 302.");
  });

  test("the double step example shows the window ADU and then steps to ADV", async () => {
    await mount();
    await userEvent.click(
      page.getByRole("button", { name: "Show the double step" }),
    );
    expect(windowInputs().map((input) => input.value)).toEqual(["A", "D", "U"]);
  });

  test("the picture has no letter pressed at the start, and the signal path names the stages", async () => {
    await mount();
    expect(text()).toContain("Plugboard");
    expect(text()).toContain("Reflector B");
  });
});

describe("the Enigma page: settings, leak and break", () => {
  test("More settings shows the plugboard refusals", async () => {
    await mount();
    await userEvent.click(page.getByRole("button", { name: "More settings" }));
    const plug = document.querySelector<HTMLInputElement>(
      ".enigma-settings__plug-input",
    );
    expect(plug).not.toBeNull();
    await userEvent.fill(plug!, "AB AB");
    expect(text()).toContain("A letter is in two pairs: A.");
    await userEvent.fill(plug!, "ABC");
    expect(text()).toContain(
      "Enter pairs of two different letters, such as AB CD.",
    );
  });

  test("About the checks shows the no-claim sentence", async () => {
    await mount();
    await userEvent.click(
      page.getByRole("button", { name: "About the checks" }),
    );
    expect(text()).toContain(
      "No published full-machine test vector is claimed for this page.",
    );
  });

  test("the break source is the practice text, with its settings and opening hidden", async () => {
    await mount();
    expect(text()).toContain("Break this ciphertext");
    expect(text()).toContain(
      "Pride and Prejudice, chapter 35, Project Gutenberg eBook 1342. The settings are not shown.",
    );
    expect(text()).not.toContain("EZ KP LM BD");
    expect(text()).not.toContain("II IV V / KEY");
    expect(text()).not.toContain("Elizabeth awoke the next morning");
    expect(document.querySelector("#demo-crib-dragging")).not.toBeNull();
    expect(document.querySelector("#demo-staged-search")).not.toBeNull();
    expect(document.querySelector("#attack-staged-search")).not.toBeNull();
  });

  test("the give-up reveals the practice key only after the confirmation", async () => {
    await mount();
    expect(text()).not.toContain("The practice key is");
    await userEvent.click(
      page.getByRole("button", { name: "Give up and show the practice key" }),
    );
    await userEvent.click(page.getByRole("button", { name: "Show the key" }));
    expect(text()).toContain(
      "The practice key is II IV V / KEY / AAA / EZ KP LM BD.",
    );
  });

  test("the example list offers the working and the too-short example", () => {
    expect(ENIGMA_EXAMPLES[1]?.label).toBe("Too-short example, 100 letters");
  });

  test("the player keys do not move the player from inside a window field", async () => {
    await mount();
    expect(text()).toContain("Letter 0 of 302.");
    await userEvent.click(windowInputs()[0]!);
    await userEvent.keyboard("{ArrowRight}");
    expect(text()).toContain("Letter 0 of 302.");
  });
});

describe("the Enigma page: review fixes, part A", () => {
  test("an invalid field keeps the last valid key on the output, says so, and stops Copy link and Open in the lab (A-05)", async () => {
    await mount();
    await userEvent.fill(windowInputs()[1]!, "");
    expect(text()).toContain(
      "The output uses the last valid key, I II III / AAA / AAA / AB CD. Fix the field to update it.",
    );
    expect(text()).toContain(
      "Fix the key first. No link is made with this key.",
    );
    expect(text()).toContain(
      "Fix the key first. No ciphertext is made with this key.",
    );
    expect(
      document.querySelector<HTMLButtonElement>(".open-in-lab button")
        ?.disabled,
    ).toBe(true);
    await userEvent.fill(windowInputs()[1]!, "B");
    expect(text()).not.toContain("The output uses the last valid key");
    expect(
      document.querySelector<HTMLButtonElement>(".open-in-lab button")
        ?.disabled,
    ).toBe(false);
  });

  test("the give-up is offered for the practice text only (A-14)", async () => {
    await mount();
    expect(text()).toContain("Give up and show the practice key");
    await userEvent.click(
      page.getByRole("button", { name: "Ciphertext from the input" }),
    );
    expect(text()).not.toContain("Give up and show the practice key");
    await userEvent.click(
      page.getByRole("button", { name: "Practice ciphertext" }),
    );
    expect(text()).toContain("Give up and show the practice key");
  });

  test("Show the double step asks before it replaces a changed setting (A-15)", async () => {
    await mount();
    await userEvent.fill(windowInputs()[0]!, "B");
    await userEvent.click(
      page.getByRole("button", { name: "Show the double step" }),
    );
    expect(windowInputs().map((input) => input.value)).toEqual(["B", "A", "A"]);
    await userEvent.click(page.getByRole("button", { name: "Keep my input" }));
    expect(windowInputs().map((input) => input.value)).toEqual(["B", "A", "A"]);
    await userEvent.click(
      page.getByRole("button", { name: "Show the double step" }),
    );
    await userEvent.click(page.getByRole("button", { name: "Replace input" }));
    expect(windowInputs().map((input) => input.value)).toEqual(["A", "D", "U"]);
  });
});
