import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { SubstitutionReplay } from "../../app/algorithms/substitution/ui/SubstitutionReplay";
import type { SearchRun } from "../../app/algorithms/substitution/searchRun";
import { encryptSubstitution } from "../../app/engine/substitution";
import {
  mulberry32,
  runRestarts,
  SEARCH_LOG_LIMIT,
  type AcceptedSwap,
  type RestartResult,
  type SearchResult,
} from "../../app/engine/substitution-search";

// English letter weights, A to Z. A toy score: the sum of the weight of each decoded letter.
const WEIGHT = [
  8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.8, 4.0, 2.4, 6.7, 7.5,
  1.9, 0.1, 6.0, 6.3, 9.1, 2.8, 1.0, 2.4, 0.15, 2.0, 0.07,
];
function toyScore(plain: Uint8Array): number {
  let total = 0;
  for (const p of plain) total += WEIGHT[p] ?? 0;
  return total;
}

const KEY = "PHQGIUMEAYLNOFDXJKRCVSTZWB";
const PLAIN =
  "IT WAS THE BEST OF TIMES, IT WAS THE WORST OF TIMES, IT WAS THE AGE OF WISDOM, IT WAS THE AGE OF FOOLISHNESS, IT WAS THE EPOCH OF BELIEF, IT WAS THE EPOCH OF INCREDULITY";
const CIPHER = encryptSubstitution(PLAIN, KEY);
// Four copies of the passage have 516 letters, so the search scores 400 and the replay must not show the rest.
const LONG_CIPHER = Array.from({ length: 4 }, () => CIPHER).join(" ");

function finishedRun(text: string, result: SearchResult): SearchRun {
  return {
    status: "finished",
    jobId: 1,
    text,
    locks: [],
    requestedRestarts: result.restarts.length,
    progress: null,
    restarts: result.restarts,
    points: [],
    finished: {
      bestCandidate: result.bestCandidate,
      restarts: result.restarts.length,
      totalLetters: result.totalLetters,
      scoredLetters: result.scoredLetters,
      truncated: result.truncated,
      compareKey: null,
      compareScore: null,
    },
    reason: null,
  };
}

// The restart the results panel shows as its best, so the test reads the same restart as the replay.
function bestOf(result: SearchResult): RestartResult {
  const best = result.restarts.find(
    (item) => item.restart === result.bestCandidate.restart,
  );
  if (best === undefined) throw new Error("the best restart is missing");
  return best;
}

// A restart with a log of exactly the cap, so the replay must say that the log was cut.
function syntheticSwaps(count: number, seed: number): AcceptedSwap[] {
  const rng = mulberry32(seed);
  const swaps: AcceptedSwap[] = [];
  for (let i = 0; i < count; i++) {
    const a = Math.floor(rng() * 26);
    let b = Math.floor(rng() * 25);
    if (b >= a) b++;
    swaps.push({
      a: String.fromCharCode(65 + a),
      b: String.fromCharCode(65 + b),
      tried: i + 1,
      before: -100 - i,
      after: -99.5 - i,
    });
  }
  return swaps;
}

// Clicks a transport control of one replay, found inside its own section.
function transport(section: Element, label: string): HTMLElement {
  const button = section.querySelector<HTMLElement>(
    `button[aria-label="${label}"]`,
  );
  if (button === null) throw new Error(`no ${label} button in the replay`);
  return button;
}

// Presses one transport control of a replay. The browser's user event waits for the update to land.
async function press(section: Element, label: string): Promise<void> {
  await userEvent.click(transport(section, label));
}

function counterOf(section: Element): string {
  return section.querySelector(".transport__counter")?.textContent ?? "";
}

function stepTextOf(section: Element): string {
  return section.querySelector(".replay__step-text")?.textContent ?? "";
}

function keyGroupOf(section: Element): string {
  const group = section.querySelector('[role="group"]');
  return group?.getAttribute("aria-label") ?? "";
}

function replaySections(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".replay"));
}

