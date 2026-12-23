import "../../../app/ui/tokens.css";
import "../../../app/ui/base.css";
import { describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import {
  RoundStrip,
  roundOrder,
  type RoundStripProps,
} from "../../../app/algorithms/aes/ui/RoundStrip";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
} from "../../../app/algorithms/aes/trace";
import { segmentStartFor } from "../../../app/trace/segments";
import type { Trace } from "../../../app/trace/types";

const segmentIdOf = (round: number): string => `r${round}`;
const BLOCK = Uint8Array.from({ length: 16 }, (_, i) => 0x10 + i);

function keyOf(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => i);
}

function encryptTrace(keyLength: 16 | 24 | 32): Trace {
  return buildAesEncryptTrace({ key: keyOf(keyLength), block: BLOCK });
}

function decryptTrace(keyLength: 16 | 24 | 32): Trace {
  return buildAesDecryptTrace({ key: keyOf(keyLength), block: BLOCK });
}

// The first step index inside a round's segment, past its first step, so the step is in the round.
function insideRound(trace: Trace, round: number): number {
  const segment = trace.segments.find((item) => item.id === `r${round}`);
  if (segment === undefined) {
    throw new Error(`no segment r${round}`);
  }
  return segment.start + 1;
}

function chips(): HTMLButtonElement[] {
  return Array.from(
    document.querySelectorAll<HTMLButtonElement>(".round-strip-chip"),
  );
}

function chipAt(position: number): HTMLButtonElement {
  const chip = chips()[position];
  if (chip === undefined) {
    throw new Error(`no chip at position ${position}`);
  }
  return chip;
}

function track(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".round-strip-track");
  if (element === null) {
    throw new Error("the round strip is not rendered");
  }
  return element;
}

function props(
  overrides: Partial<RoundStripProps> & { trace: Trace },
): RoundStripProps {
  return {
    currentIndex: 0,
    rounds: 10,
    direction: "encrypt",
    segmentIdOf,
    onJump: vi.fn(),
    label: "Round",
    ...overrides,
  };
}

describe("roundOrder", () => {
  test("encrypt runs 0 to Nr, decrypt runs Nr down to 0", () => {
    expect(roundOrder(3, "encrypt")).toEqual([0, 1, 2, 3]);
    expect(roundOrder(3, "decrypt")).toEqual([3, 2, 1, 0]);
  });

  test("rejects a round count that is not a whole number from 0", () => {
    expect(() => roundOrder(-1, "encrypt")).toThrow(RangeError);
    expect(() => roundOrder(1.5, "encrypt")).toThrow(RangeError);
  });
});

describe("chip count", () => {
  test("AES-128 renders 11 chips", async () => {
    await render(<RoundStrip {...props({ trace: encryptTrace(16) })} />);
    expect(chips()).toHaveLength(11);
  });

  test("AES-192 renders 13 chips", async () => {
    await render(
      <RoundStrip {...props({ trace: encryptTrace(24), rounds: 12 })} />,
    );
    expect(chips()).toHaveLength(13);
  });

  test("AES-256 renders 15 chips", async () => {
    await render(
      <RoundStrip {...props({ trace: encryptTrace(32), rounds: 14 })} />,
    );
    expect(chips()).toHaveLength(15);
  });
});

describe("decrypt order", () => {
  test("decrypt lists 10 down to 0 from left to right", async () => {
    const trace = decryptTrace(16);
    await render(
      <RoundStrip
        {...props({
          trace,
          direction: "decrypt",
          currentIndex: insideRound(trace, 5),
          currentOperation: "InvSubBytes",
        })}
      />,
    );
    expect(chipAt(0).textContent).toBe("10");
    expect(chipAt(10).textContent).toBe("0");
    expect(chips()).toHaveLength(11);
  });

  test("the decrypt start step reads 10 Start", async () => {
    const trace = decryptTrace(16);
    await render(
      <RoundStrip
        {...props({
          trace,
          direction: "decrypt",
          currentIndex: 0,
          currentOperation: "Start",
        })}
      />,
    );
    expect(chipAt(0).textContent).toBe("10 Start");
    expect(chipAt(0).getAttribute("aria-current")).toBe("true");
  });
});

