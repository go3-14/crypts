import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import type { ReactNode } from "react";
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { Avalanche } from "../../../app/algorithms/aes/ui/Avalanche";

// The published FIPS 197 vectors: Appendix B for AES-128, and Appendix C.2 for AES-192.
function fromHex(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return bytes;
}

const B_KEY = fromHex("2b7e151628aed2a6abf7158809cf4f3c");
const B_BLOCK = fromHex("3243f6a8885a308d313198a2e0370734");
const C2_KEY = fromHex("000102030405060708090a0b0c0d0e0f1011121314151617");
const C_BLOCK = fromHex("00112233445566778899aabbccddeeff");

// The widths the UI spec names, and the page gutter the layout keeps on each side.
const WIDTHS = [320, 375, 768, 1024, 1280];
const GUTTER = 16;

function bodyText(): string {
  return document.body.textContent ?? "";
}

// Waits until the page shows the text, since the view updates after each interaction.
async function expectText(text: string): Promise<void> {
  await vi.waitFor(() => {
    expect(bodyText()).toContain(text);
  });
}

function button(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent === label,
  );
  if (found === undefined) {
    throw new Error(`no button named ${label}`);
  }
  return found;
}

function bitInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(
    'input[aria-label="Bit"]',
  );
  if (input === null) {
    throw new Error("no Bit number field");
  }
  return input;
}

// The text of the range line the Bit field points at. Its id comes from useId, so it is looked up
// by id and never built into a selector.
function rangeText(): string {
  const id = bitInput().getAttribute("aria-describedby") ?? "";
  return document.getElementById(id)?.textContent ?? "";
}

function statusText(): string {
  return document.querySelector('[role="status"]')?.textContent ?? "";
}

function element<T extends Element = HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (found === null) {
    throw new Error(`no element for ${selector}`);
  }
  return found;
}

// The enlarged grid's 128 bit cells in bit order.
function enlargedCells(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      ".avalanche__enlarged .bits-view__cell",
    ),
  );
}

// Lets the browser apply a viewport change and lay the page out again.
async function settle(): Promise<void> {
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve());
    });
  });
}

// The panel sits inside the page gutter, as it does on the site.
function withGutter(child: ReactNode) {
  return (
    <div style={{ padding: GUTTER, boxSizing: "border-box" }}>{child}</div>
  );
}

test("the default flip is input bit 0 and changes one bit at round 0", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await expectText("Round 0 changes 1 bit");
  expect(bodyText()).not.toContain("Round 0 changes 0 bits");
  expect(bodyText()).toContain(
    "Round 0 changes exactly one bit: the flipped bit, because round 0 is only an XOR.",
  );
  expect(bitInput().value).toBe("0");
});

test("the polite region names the flip and the real count", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped plaintext bit 0. 1 of 128 bits changed after round 0.",
    );
  });
});

test("a key flip at bit 128 with a 24-byte key changes no bits at round 0", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={C2_KEY} plaintext={C_BLOCK} keySize={192} />,
    ),
  );
  button("Key").click();
  await expectText("Round 0 changes 1 bit");
  await userEvent.fill(bitInput(), "128");
  await expectText("Round 0 changes 0 bits");
  expect(bodyText()).toContain(
    "Round 0 changes no bits: this key bit is not part of round key 0.",
  );
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped key bit 128. 0 of 128 bits changed after round 0.",
    );
  });
});

test("the caption and the not-proof sentence are visible", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  expect(bodyText()).toContain(
    "These are the bits that really changed for this plaintext and this flip.",
  );
  expect(bodyText()).toContain("Good diffusion is not proof of security.");
});

test("the table alternative lists every round for AES-128", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await vi.waitFor(() => {
    expect(document.querySelectorAll("table tbody tr")).toHaveLength(11);
  });
});

