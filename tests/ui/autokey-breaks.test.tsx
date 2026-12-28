// The Autokey break panels (plan 04-27). The worker hook and the table loader are stubbed, so each test drives
// the panel through a fixed run. The tests check the UI-SPEC copy, the reliability sentences, the check control
// and the rule that the practice primer is not rendered before a matching check.
import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { AUTOKEY_PRACTICE } from "../../app/algorithms/autokey/practice";
import {
  PrimerClimbPanel,
  primerAfter,
  resultLine,
} from "../../app/algorithms/autokey/ui/breaks/PrimerClimbPanel";
import {
  ProbableWordPanel,
  wordCheck,
  wordResultLines,
} from "../../app/algorithms/autokey/ui/breaks/ProbableWordPanel";
import { PerChainPanel } from "../../app/algorithms/autokey/ui/breaks/PerChainPanel";
import { AutokeyLimits } from "../../app/algorithms/autokey/ui/breaks/PrimerClimbPanel";

const mock = vi.hoisted(() => ({
  state: {
    status: "idle",
    progress: null,
    result: null,
    message: null,
  } as unknown,
  starts: [] as unknown[][],
}));

vi.mock("../../app/workers/useAttack", () => ({
  useAttack: () => ({
    state: mock.state,
    start: (...args: unknown[]) => {
      mock.starts.push(args);
    },
    cancel: () => undefined,
    preload: () => undefined,
    reset: () => undefined,
  }),
}));

vi.mock(
  "../../app/algorithms/autokey/ui/breaks/shared",
  async (importOriginal) => {
    const actual =
      await importOriginal<
        typeof import("../../app/algorithms/autokey/ui/breaks/shared")
      >();
    return {
      ...actual,
      useQuadgramTable: () => ({
        table: { binary: new Uint8Array(4), meta: {} },
        failed: false,
      }),
    };
  },
);

const PRACTICE = AUTOKEY_PRACTICE.ciphertext;
const HIDDEN = "SISTER";

function setState(status: string, result: unknown = null) {
  mock.state = { status, progress: null, result, message: null };
}

function climbResult(top: string, length: number) {
  return {
    bestPrimer: top,
    bestLength: length,
    bestScore: -100.04,
    ranked: [
      { rank: 1, length, primer: top, score: -100.04, preview: "ITISATRUTH" },
      { rank: 2, length: 4, primer: "QWER", score: -110.2, preview: "XYZ" },
    ],
    restartsPerLength: 20,
    replay: {
      length,
      startPrimer: "AAAAA".slice(0, length),
      startScore: -200,
      steps: [
        { position: 0, letter: "L", score: -150 },
        { position: 1, letter: "E", score: -120 },
      ],
      total: 2,
      truncated: false,
    },
    complete: true,
  };
}

test("the primer climb offers the two length choices and shows the length field only for one length", async () => {
  setState("idle");
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await expect
    .element(page.getByRole("button", { name: "Try every length" }))
    .toBeVisible();
  expect(
    page.getByRole("textbox", { name: "Length of the primer" }).query(),
  ).toBeNull();
  await page.getByRole("button", { name: "One length" }).click();
  await expect
    .element(page.getByRole("textbox", { name: "Length of the primer" }))
    .toBeVisible();
});