describe("current chip", () => {
  test("a step inside round 1 marks that chip and names its operation", async () => {
    const trace = encryptTrace(16);
    await render(
      <RoundStrip
        {...props({
          trace,
          currentIndex: insideRound(trace, 1),
          currentOperation: "SubBytes",
        })}
      />,
    );
    const current = chips().filter(
      (chip) => chip.getAttribute("aria-current") === "true",
    );
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent).toBe("1 SubBytes");
    expect(chipAt(1).getAttribute("aria-current")).toBe("true");
  });

  test("the encrypt start step reads 0 Start", async () => {
    await render(
      <RoundStrip
        {...props({
          trace: encryptTrace(16),
          currentIndex: 0,
          currentOperation: "Start",
        })}
      />,
    );
    expect(chipAt(0).textContent).toBe("0 Start");
  });

  test("an index past the end clamps to the last step and does not throw", async () => {
    const trace = encryptTrace(16);
    await render(<RoundStrip {...props({ trace, currentIndex: 999 })} />);
    expect(chipAt(10).getAttribute("aria-current")).toBe("true");
    expect(chipAt(10).textContent).toBe("10");
  });

  test("a trace with one segment renders one chip without error", async () => {
    const one: Trace = {
      length: 1,
      segments: [{ id: "r0", title: "Round 0", start: 0, length: 1 }],
      at: () => {
        throw new Error("the strip does not read steps");
      },
      find: () => -1,
    };
    await render(
      <RoundStrip
        {...props({
          trace: one,
          rounds: 0,
          currentIndex: 0,
          currentOperation: "Start",
        })}
      />,
    );
    expect(chips()).toHaveLength(1);
    expect(chipAt(0).textContent).toBe("0 Start");
  });
});

describe("jumps", () => {
  test("clicking round 3 jumps to the start of its segment", async () => {
    const trace = encryptTrace(16);
    const onJump = vi.fn();
    await render(<RoundStrip {...props({ trace, onJump })} />);
    await page.getByRole("button", { name: "Round 3", exact: true }).click();
    expect(onJump).toHaveBeenLastCalledWith(
      segmentStartFor(trace.segments, "r3"),
    );
  });

  test("Enter on a chip jumps to its round", async () => {
    const trace = encryptTrace(16);
    const onJump = vi.fn();
    await render(<RoundStrip {...props({ trace, onJump })} />);
    chipAt(4).focus();
    await userEvent.keyboard("{Enter}");
    expect(onJump).toHaveBeenLastCalledWith(
      segmentStartFor(trace.segments, "r4"),
    );
  });

  test("a round with no segment does nothing when chosen", async () => {
    const trace = encryptTrace(16);
    const onJump = vi.fn();
    await render(
      <RoundStrip
        {...props({
          trace,
          onJump,
          segmentIdOf: (round) => (round === 3 ? "missing" : `r${round}`),
        })}
      />,
    );
    await page.getByRole("button", { name: "Round 3", exact: true }).click();
    expect(onJump).not.toHaveBeenCalled();
  });
});

describe("keyboard", () => {
  test("only the current chip is in the tab order", async () => {
    const trace = encryptTrace(16);
    await render(
      <RoundStrip
        {...props({
          trace,
          currentIndex: insideRound(trace, 2),
          currentOperation: "MixColumns",
        })}
      />,
    );
    const stops = chips().map((chip) => chip.getAttribute("tabindex"));
    expect(stops.filter((stop) => stop === "0")).toHaveLength(1);
    expect(stops[2]).toBe("0");
  });

  test("ArrowRight moves focus to the next chip", async () => {
    await render(<RoundStrip {...props({ trace: encryptTrace(16) })} />);
    chipAt(0).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(chipAt(1));
  });

  test("ArrowRight on the last chip does not move focus", async () => {
    const trace = encryptTrace(16);
    // The last step is in round 10, so the tab stop starts on the last chip.
    await render(
      <RoundStrip {...props({ trace, currentIndex: trace.length - 1 })} />,
    );
    chipAt(10).focus();
    await userEvent.keyboard("{ArrowRight}");
    expect(document.activeElement).toBe(chipAt(10));
  });

  test("the root marks its keys as owned by the strip", async () => {
    await render(<RoundStrip {...props({ trace: encryptTrace(16) })} />);
    const root = document.querySelector('[data-keys-owner="round-strip"]');
    expect(root).not.toBeNull();
  });
});