test("the round selectors carry their counts out of 128", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  // The round selectors are the only gridcells that carry the round class, so the bit cells
  // inside each small picture are not counted here.
  await vi.waitFor(() => {
    expect(document.querySelectorAll(".avalanche__round")).toHaveLength(11);
  });
  expect(bodyText()).toContain("1 of 128");
});

test("a typed bit past the input range stays visible, is clamped for the view, and the field says so", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await userEvent.fill(bitInput(), "200");
  bitInput().blur();
  await vi.waitFor(() => {
    expect(rangeText()).toBe(
      "Allowed: 0 to 127. 200 is outside that range, so the view uses bit 127.",
    );
  });
  // The typed value is not replaced without a word, so the learner can see what they typed.
  expect(bitInput().value).toBe("200");
  expect(bitInput().className).toContain("avalanche__bit-input--invalid");
  await vi.waitFor(() => {
    expect(statusText()).toBe(
      "Flipped plaintext bit 127. 1 of 128 bits changed after round 0.",
    );
  });
});

test("the allowed range is shown next to the field for a valid bit", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={C2_KEY} plaintext={C_BLOCK} keySize={192} />,
    ),
  );
  button("Key").click();
  await vi.waitFor(() => {
    expect(rangeText()).toBe("Allowed: 0 to 191.");
  });
  expect(bitInput().className).not.toContain("avalanche__bit-input--invalid");
});

test("changed bits take the fill and unchanged bits keep no fill, with a 250ms transition", async () => {
  // The outline rule differs on phone, so this checks the desktop style.
  await page.viewport(1280, 900);
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await vi.waitFor(() => {
    expect(enlargedCells()).toHaveLength(128);
  });
  const cells = enlargedCells();
  // Input bit 0 is the only changed bit at round 0, but the enlarged grid shows round 0 first.
  const changed = cells[0];
  const unchanged = cells[1];
  if (changed === undefined || unchanged === undefined) {
    throw new Error("the enlarged grid has no cells");
  }
  expect(changed.className).toContain("bits-view__cell--changed");
  expect(changed.textContent).toBe("1");
  expect(getComputedStyle(changed).backgroundColor).not.toBe(
    "rgba(0, 0, 0, 0)",
  );
  expect(unchanged.className).toContain("bits-view__cell--unchanged");
  expect(unchanged.textContent).toBe("0");
  expect(getComputedStyle(unchanged).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(getComputedStyle(unchanged).borderTopStyle).toBe("dotted");
  expect(getComputedStyle(changed).transitionDuration).toBe("0.25s");
});

for (const width of WIDTHS) {
  test(`at ${width}px nothing scrolls sideways and the cell sizes match the spec`, async () => {
    await page.viewport(width, 900);
    await render(
      withGutter(
        <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
      ),
    );
    await settle();
    await vi.waitFor(() => {
      expect(enlargedCells()).toHaveLength(128);
    });

    const root = document.documentElement;
    expect(root.scrollWidth, "page scroll width").toBeLessThanOrEqual(
      root.clientWidth,
    );
    const panel = element(".avalanche");
    expect(panel.scrollWidth, "panel scroll width").toBeLessThanOrEqual(
      panel.clientWidth,
    );

    const phone = width < 640;
    const cell = enlargedCells()[0]?.getBoundingClientRect();
    expect(cell?.width).toBe(phone ? 12 : 16);
    const row = element(".avalanche__enlarged .bits-view__row");
    // Sixteen cells with 15 gaps of 4px: 252px on phone, 316px from 640px up.
    expect(Math.round(row.getBoundingClientRect().width)).toBe(
      phone ? 252 : 316,
    );

    const small = element(".avalanche__round .bits-view__cell");
    expect(small.getBoundingClientRect().width).toBe(8);
    const smallRow = element(".avalanche__round .bits-view__row");
    expect(Math.round(smallRow.getBoundingClientRect().width)).toBe(128);
  });
}

test("the table is collapsed on desktop until opened, and shown on phone", async () => {
  await page.viewport(1024, 900);
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await settle();
  const wrap = element(".avalanche__table-wrap");
  expect(getComputedStyle(wrap).display).toBe("none");
  const toggle = button("Changed bits by round");
  expect(toggle.getAttribute("aria-expanded")).toBe("false");
  toggle.click();
  await vi.waitFor(() => {
    expect(getComputedStyle(wrap).display).not.toBe("none");
  });
  expect(toggle.getAttribute("aria-expanded")).toBe("true");

  await page.viewport(375, 900);
  await settle();
  expect(getComputedStyle(element(".avalanche__table-toggle")).display).toBe(
    "none",
  );
  expect(getComputedStyle(wrap).display).toBe("block");
  await page.viewport(1280, 900);
});

// The round selectors, in round order.
function roundCells(): HTMLElement[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(".avalanche__round"),
  );
}

