import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { useState } from "react";
import { buildAesEncryptTrace } from "../../../app/algorithms/aes/trace";
import { ByteToggle } from "../../../app/algorithms/aes/ui/ByteToggle";
import { DependencyCard } from "../../../app/algorithms/aes/ui/DependencyCard";
import type { TraceBackOption } from "../../../app/algorithms/aes/dependencies";
import type { Trace } from "../../../app/trace/types";

// FIPS 197 Appendix B, the example the page opens with.
const KEY = Uint8Array.from(
  "2b7e151628aed2a6abf7158809cf4f3c".match(/../g) ?? [],
  (pair) => Number.parseInt(pair, 16),
);
const BLOCK = Uint8Array.from(
  "3243f6a8885a308d313198a2e0370734".match(/../g) ?? [],
  (pair) => Number.parseInt(pair, 16),
);

const TRACE: Trace = buildAesEncryptTrace({
  key: KEY,
  block: BLOCK,
  granularity: "byte",
});
const MIX_STEP = TRACE.find("enc/r3/mix/c2");
const SHIFT_STEP = TRACE.find("enc/r1/shift/b5");

interface HarnessProps {
  index: number;
  initialPin?: number | null;
  initialOption?: TraceBackOption;
  playing?: boolean;
  onEscape?: () => boolean;
  onPin?: (cell: number | null) => void;
}

// A small harness with the real card. It keeps the pin and the trace back option in state, the way
// the page will, and it never changes the step index.
function Harness({
  index,
  initialPin = null,
  initialOption = "one-step",
  playing = false,
  onEscape,
  onPin,
}: HarnessProps) {
  const [pinned, setPinned] = useState<number | null>(initialPin);
  const [option, setOption] = useState<TraceBackOption>(initialOption);
  return (
    <DependencyCard
      trace={TRACE}
      index={index}
      pinnedCell={pinned}
      option={option}
      onPinChange={(cell) => {
        setPinned(cell);
        onPin?.(cell);
      }}
      onOptionChange={setOption}
      onEscape={onEscape}
      playing={playing}
    />
  );
}

function cell(index: number): HTMLElement {
  const found = document.querySelector<HTMLElement>(
    `.dependency__after [data-index="${index}"]`,
  );
  if (found === null) {
    throw new Error(`no after cell ${index}`);
  }
  return found;
}

function requireElement(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (found === null) {
    throw new Error(`no element for ${selector}`);
  }
  return found;
}

function text(selector: string): string {
  return document.querySelector(selector)?.textContent?.trim() ?? "";
}

function optionButton(label: string): HTMLElement {
  const found = Array.from(
    document.querySelectorAll<HTMLElement>(".dependency__choice"),
  ).find((button) => button.textContent?.trim() === label);
  if (found === undefined) {
    throw new Error(`no trace back option ${label}`);
  }
  return found;
}

function visibleCardText(): string {
  return [".dependency__card", ".dependency__count"]
    .map((selector) => text(selector))
    .join(" ");
}

// Pointer input is dispatched straight to the element, so each action hits exactly the byte it names. The
// vitest label locator cannot do this once the source grid repeats the same byte name.
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 20));
}

async function hoverCell(index: number): Promise<void> {
  cell(index).dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
  await settle();
}

async function leaveGrid(): Promise<void> {
  requireElement(".dependency__after").dispatchEvent(
    new PointerEvent("pointerout", {
      bubbles: true,
      relatedTarget: requireElement(".dependency__card"),
    }),
  );
  await settle();
}

async function clickElement(element: HTMLElement): Promise<void> {
  element.click();
  await settle();
}

afterEach(async () => {
  await page.viewport(1280, 900);
});

test("closed: the quiet line shows, and no count or trace back control is shown", async () => {
  await render(<Harness index={MIX_STEP} />);
  expect(text(".dependency__quiet")).toBe(
    "Hover, focus or tap a byte to see where it came from.",
  );
  expect(document.querySelector(".dependency__count")).toBeNull();
  expect(document.querySelector('[aria-label="Trace back to"]')).toBeNull();
});

test("hovering a MixColumns output byte gives its sources and the count of 4 bytes before the step", async () => {
  await render(<Harness index={MIX_STEP} />);
  await hoverCell(9);
  expect(text(".dependency__sentence")).toBe(
    "Byte 9 after MixColumns came from bytes 8, 9, 10 and 11 before it.",
  );
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 4 bytes of the state before this step.",
  );
  const highlighted = document.querySelectorAll(
    '.dependency__source [data-could-affect="true"]',
  );
  expect(highlighted.length).toBe(4);
  expect(document.querySelector(".dependency__badge")).toBeNull();
  expect(document.querySelector('[aria-label="Trace back to"]')).toBeNull();
  await leaveGrid();
  expect(text(".dependency__quiet")).toBe(
    "Hover, focus or tap a byte to see where it came from.",
  );
});

test("a ShiftRows byte names its one source, as the example sentence does", async () => {
  await render(<Harness index={SHIFT_STEP} />);
  await hoverCell(5);
  expect(text(".dependency__sentence")).toBe(
    "Byte 5 after ShiftRows came from byte 9 before it.",
  );
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 1 byte of the state before this step.",
  );
});

test("the first step has no earlier step, so its byte counts as one, itself", async () => {
  await render(<Harness index={0} />);
  await hoverCell(3);
  expect(text(".dependency__sentence")).toBe(
    "Byte 3 is one of the 16 input bytes, so no earlier step feeds it.",
  );
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 1 input byte, itself.",
  );
});