test("the reliability sentence reads the committed cell for try every length", async () => {
  setState("idle");
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await expect
    .element(
      page.getByText(
        /At 200 letters, with every primer length from 1 to 12, the exact primer was ranked first in \d+ of 20 runs\. This is (Usually works|Marginal|Often fails)\./,
      ),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Run the primer search" }))
    .toBeEnabled();
});

test("a text under 50 letters shows the short-text note and keeps Run enabled", async () => {
  setState("idle");
  await render(
    <PrimerClimbPanel ciphertext="EGVXEIXGCDYNSMQD" practicePrimer={HIDDEN} />,
  );
  await expect
    .element(
      page.getByText(
        /Not measured below 50 letters\. The search runs anyway\./,
      ),
    )
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Run the primer search" }))
    .toBeEnabled();
});

test("Run starts the primer hill climb job with the page's ciphertext", async () => {
  mock.starts = [];
  setState("idle");
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await page.getByRole("button", { name: "Run the primer search" }).click();
  expect(mock.starts).toHaveLength(1);
  expect(mock.starts[0]?.[0]).toBe("autokey/primer-hill-climb");
  expect((mock.starts[0]?.[1] as { ciphertext: string }).ciphertext).toBe(
    PRACTICE,
  );
});

test("the empty state reads No search run yet and asks for Run", async () => {
  setState("idle");
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await expect.element(page.getByText("No search run yet.")).toBeVisible();
  await expect.element(page.getByText("Press Run to start.")).toBeVisible();
});

test("the result line and the top row come from the run, and the practice primer stays hidden", async () => {
  setState("done", climbResult("LEMON", 5));
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await expect
    .element(
      page.getByText(
        "The best primer is LEMON, length 5. Its score is -100.0. The next best is QWER, with -110.2.",
      ),
    )
    .toBeVisible();
  await expect.element(page.getByText("Top")).toBeVisible();
  await expect
    .element(page.getByText("Higher is closer to English"))
    .toBeVisible();
  expect(document.body.textContent).not.toContain(HIDDEN);
});

test("a check that misses keeps the practice primer hidden", async () => {
  setState("done", climbResult("LEMON", 5));
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await page.getByRole("button", { name: "Check the top primer" }).click();
  await expect
    .element(
      page.getByText("This is not the practice primer. The key stays hidden."),
    )
    .toBeVisible();
  expect(document.body.textContent).not.toContain(HIDDEN);
});

test("a check that matches reveals the primer", async () => {
  setState("done", climbResult(HIDDEN, 6));
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await page.getByRole("button", { name: "Check the top primer" }).click();
  await expect
    .element(
      page.getByText(`Matches the practice key. The primer is ${HIDDEN}.`),
    )
    .toBeVisible();
});

test("the replay appears only after a climb run and uses the copy of the step", async () => {
  setState("idle");
  const { unmount } = await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  expect(
    page.getByText("Each accepted letter change raised the score.").query(),
  ).toBeNull();
  await unmount();
  setState("done", climbResult("LEMON", 5));
  await render(
    <PrimerClimbPanel ciphertext={PRACTICE} practicePrimer={HIDDEN} />,
  );
  await expect.element(page.getByText("Replay the best restart")).toBeVisible();
  await expect
    .element(page.getByText("Each accepted letter change raised the score."))
    .toBeVisible();
});

test("the replay steps through the accepted changes one letter at a time", () => {
  const steps = [
    { position: 0, letter: "L", score: -150 },
    { position: 2, letter: "M", score: -140 },
  ];
  expect(primerAfter("AAAAA", steps, 0)).toBe("AAAAA");
  expect(primerAfter("AAAAA", steps, 1)).toBe("LAAAA");
  expect(primerAfter("AAAAA", steps, 2)).toBe("LAMAA");
  expect(resultLine([])).toBe("");
});

test("the probable word check returns the primer the word fixes, with the agreement count", () => {
  const check = wordCheck(PRACTICE, "MYDEARLIZZY", 6);
  expect(wordResultLines(check, 6)).toEqual([
    `The word fixes all 6 primer letters: ${HIDDEN}. 5 later key letters agree with the word.`,
  ]);
});

test("the probable word check reports the disagreeing letters when the primer length does not fit", () => {
  const check = wordCheck(PRACTICE, "MYDEARLIZZY", 7);
  const [line] = wordResultLines(check, 7);
  expect(line).toMatch(
    /^\d+ later key letters disagree with the word, so a primer of 7 letters does not fit it\.$/,
  );
});

test("the probable word panel runs the check on Run and never before it", async () => {
  await render(<ProbableWordPanel ciphertext={PRACTICE} />);
  await expect.element(page.getByText("No search run yet.")).toBeVisible();
  await page.getByRole("button", { name: "Run the word check" }).click();
  await expect
    .element(
      page.getByText(
        `The word fixes all 6 primer letters: ${HIDDEN}. 5 later key letters agree with the word.`,
      ),
    )
    .toBeVisible();
  await expect
    .element(
      page.getByText(
        /The word fixes the whole primer, so no search is needed\. The check decides the length\./,
      ),
    )
    .toBeVisible();
});

test("the probable word field rejects anything but two to twelve letters", async () => {
  await render(<ProbableWordPanel ciphertext={PRACTICE} />);
  await userEvent.fill(
    page.getByRole("textbox", { name: "Probable word at the start" }),
    "A1",
  );
  await expect
    .element(page.getByText("Use 2 to 12 letters, and letters only."))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Run the word check" }))
    .toBeDisabled();
});

test("the per-chain panel runs its job and shows the best letters for each position", async () => {
  mock.starts = [];
  setState("idle");
  await render(<PerChainPanel ciphertext={PRACTICE} />);
  await expect.element(page.getByText("No search run yet.")).toBeVisible();
  await page.getByRole("button", { name: "Run the per-chain test" }).click();
  expect(mock.starts[0]?.[0]).toBe("autokey/per-chain-chi");
});

test("the per-chain result table lists each position with its best three letters", async () => {
  const candidates = Array.from({ length: 2 }, () => [
    { letter: "A", chi: 10.5 },
    { letter: "B", chi: 11 },
    { letter: "C", chi: 12 },
  ]);
  setState("done", {
    results: [{ primerLength: 2, primer: "AA", candidates, toyOnly: true }],
    toyOnly: true,
    complete: true,
  });
  await render(<PerChainPanel ciphertext={PRACTICE} />);
  await expect
    .element(
      page.getByRole("table", {
        name: "Best letters for each primer position",
      }),
    )
    .toBeVisible();
  await expect
    .element(page.getByText("A 10.5, B 11.0, C 12.0").first())
    .toBeVisible();
});

test("the limits paragraph names the three attacks and their toy-only method", async () => {
  await render(<AutokeyLimits />);
  await expect
    .element(
      page.getByText(
        /The per-chain test is the contrast for short primers: it is toy-only/,
      ),
    )
    .toBeVisible();
});