// The heading over the enlarged grid.
function enlargedTitle(): string {
  return element(".avalanche__enlarged-title").textContent ?? "";
}

test("every small round grid has a visible round label above its count", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await vi.waitFor(() => {
    expect(document.querySelectorAll(".avalanche__round-name")).toHaveLength(
      11,
    );
  });
  const labels = Array.from(
    document.querySelectorAll(".avalanche__round-name"),
    (label) => label.textContent,
  );
  expect(labels).toEqual(Array.from({ length: 11 }, (_, r) => `Round ${r}`));
});

test("the enlarged heading names the selected round and follows the selection", async () => {
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await vi.waitFor(() => {
    expect(enlargedTitle()).toBe("Round 0, all 128 bits");
  });
  await userEvent.click(roundCells()[3] as HTMLElement);
  await vi.waitFor(() => {
    expect(enlargedTitle()).toBe("Round 3, all 128 bits");
  });
});

// Two small grids need 272px. The panel has 317px at 375px and 262px at 320px, so 320px wraps to
// one grid per line. Every neighbour keeps a 16px gap either way.
for (const width of [320, 375, 1280]) {
  test(`at ${width}px the small grids keep a 16px gap and wrap to fit`, async () => {
    await page.viewport(width, 900);
    await render(
      withGutter(
        <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
      ),
    );
    await settle();
    await vi.waitFor(() => {
      expect(roundCells()).toHaveLength(11);
    });
    const row = element(".avalanche__round-row");
    expect(getComputedStyle(row).columnGap).toBe("16px");
    expect(getComputedStyle(row).rowGap).toBe("16px");
    const first = roundCells()[0]?.getBoundingClientRect();
    const second = roundCells()[1]?.getBoundingClientRect();
    if (first === undefined || second === undefined) {
      throw new Error("no round selectors");
    }
    const sameRow = Math.abs(first.top - second.top) < 1;
    expect(sameRow).toBe(width >= 375);
    const gap = sameRow ? second.left - first.right : second.top - first.bottom;
    expect(gap).toBeGreaterThanOrEqual(15.5);
    const root = document.documentElement;
    expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth);
  });
}

test("on phone the unchanged bits drop their outline, and on desktop they keep it", async () => {
  await page.viewport(375, 900);
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await settle();
  await vi.waitFor(() => {
    expect(enlargedCells()).toHaveLength(128);
  });
  const changed = enlargedCells()[0] as HTMLElement;
  const unchanged = enlargedCells()[1] as HTMLElement;
  expect(getComputedStyle(unchanged).borderTopStyle).toBe("none");
  // The changed bit still shows by its fill and its digit.
  expect(getComputedStyle(changed).backgroundColor).not.toBe(
    "rgba(0, 0, 0, 0)",
  );
  expect(changed.textContent).toBe("1");
  expect(unchanged.textContent).toBe("0");

  await page.viewport(1280, 900);
  await settle();
  expect(getComputedStyle(unchanged).borderTopStyle).toBe("dotted");
});

