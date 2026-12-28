import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page } from "vitest/browser";
import facts from "../../app/algorithms/enigma/facts.json";
import { DoubleStepExample } from "../../app/algorithms/enigma/ui/DoubleStepExample";
import { RotorWindows } from "../../app/algorithms/enigma/ui/RotorWindows";
import { SignalPath } from "../../app/algorithms/enigma/ui/SignalPath";
import { FivePresses } from "../../app/algorithms/enigma/leak/FivePresses";
import {
  enigmaPressKey,
  enigmaStepWindow,
  ROTOR_NOTCHES,
  type EnigmaOrder,
  type EnigmaSettings,
} from "../../app/engine/enigma";
import { ENIGMA_DOUBLE_STEP } from "../../app/algorithms/enigma/examples";

// The check settings of the facts file: rotors I, II, III, window AAA, rings AAA, no plugboard.
const CHECK: EnigmaSettings = {
  order: ["I", "II", "III"],
  window: "AAA",
  rings: "AAA",
  plugPairs: [],
};

// The steps of one press, from the engine, for letter A.
function pressA(settings: EnigmaSettings) {
  return enigmaPressKey(settings, "A");
}

function srItems(): string[] {
  const list = document.querySelector<HTMLOListElement>(
    ".signal-path ol.signal-path__sr",
  );
  if (list === null) throw new Error("no screen reader list");
  return Array.from(list.querySelectorAll("li")).map(
    (item) => item.textContent ?? "",
  );
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

describe("Enigma signal path", () => {
  test("signal: the first press of A gives B, and the screen reader list reads the stages in order", async () => {
    const press = pressA(CHECK);
    expect(press.output).toBe("B");
    await render(
      <SignalPath
        letterIn="A"
        letterOut={press.output}
        steps={press.steps}
        activeIndex={0}
        position={1}
        total={12}
      />,
    );
    expect(srItems().join(" ")).toBe(
      "Letter in, A. Plugboard. Right rotor, forward. Middle rotor, forward. Left rotor, forward. Reflector B. Left rotor, back. Middle rotor, back. Right rotor, back. Plugboard. Letter out, B.",
    );
  });

  test("signal: the step stages are the engine's stages, in the engine's order", () => {
    const press = pressA(CHECK);
    expect(press.steps.map((step) => step.stage)).toEqual([
      "plugboard-in",
      "right-forward",
      "middle-forward",
      "left-forward",
      "reflector",
      "left-back",
      "middle-back",
      "right-back",
      "plugboard-out",
    ]);
  });

  test("signal: the header and the caption read exactly, and the active box has a 2px accent outline", async () => {
    const press = pressA(CHECK);
    await render(
      <SignalPath
        letterIn="A"
        letterOut={press.output}
        steps={press.steps}
        activeIndex={1}
        position={8}
        total={12}
      />,
    );
    expect(bodyText()).toContain("Letter 8 of 12. Right rotor, forward.");
    expect(bodyText()).toContain(
      "One line goes in and comes back out. It passes through the same rotors twice, once forward and once back. The rotors turn before each letter, so the wiring changes with each press.",
    );
    const active = document.querySelector<HTMLElement>(
      ".signal-path__box--active",
    );
    expect(active?.textContent).toContain("Right rotor");
    const style = getComputedStyle(active!);
    expect(style.outlineWidth).toBe("2px");
    expect(style.outlineStyle).toBe("solid");
    expect(style.transitionDuration).toBe("0.2s");
  });

  test("signal: box roles are plaintext in and ciphertext out, key for the plugboard and rotors, and intermediate for the reflector", async () => {
    const press = pressA(CHECK);
    await render(
      <SignalPath
        letterIn="A"
        letterOut={press.output}
        steps={press.steps}
        activeIndex={0}
        position={1}
        total={12}
      />,
    );
    const boxes = Array.from(
      document.querySelectorAll<HTMLElement>(".signal-path__box"),
    );
    expect(boxes.length).toBe(11);
    expect(boxes[0]!.classList.contains("signal-path__box--plain")).toBe(true);
    expect(boxes[10]!.classList.contains("signal-path__box--cipher")).toBe(
      true,
    );
    const plugboard = boxes[1]!;
    expect(plugboard.classList.contains("signal-path__box--key")).toBe(true);
    expect(getComputedStyle(plugboard).borderTopStyle).toBe("dashed");
    expect(boxes[2]!.classList.contains("signal-path__box--key")).toBe(true);
    const reflector = boxes[5]!;
    // The soft hyphen in the long name is a break point only, so the name reads "Reflector B" to a reader.
    expect(reflector.textContent?.replace(/\u00AD/g, "")).toContain(
      "Reflector B",
    );
    expect(reflector.classList.contains("signal-path__box--intermediate")).toBe(
      true,
    );
  });

  test("signal: a phone at 320px has no horizontal page scroll", async () => {
    const press = pressA(CHECK);
    const before = { width: window.innerWidth, height: window.innerHeight };
    try {
      await page.viewport(320, 800);
      await render(
        <SignalPath
          letterIn="A"
          letterOut={press.output}
          steps={press.steps}
          activeIndex={0}
          position={1}
          total={12}
        />,
      );
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    } finally {
      await page.viewport(before.width, before.height);
    }
  });
});

describe("Enigma rotor windows", () => {
  test("windows: three windows named Left, Middle and Right with their letters and the notch marks", async () => {
    const order: EnigmaOrder = ["I", "II", "III"];
    await render(<RotorWindows window="ADU" order={order} />);
    for (const name of ["Left", "Middle", "Right"]) {
      expect(bodyText()).toContain(name);
    }
    // The caption also says notch, so the notch marks are counted on their own elements.
    const marks = Array.from(
      document.querySelectorAll<HTMLElement>(".rotor-windows__notch"),
    );
    expect(marks.length).toBe(3);
    marks.forEach((mark, i) => {
      expect(mark.textContent).toContain("notch");
      expect(mark.textContent).toContain(ROTOR_NOTCHES[order[i]!]);
      expect(mark.querySelector('[aria-hidden="true"]')?.textContent).toBe("▲");
    });
    expect(
      document.querySelector('[role="group"]')?.getAttribute("aria-label"),
    ).toBe("Left window A, middle window D, right window U");
  });

  test("windows: the caption reads exactly and the window letter has no motion", async () => {
    await render(<RotorWindows window="ADU" order={["I", "II", "III"]} />);
    expect(bodyText()).toContain(
      "Before each letter the right rotor steps. The middle rotor steps when the right rotor passes its notch. The left rotor steps when the middle rotor passes its notch. The middle rotor can step twice in a row.",
    );
    const letter = document.querySelector<HTMLElement>(
      ".rotor-windows__letter",
    );
    expect(getComputedStyle(letter!).transitionDuration).toBe("0s");
    expect(getComputedStyle(letter!).fontSize).toBe("20px");
  });
});

describe("Enigma double step example", () => {
  test("double step: the button sets rotors I, II and III, window ADU, message AAA, Encrypt, and the start", async () => {
    const onShow = vi.fn();
    await render(<DoubleStepExample onShow={onShow} />);
    await page.getByRole("button", { name: "Show the double step" }).click();
    expect(onShow).toHaveBeenCalledTimes(1);
    expect(onShow).toHaveBeenCalledWith({
      settings: {
        order: ["I", "II", "III"],
        window: "ADU",
        rings: "AAA",
        plugPairs: [],
      },
      message: "AAA",
      mode: "encrypt",
      position: 0,
    });
  });

  test("double step: the three presses give ADV, AEW and BFX from the engine, with the sentences", async () => {
    await render(<DoubleStepExample onShow={() => {}} />);
    let window = ENIGMA_DOUBLE_STEP.window;
    const windows: string[] = [];
    for (let i = 0; i < 3; i++) {
      window = enigmaStepWindow(window, ENIGMA_DOUBLE_STEP.order);
      windows.push(window);
    }
    expect(windows).toEqual(["ADV", "AEW", "BFX"]);
    expect(bodyText()).toContain("Press 1: ADU to ADV. The right rotor steps.");
    expect(bodyText()).toContain(
      "Press 2: ADV to AEW. The right rotor passes its notch, so the middle rotor steps.",
    );
    expect(bodyText()).toContain(
      "Press 3: AEW to BFX. The middle rotor is at its notch, so it steps again, and the left rotor steps with it. The right rotor also steps.",
    );
    expect(bodyText()).toContain(
      "The middle rotor moved on two presses in a row. A counter would not do that.",
    );
  });
});

describe("Enigma five presses picture", () => {
  test("five presses: the outputs are the committed facts, and the repeat sentence takes its positions from the file", async () => {
    await render(<FivePresses />);
    const outputs = Array.from(
      document.querySelectorAll<HTMLElement>(".five-presses__output"),
    ).map((cell) => cell.textContent?.trim());
    expect(outputs).toEqual(facts.pressFiveA.split(""));
    expect(bodyText()).toContain(
      `None of the outputs is A. In this run the five outputs differ. A repeat is possible in a longer run: with these settings, pressing A gives ${facts.repeatOfA.letter} at press ${facts.repeatOfA.first} and again at press ${facts.repeatOfA.second}.`,
    );
  });

  test("five presses: the limits sentence reads exactly", async () => {
    await render(<FivePresses />);
    expect(bodyText()).toContain(
      "This picture shows one message at one setting. It does not show the rotor order or the start position, and it does not show that the cipher is safe.",
    );
    expect(bodyText()).toContain("Same letter, five presses");
  });

  test("five presses: the check settings are the facts settings (no output is typed in the page)", () => {
    expect(facts.settings.order).toBe("I II III");
    expect(facts.settings.window).toBe("AAA");
    expect(facts.selfMapCount).toBe(0);
    expect(pressA(CHECK).output).toBe(facts.pressFiveA.charAt(0));
  });
});