describe("operation line", () => {
  test("names the current operation below the strip", async () => {
    const trace = encryptTrace(16);
    await render(
      <RoundStrip
        {...props({
          trace,
          currentIndex: insideRound(trace, 1),
          currentOperation: "SubBytes",
        })}
      />,
    );
    expect(document.querySelector(".round-strip-operation")?.textContent).toBe(
      "Current operation: SubBytes.",
    );
  });

  test("is not drawn when no operation is given", async () => {
    await render(<RoundStrip {...props({ trace: encryptTrace(16) })} />);
    expect(document.querySelector(".round-strip-operation")).toBeNull();
  });
});

describe("widths", () => {
  test("the current chip stays in view when it changes on a scrolling strip", async () => {
    const trace = encryptTrace(32);
    await page.viewport(320, 800);
    try {
      const screen = await render(
        <RoundStrip
          {...props({
            trace,
            rounds: 14,
            currentIndex: 0,
            currentOperation: "Start",
          })}
        />,
      );
      await screen.rerender(
        <RoundStrip
          {...props({
            trace,
            rounds: 14,
            currentIndex: insideRound(trace, 13),
            currentOperation: "SubBytes",
          })}
        />,
      );
      await expect
        .poll(() => {
          const box = track().getBoundingClientRect();
          const chip = chipAt(13).getBoundingClientRect();
          return chip.left >= box.left - 1 && chip.right <= box.right + 1;
        })
        .toBe(true);
    } finally {
      await page.viewport(1280, 800);
    }
  });

  test("AES-256 scrolls inside its box at 320 pixels and the page does not", async () => {
    await page.viewport(320, 800);
    try {
      await render(
        <RoundStrip
          {...props({
            trace: encryptTrace(32),
            rounds: 14,
            currentIndex: 0,
            currentOperation: "Start",
          })}
        />,
      );
      expect(track().scrollWidth).toBeGreaterThan(track().clientWidth);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
        document.documentElement.clientWidth,
      );
    } finally {
      await page.viewport(1280, 800);
    }
  });

  test("the page never scrolls sideways at 375, 768, 1024 or 1280 pixels either", async () => {
    const trace = decryptTrace(32);
    for (const width of [375, 768, 1024, 1280]) {
      await page.viewport(width, 800);
      try {
        const screen = await render(
          <RoundStrip
            {...props({
              trace,
              rounds: 14,
              direction: "decrypt",
              currentIndex: insideRound(trace, 9),
              currentOperation: "InvMixColumns",
            })}
          />,
        );
        expect(
          document.documentElement.scrollWidth,
          `page width at ${width}`,
        ).toBeLessThanOrEqual(document.documentElement.clientWidth);
        await screen.unmount();
      } finally {
        await page.viewport(1280, 800);
      }
    }
  });
});

describe("page scroll", () => {
  test("a strip below the fold does not move the page on mount or when the round changes", async () => {
    await page.viewport(320, 800);
    window.scrollTo(0, 0);
    const trace = encryptTrace(32);
    const below = (round: number, operation: string) => (
      <>
        <div style={{ height: 3000 }} />
        <RoundStrip
          {...props({
            trace,
            rounds: 14,
            currentIndex: round === 0 ? 0 : insideRound(trace, round),
            currentOperation: operation,
          })}
        />
      </>
    );
    try {
      const screen = await render(below(0, "Start"));
      // The strip starts below the fold, so any page scroll to show it would move scrollY.
      expect(track().getBoundingClientRect().top).toBeGreaterThan(
        window.innerHeight,
      );
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(window.scrollY).toBe(0);

      await screen.rerender(below(13, "SubBytes"));
      await expect
        .poll(() => {
          const box = track().getBoundingClientRect();
          const chip = chipAt(13).getBoundingClientRect();
          return (
            track().scrollLeft > 0 &&
            chip.left >= box.left &&
            chip.right <= box.right
          );
        })
        .toBe(true);
      expect(window.scrollY).toBe(0);
    } finally {
      window.scrollTo(0, 0);
      await page.viewport(1280, 800);
    }
  });
});