test("the fill does not transition while the bit field is stepped quickly, and transitions again once it is still", async () => {
  await page.viewport(1280, 900);
  await render(
    withGutter(
      <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
    ),
  );
  await vi.waitFor(() => {
    expect(enlargedCells()).toHaveLength(128);
  });
  const section = element(".avalanche");
  const increase = element<HTMLButtonElement>(
    'button[aria-label="Increase bit"]',
  );
  const cell = enlargedCells()[0] as HTMLElement;
  expect(getComputedStyle(cell).transitionDuration).toBe("0.25s");

  // One step is not quick, so the transition stays on.
  await userEvent.click(increase);
  expect(section.classList.contains("avalanche--scrubbing")).toBe(false);

  // Steps that follow each other within the window switch the transition off. Each click waits for the
  // bit field to show the value it produced before the next click, because the stepper computes its next
  // value from the value it has rendered. The clicks stay well inside the scrub window, so this still
  // tests scrubbing and not how fast the test runs.
  // Each burst click is a plain DOM click, so the gap between two steps is one render, not the pointer
  // delays userEvent adds. Under a loaded full run those delays could exceed the scrub window.
  for (const expected of ["2", "3", "4"]) {
    increase.click();
    await vi.waitFor(() => {
      expect(bitInput().value).toBe(expected);
    });
  }
  await vi.waitFor(() => {
    expect(section.classList.contains("avalanche--scrubbing")).toBe(true);
  });
  expect(bitInput().value).toBe("4");
  expect(getComputedStyle(cell).transitionDuration).toBe("0s");

  // Once the steps stop, the transition comes back.
  await vi.waitFor(
    () => {
      expect(section.classList.contains("avalanche--scrubbing")).toBe(false);
    },
    { timeout: 2000 },
  );
  expect(getComputedStyle(cell).transitionDuration).toBe("0.25s");
});

test("a pending scrub timer is cleared when the panel unmounts", async () => {
  // The 300 ms timers from the two clicks are held, not run on the real clock. They cannot fire by
  // themselves, so the test does not depend on how fast the clicks are. The second click clears the
  // first timer, so the second one is still pending when the panel unmounts.
  const realSetTimeout = window.setTimeout.bind(window);
  const watched: { id: number; callback: () => void }[] = [];
  let armed = false;
  let nextId = -1;
  const setSpy = vi.spyOn(window, "setTimeout").mockImplementation(((
    handler: TimerHandler,
    delay?: number,
  ) => {
    if (armed && delay === 300 && typeof handler === "function") {
      const id = nextId--;
      watched.push({ id, callback: handler as () => void });
      return id;
    }
    return realSetTimeout(handler as () => void, delay);
  }) as typeof window.setTimeout);
  const clearSpy = vi.spyOn(window, "clearTimeout");
  const errorSpy = vi.spyOn(console, "error");
  try {
    const screen = await render(
      withGutter(
        <Avalanche cipherKey={B_KEY} plaintext={B_BLOCK} keySize={128} />,
      ),
    );
    await vi.waitFor(() => {
      expect(enlargedCells()).toHaveLength(128);
    });
    const increase = element<HTMLButtonElement>(
      'button[aria-label="Increase bit"]',
    );
    armed = true;
    await userEvent.click(increase);
    await userEvent.click(increase);
    armed = false;

    const cleared = () => clearSpy.mock.calls.map((args) => args[0]);
    expect(watched).toHaveLength(2);
    const pending = watched.filter((timer) => !cleared().includes(timer.id));
    expect(pending).toHaveLength(1);

    await screen.unmount();
    // Unmount must clear every timer that is still pending.
    for (const timer of pending) {
      expect(cleared()).toContain(timer.id);
    }

    // Running a held callback after unmount must change nothing and must not report an error.
    const before = document.body.innerHTML;
    for (const timer of pending) {
      timer.callback();
    }
    expect(document.body.innerHTML).toBe(before);
    expect(errorSpy).not.toHaveBeenCalled();
  } finally {
    setSpy.mockRestore();
    clearSpy.mockRestore();
    errorSpy.mockRestore();
  }
});