test("a click pins the byte, shows the word pinned, the Escape line and the three trace back options", async () => {
  const pins: (number | null)[] = [];
  await render(
    <Harness index={MIX_STEP} onPin={(value) => pins.push(value)} />,
  );
  await clickElement(cell(9));
  expect(pins).toEqual([9]);
  expect(text(".dependency__badge")).toBe("Pinned");
  expect(text(".dependency__pin")).toContain("Escape clears it.");
  const labels = Array.from(
    document.querySelectorAll<HTMLElement>(".dependency__choice"),
  ).map((button) => button.textContent?.trim());
  expect(labels).toEqual(["One step", "Start of round", "Input"]);
  expect(optionButton("One step").getAttribute("data-pressed")).not.toBeNull();
});

test("the trace back options give the walk's counts, and choosing one does not move the step", async () => {
  await render(<Harness index={MIX_STEP} />);
  await clickElement(cell(9));

  await clickElement(optionButton("Start of round"));
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 4 bytes at the start of this round.",
  );
  await clickElement(optionButton("Input"));
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 16 input bytes.",
  );
  expect(
    document.querySelectorAll('.dependency__source [data-could-affect="true"]')
      .length,
  ).toBe(16);
  await clickElement(optionButton("One step"));
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 4 bytes of the state before this step.",
  );
  // The step did not move: the after grid is still the MixColumns step.
  expect(text(".dependency__after .dependency__caption")).toBe(
    "\u25a1 After MixColumns",
  );
});

test("Escape clears the pin, and the card stays open while the byte still has focus", async () => {
  const pins: (number | null)[] = [];
  await render(
    <Harness index={MIX_STEP} onPin={(value) => pins.push(value)} />,
  );
  await clickElement(cell(9));
  cell(9).focus();
  await userEvent.keyboard("{Escape}");
  expect(pins).toEqual([9, null]);
  expect(document.querySelector(".dependency__badge")).toBeNull();
  expect(text(".dependency__count")).toBe(
    "Could affect this byte: 4 bytes of the state before this step.",
  );
});

test("with nothing pinned, Escape is passed to the page so it can pause playback", async () => {
  const onEscape = vi.fn(() => false);
  await render(<Harness index={MIX_STEP} onEscape={onEscape} />);
  cell(9).focus();
  await userEvent.keyboard("{Escape}");
  expect(onEscape).toHaveBeenCalledTimes(1);
});

test("Enter pins the focused byte, the event is handled inside the grid, and the step does not move", async () => {
  const pins: (number | null)[] = [];
  const defaultPrevented: boolean[] = [];
  const listener = (event: KeyboardEvent) =>
    defaultPrevented.push(event.defaultPrevented);
  window.addEventListener("keydown", listener);
  try {
    await render(
      <Harness index={MIX_STEP} onPin={(value) => pins.push(value)} />,
    );
    cell(9).focus();
    await userEvent.keyboard("{Enter}");
    expect(pins).toEqual([9]);
    expect(text(".dependency__badge")).toBe("Pinned");
    expect(defaultPrevented).toContain(true);
    expect(text(".dependency__after .dependency__caption")).toBe(
      "\u25a1 After MixColumns",
    );
  } finally {
    window.removeEventListener("keydown", listener);
  }
});

test("the card never says affects or changes, in any state", async () => {
  await render(<Harness index={MIX_STEP} />);
  const states: string[] = [];
  states.push(visibleCardText());
  await hoverCell(9);
  states.push(visibleCardText());
  await clickElement(cell(9));
  states.push(visibleCardText());
  for (const label of ["Start of round", "Input", "One step"]) {
    await clickElement(optionButton(label));
    states.push(visibleCardText());
  }
  for (const state of states) {
    expect(state).not.toMatch(/\b(affects|changes)\b/i);
  }
});

test("the card is a polite region, and it stops announcing during playback", async () => {
  await render(<Harness index={MIX_STEP} playing />);
  expect(
    document.querySelector(".dependency__card")?.getAttribute("aria-live"),
  ).toBe("off");
});

test("the card is a polite region when the page is not playing", async () => {
  await render(<Harness index={MIX_STEP} />);
  expect(
    document.querySelector(".dependency__card")?.getAttribute("aria-live"),
  ).toBe("polite");
});

for (const width of [320, 375, 768, 1024, 1280]) {
  test(`no sideways scroll at ${width}px with a pinned byte and the input grid`, async () => {
    await page.viewport(width, 900);
    await render(
      <Harness index={MIX_STEP} initialPin={9} initialOption="input" />,
    );
    const root = document.documentElement;
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
    const card = document.querySelector(".dependency__card");
    const cardBox = card?.getBoundingClientRect();
    expect(cardBox !== undefined && cardBox.right <= root.clientWidth).toBe(
      true,
    );
  });
}

test("the Show each byte toggle reads its step counts from the trace and reports presses", async () => {
  const presses: boolean[] = [];
  function Toggled() {
    const [pressed, setPressed] = useState(false);
    return (
      <ByteToggle
        pressed={pressed}
        onPressedChange={(next) => {
          setPressed(next);
          presses.push(next);
        }}
        operationSteps={41}
        byteSteps={533}
      />
    );
  }
  await render(<Toggled />);
  expect(text(".byte-toggle__help")).toBe(
    "Operation steps: 0 to 40. Byte steps: 0 to 532.",
  );
  const toggle = document.querySelector<HTMLElement>(".byte-toggle__control");
  if (toggle === null) {
    throw new Error("no Show each byte toggle");
  }
  expect(toggle.textContent?.trim()).toBe("Show each byte");
  await clickElement(toggle);
  expect(presses).toEqual([true]);
});