// The score pair of a step note, "The score rises from X to Y.", as numbers.
function scoresOf(note: string): { from: number; to: number } | null {
  const match = /score rises from (-?\d+\.\d+) to (-?\d+\.\d+)\./.exec(note);
  if (match === null) return null;
  return { from: Number(match[1]), to: Number(match[2]) };
}

describe("the replay of the best restart", () => {
  const result = runRestarts(CIPHER, toyScore, { seed: 11, restarts: 6 });
  const run = finishedRun(CIPHER, result);
  const best = bestOf(result);
  const swapCount = best.swaps.length;

  test("starts at swap 0 with the start copy, the transport, the slider and the counter", async () => {
    expect(swapCount).toBeGreaterThan(0);
    await render(<SubstitutionReplay run={run} />);
    await expect
      .element(page.getByRole("heading", { name: "Replay the best restart" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Step forward" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("slider", { name: "Swap" }))
      .toBeVisible();
    const section = replaySections()[0];
    expect(section).toBeDefined();
    if (section === undefined) return;
    await expect.poll(() => counterOf(section)).toBe(`Swap 0 of ${swapCount}`);
    await expect
      .poll(() => stepTextOf(section))
      .toBe(
        "Swap 0: the key from the start of this restart. Press Step forward or Space to begin.",
      );
    await expect
      .poll(() => keyGroupOf(section))
      .toBe(`Key at swap 0, A to Z: ${best.startKey}`);
  });

  test("Step forward moves one accepted swap, and the counter, the key and the step text follow", async () => {
    await render(<SubstitutionReplay run={run} />);
    const section = replaySections()[0];
    if (section === undefined) throw new Error("no replay on the page");
    await press(section, "Step forward");
    await expect.poll(() => counterOf(section)).toBe(`Swap 1 of ${swapCount}`);
    const first = best.swaps[0];
    expect(first).toBeDefined();
    if (first === undefined) return;
    await expect
      .poll(() => stepTextOf(section))
      .toMatch(
        new RegExp(
          `^Swap ${first.a} and ${first.b} in the key\\. The score rises from -?\\d+\\.\\d+ to -?\\d+\\.\\d+\\. The text now reads: .{1,32}[.\u2026]$`,
        ),
      );
    // One swap changes two letters of the key, so the key after it is not the start key.
    await expect
      .poll(() => keyGroupOf(section))
      .toMatch(/^Key at swap 1, A to Z: [A-Z]{26}$/);
    await expect
      .poll(() => keyGroupOf(section))
      .not.toBe(`Key at swap 1, A to Z: ${best.startKey}`);
  });

  test("every step raises the score, and the last step holds the best candidate's key", async () => {
    await render(<SubstitutionReplay run={run} />);
    const section = replaySections()[0];
    if (section === undefined) throw new Error("no replay on the page");
    let previous: number | null = null;
    for (let step = 1; step <= swapCount; step++) {
      await press(section, "Step forward");
      await expect
        .poll(() => counterOf(section))
        .toBe(`Swap ${step} of ${swapCount}`);
      const scores = scoresOf(stepTextOf(section));
      expect(scores).not.toBeNull();
      if (scores === null) return;
      expect(scores.to).toBeGreaterThan(scores.from);
      if (previous !== null) expect(scores.from).toBe(previous);
      previous = scores.to;
    }
    await expect
      .poll(() => stepTextOf(section))
      .toContain("Done. The last swap of the best restart has been shown.");
    await expect
      .poll(() => keyGroupOf(section))
      .toBe(`Key at swap ${swapCount}, A to Z: ${best.bestKey}`);
  });

  test("two swapped cipher letters are outlined in the key, and each text letter of those two is outlined", async () => {
    await render(<SubstitutionReplay run={run} />);
    const section = replaySections()[0];
    if (section === undefined) throw new Error("no replay on the page");
    await press(section, "Step forward");
    const first = best.swaps[0];
    if (first === undefined) throw new Error("no swap");
    await expect
      .poll(
        () => section.querySelectorAll(".replay-key__cipher--swapped").length,
      )
      .toBe(2);
    const outlinedKey = section.querySelectorAll(
      ".replay-key__cipher--swapped",
    );
    expect(
      Array.from(outlinedKey)
        .map((cell) => cell.textContent?.trim())
        .sort(),
    ).toEqual([first.a, first.b].sort());
    const cipherLetters = Array.from(CIPHER).filter(
      (ch) => ch === first.a || ch === first.b,
    );
    await expect
      .poll(() => section.querySelectorAll(".replay__char--changed").length)
      .toBe(cipherLetters.length);
  });

  test("Play and Pause change the politeness of the step text: silent while playing", async () => {
    await render(<SubstitutionReplay run={run} />);
    const section = replaySections()[0];
    if (section === undefined) throw new Error("no replay on the page");
    const stepText = section.querySelector(".replay__step-text");
    await expect.poll(() => stepText?.getAttribute("aria-live")).toBe("polite");
    await press(section, "Play");
    await expect.poll(() => stepText?.getAttribute("aria-live")).toBe("off");
    await press(section, "Pause");
    await expect.poll(() => stepText?.getAttribute("aria-live")).toBe("polite");
  });
});

describe("the replay's empty, capped and long states", () => {
  test("a restart that accepted no swaps shows the sentence and no transport", async () => {
    const result = runRestarts(CIPHER, toyScore, { seed: 11, restarts: 3 });
    const best = bestOf(result);
    const emptied: RestartResult = { ...best, swaps: [] };
    const run: SearchRun = {
      ...finishedRun(CIPHER, result),
      restarts: result.restarts.map((item) =>
        item.restart === best.restart ? emptied : item,
      ),
    };
    await render(<SubstitutionReplay run={run} />);
    await expect
      .element(
        page.getByText(
          "The best restart accepted no swaps, so there is nothing to replay.",
        ),
      )
      .toBeVisible();
    expect(document.querySelector(".transport")).toBeNull();
    expect(
      document.querySelector('button[aria-label="Step forward"]'),
    ).toBeNull();
  });

  test("a log cut at the cap says so, and the counter runs to the cap, not to the best key", async () => {
    const result = runRestarts(CIPHER, toyScore, { seed: 11, restarts: 3 });
    const best = bestOf(result);
    const capped: RestartResult = {
      ...best,
      swaps: syntheticSwaps(SEARCH_LOG_LIMIT, 4),
      swapLogTruncated: true,
    };
    const run: SearchRun = {
      ...finishedRun(CIPHER, result),
      restarts: result.restarts.map((item) =>
        item.restart === best.restart ? capped : item,
      ),
    };
    await render(<SubstitutionReplay run={run} />);
    await expect
      .element(
        page.getByText(/The swap log holds the first 500 accepted swaps/),
      )
      .toBeVisible();
    const section = replaySections()[0];
    if (section === undefined) throw new Error("no replay on the page");
    await expect
      .poll(() => counterOf(section))
      .toBe(`Swap 0 of ${SEARCH_LOG_LIMIT}`);
    await press(section, "Go to end");
    await expect
      .poll(() => counterOf(section))
      .toBe(`Swap ${SEARCH_LOG_LIMIT} of ${SEARCH_LOG_LIMIT}`);
    await expect
      .poll(() => stepTextOf(section))
      .toContain("The log stops here");
    await expect.poll(() => stepTextOf(section)).not.toContain("Done.");
  });

  test("a text of more than 400 letters shows only the scored letters, in a box that scrolls inside the page", async () => {
    const result = runRestarts(LONG_CIPHER, toyScore, {
      seed: 21,
      restarts: 3,
    });
    const run = finishedRun(LONG_CIPHER, result);
    await render(<SubstitutionReplay run={run} />);
    await expect
      .element(page.getByText(/says nothing about the letters after them/))
      .toBeVisible();
    const section = replaySections()[0];
    if (section === undefined) throw new Error("no replay on the page");
    const letters = section.querySelectorAll(".replay__text .replay__char");
    const shownLetters = Array.from(letters).filter((char) =>
      /[A-Za-z]/.test(char.textContent ?? ""),
    );
    expect(shownLetters).toHaveLength(400);
    const box = section.querySelector<HTMLElement>(".replay__text");
    if (box === null) throw new Error("no text box");
    // Four lines of 24 pixels, with the box padding and border around them.
    expect(box.clientHeight).toBeLessThanOrEqual(110);
    expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth + 1,
    );
  });
});

describe("two replays on one page", () => {
  test("stepping one replay leaves the other where it was, in both directions", async () => {
    const first = runRestarts(CIPHER, toyScore, { seed: 11, restarts: 4 });
    const second = runRestarts(CIPHER, toyScore, { seed: 12, restarts: 4 });
    await render(
      <>
        <SubstitutionReplay run={finishedRun(CIPHER, first)} />
        <SubstitutionReplay run={finishedRun(CIPHER, second)} />
      </>,
    );
    const [one, two] = replaySections();
    if (one === undefined || two === undefined) {
      throw new Error("two replays are needed");
    }
    await press(one, "Step forward");
    await press(one, "Step forward");
    await expect.poll(() => counterOf(one)).toMatch(/^Swap 2 of /);
    await expect.poll(() => counterOf(two)).toMatch(/^Swap 0 of /);

    await press(two, "Step forward");
    await expect.poll(() => counterOf(two)).toMatch(/^Swap 1 of /);
    await expect.poll(() => counterOf(one)).toMatch(/^Swap 2 of /);

    await press(one, "Step back");
    await expect.poll(() => counterOf(one)).toMatch(/^Swap 1 of /);
    await expect.poll(() => counterOf(two)).toMatch(/^Swap 1 of /);
  });

  test("the keys step only the replay that has focus", async () => {
    const first = runRestarts(CIPHER, toyScore, { seed: 11, restarts: 4 });
    const second = runRestarts(CIPHER, toyScore, { seed: 12, restarts: 4 });
    await render(
      <>
        <SubstitutionReplay run={finishedRun(CIPHER, first)} />
        <SubstitutionReplay run={finishedRun(CIPHER, second)} />
      </>,
    );
    const [one, two] = replaySections();
    if (one === undefined || two === undefined) {
      throw new Error("two replays are needed");
    }
    const focusTarget = one.querySelector<HTMLElement>(".replay__text");
    if (focusTarget === null) throw new Error("no text box");
    focusTarget.focus();
    focusTarget.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    await expect.poll(() => counterOf(one)).toMatch(/^Swap 1 of /);
    await expect.poll(() => counterOf(two)).toMatch(/^Swap 0 of /);

    // A key with focus outside both replays does nothing to either.
    (document.activeElement as HTMLElement | null)?.blur();
    document.body.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "ArrowRight",
        bubbles: true,
        cancelable: true,
      }),
    );
    await expect.poll(() => counterOf(one)).toMatch(/^Swap 1 of /);
    await expect.poll(() => counterOf(two)).toMatch(/^Swap 0 of /);
  });

  test("the keyboard button and the question mark key open the replay's own keys", async () => {
    const result = runRestarts(CIPHER, toyScore, { seed: 11, restarts: 4 });
    await render(<SubstitutionReplay run={finishedRun(CIPHER, result)} />);
    const [section] = replaySections();
    if (section === undefined) throw new Error("the replay is missing");
    const dialogText = () =>
      document.querySelector('[role="dialog"]')?.textContent ?? "";
    await press(section, "Keyboard keys");
    await expect.poll(dialogText).toContain("Step forward one swap");
    await userEvent.keyboard("{Escape}");
    await expect.poll(dialogText).toBe("");
    section.querySelector<HTMLElement>(".replay__text")?.focus();
    await userEvent.keyboard("?");
    await expect.poll(dialogText).toContain("inside the replay");
  });
});
