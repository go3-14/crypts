// The substitution search results (plan 03-25): the score curve, the results panel with the best text and key,
// the ranked restarts, the partial and long-text states, the check of the top key and the give-up control.
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ScoreCurve } from "../../app/algorithms/substitution/ui/ScoreCurve";
import { ResultsPanel } from "../../app/algorithms/substitution/ui/ResultsPanel";
import { SearchRunner } from "../../app/algorithms/substitution/ui/SearchRunner";
import {
  decimate,
  restartSeries,
  thinCurve,
  type CurvePoint,
} from "../../app/algorithms/substitution/results";
import {
  idleRun,
  STOP_REASON,
  type SearchRun,
} from "../../app/algorithms/substitution/searchRun";
import {
  PRACTICE_CIPHERTEXT,
  PRACTICE_KEY,
  PRACTICE_PASSAGE,
} from "../../app/algorithms/substitution/practice";
import { encryptSubstitution } from "../../app/engine/substitution";
import { prepareText } from "../../app/engine/substitution-search";
import type { RestartResult } from "../../app/engine/substitution-search";
// The input panel's stylesheet holds the dialog's overlay. The page loads it, so a panel test loads it too.
import "../../app/ui/input/input.css";

function scorePoints(count: number): CurvePoint[] {
  return Array.from({ length: count }, (_, i) => ({
    x: i,
    y: -300 + (i % 37) * 0.5,
  }));
}

function drawnCount(): number {
  const path = document.querySelector("path.score-curve__line");
  return Number(path?.getAttribute("data-drawn") ?? "-1");
}

describe("the score curve", () => {
  test("3000 progress points are decimated to at most 500 drawn points", async () => {
    await render(
      <ScoreCurve points={scorePoints(3000)} markers={[]} bestScore={-250} />,
    );
    const drawn = drawnCount();
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThanOrEqual(500);
    expect(drawn).toBe(500);
  });

  test("decimation keeps the first and the last point", () => {
    const points = scorePoints(3000);
    const kept = decimate(points, 500);
    expect(kept.length).toBeLessThanOrEqual(500);
    expect(kept[0]).toEqual(points[0]);
    expect(kept[kept.length - 1]).toEqual(points[points.length - 1]);
  });

  test("each restart boundary draws a marker labelled with its number", async () => {
    await render(
      <ScoreCurve
        points={scorePoints(10)}
        markers={[
          { x: 0, restart: 1 },
          { x: 4, restart: 2 },
        ]}
        bestScore={-250}
      />,
    );
    const labels = Array.from(
      document.querySelectorAll(".score-curve__marker-label"),
    ).map((el) => el.textContent?.trim());
    expect(labels).toEqual(["Restart 1", "Restart 2"]);
    expect(document.querySelectorAll("line.score-curve__marker").length).toBe(
      2,
    );
  });

  test("with no points the curve shows its empty copy and no path", async () => {
    await render(<ScoreCurve points={[]} markers={[]} bestScore={null} />);
    await expect
      .element(
        page.getByText(
          "The curve appears here once the search has scored a swap.",
        ),
      )
      .toBeVisible();
    expect(document.querySelector("path.score-curve__line")).toBeNull();
  });

  test("the curve has a visually hidden summary with the final best score", async () => {
    await render(
      <ScoreCurve points={scorePoints(20)} markers={[]} bestScore={-123.44} />,
    );
    const summary = document.querySelector("figcaption");
    expect(summary?.textContent).toBe("Best score so far: -123.4.");
    expect(summary?.className).toContain("visually-hidden");
  });
});

describe("the shape of the finished curve", () => {
  // Each restart climbs 100 accepted swaps, then tries 400 more that gain nothing.
  const long = Array.from({ length: 20 }, (_, r): RestartResult => ({
    restart: r + 1,
    seed: r,
    startKey: PRACTICE_KEY,
    startScore: -300,
    bestKey: PRACTICE_KEY,
    bestScore: -200,
    evaluations: 501,
    swapsTried: 500,
    acceptedSwaps: 100,
    swaps: Array.from({ length: 100 }, (_s, i) => ({
      a: "A",
      b: "B",
      tried: i + 1,
      before: -300 + i,
      after: -299 + i,
    })),
    swapLogTruncated: false,
    noClimb: null,
  }));

  test("thinning keeps where every restart ends and starts, so each drop is vertical", () => {
    const { points } = restartSeries(long);
    expect(points.length).toBeGreaterThan(500);
    const drawn = thinCurve(points);
    expect(drawn.length).toBeLessThanOrEqual(500);
    let drops = 0;
    for (let i = 1; i < drawn.length; i++) {
      const [from, to] = [drawn[i - 1]!, drawn[i]!];
      if (to.y < from.y) {
        drops += 1;
        expect(to.x).toBe(from.x);
      }
    }
    expect(drops).toBe(19);
  });

  test("the line is drawn as steps, never as a slope", async () => {
    const { points, markers } = restartSeries(long);
    await render(
      <ScoreCurve points={points} markers={markers} bestScore={-200} />,
    );
    const d =
      document.querySelector("path.score-curve__line")?.getAttribute("d") ?? "";
    const at = d
      .slice(1)
      .split("L")
      .map((pair) => pair.split(",").map(Number));
    expect(at.length).toBeGreaterThan(100);
    for (let i = 1; i < at.length; i++) {
      const [x0, y0] = at[i - 1]!;
      const [x1, y1] = at[i]!;
      expect(x0 === x1 || y0 === y1).toBe(true);
    }
  });

  test("crowded restarts show their numbers in a row headed Restart", async () => {
    const { points, markers } = restartSeries(long);
    await render(
      <ScoreCurve points={points} markers={markers} bestScore={-200} />,
    );
    const labels = Array.from(
      document.querySelectorAll(".score-curve__marker-label"),
    ).map((el) => el.textContent);
    expect(labels.slice(0, 2)).toEqual(["Restart", "1"]);
  });
});

// A candidate key other than the practice key: the practice key rotated one place. It is a rearrangement.
const OTHER_KEY = PRACTICE_KEY.slice(1) + PRACTICE_KEY.charAt(0);
const PLAIN_TEXT = `${PRACTICE_PASSAGE} ${PRACTICE_PASSAGE}`;
const LONG_CIPHER = encryptSubstitution(PLAIN_TEXT, PRACTICE_KEY);

function restart(
  index: number,
  bestKey: string,
  bestScore: number,
): RestartResult {
  return {
    restart: index,
    seed: index,
    startKey: bestKey,
    startScore: bestScore - 20,
    bestKey,
    bestScore,
    evaluations: 11,
    swapsTried: 10,
    acceptedSwaps: 0,
    swaps: [],
    swapLogTruncated: false,
    noClimb: null,
  };
}

// Restarts of decreasing score, the first best, with the rotated key on each. The keys are real rearrangements.
function restarts(count: number, bestKey: string): RestartResult[] {
  return Array.from({ length: count }, (_, i) =>
    restart(i + 1, i === 0 ? bestKey : OTHER_KEY, -250 - i),
  );
}

function finishedRun(
  list: RestartResult[],
  bestKey: string,
  bestScore: number,
): SearchRun {
  return {
    ...idleRun("finished", ""),
    jobId: 1,
    requestedRestarts: list.length,
    restarts: list,
    finished: {
      bestCandidate: { key: bestKey, score: bestScore, restart: 1 },
      restarts: list.length,
      totalLetters: 400,
      scoredLetters: 400,
      truncated: false,
      compareKey: null,
      compareScore: null,
    },
  };
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

function panel(
  run: SearchRun,
  extra: Partial<Parameters<typeof ResultsPanel>[0]> = {},
) {
  return (
    <ResultsPanel
      run={run}
      breakText={PRACTICE_CIPHERTEXT}
      letterCount={400}
      keyUsed={null}
      practiceKey={null}
      onUseKey={() => undefined}
      {...extra}
    />
  );
}

describe("the results panel", () => {
  test("the best key is labelled Best key so far and is never called solved, correct or the true key", async () => {
    await render(panel(finishedRun(restarts(3, OTHER_KEY), OTHER_KEY, -240)));
    await expect
      .element(page.getByText("Best key so far", { exact: false }))
      .toBeVisible();
    expect(bodyText()).toContain("Best so far");
    const lower = bodyText().toLowerCase();
    expect(lower).not.toContain("solved");
    expect(lower).not.toContain("correct");
    expect(lower).not.toContain("true key");
  });

  test("the ranked restarts show the Restart and Score columns and the score explanation", async () => {
    await render(panel(finishedRun(restarts(3, OTHER_KEY), OTHER_KEY, -240)));
    const headers = Array.from(
      document.querySelectorAll("table.ranked-table thead th"),
    ).map((th) => th.textContent?.trim());
    expect(headers).toContain("Restart");
    expect(headers).toContain("Score");
    expect(bodyText()).toContain("Sum of log10 probabilities");
  });

  test("with 4 restarts the table shows 4 rows and no Show all control", async () => {
    await render(panel(finishedRun(restarts(4, OTHER_KEY), OTHER_KEY, -240)));
    expect(
      document.querySelectorAll("table.ranked-table tbody tr").length,
    ).toBe(4);
    expect(
      Array.from(document.querySelectorAll("button")).some((button) =>
        button.textContent?.startsWith("Show all"),
      ),
    ).toBe(false);
  });

  test("with more than 10 restarts the table shows the top 10 until Show all is pressed", async () => {
    await render(panel(finishedRun(restarts(12, OTHER_KEY), OTHER_KEY, -240)));
    expect(
      document.querySelectorAll("table.ranked-table tbody tr").length,
    ).toBe(10);
    await page.getByRole("button", { name: "Show all 12 restarts" }).click();
    expect(
      document.querySelectorAll("table.ranked-table tbody tr").length,
    ).toBe(12);
  });

  test("after Stop the results say Partial and list the restarts that finished", async () => {
    const stopped: SearchRun = {
      ...idleRun("stopped", PRACTICE_CIPHERTEXT),
      jobId: 1,
      requestedRestarts: 20,
      restarts: restarts(2, OTHER_KEY),
      reason: STOP_REASON,
    };
    await render(panel(stopped));
    await expect
      .element(page.getByText("Partial. Cancelled after 2 of 20 restarts."))
      .toBeVisible();
    expect(
      document.querySelectorAll("table.ranked-table tbody tr").length,
    ).toBe(2);
  });

  test("a text over 400 letters says the best text decrypts all of its letters", async () => {
    const letters = prepareText(LONG_CIPHER).totalLetters;
    expect(letters).toBeGreaterThan(400);
    await render(
      panel(finishedRun(restarts(3, PRACTICE_KEY), PRACTICE_KEY, -240), {
        breakText: LONG_CIPHER,
        letterCount: letters,
      }),
    );
    await expect
      .element(
        page.getByText(
          `The best text decrypts all ${letters} letters with this key.`,
        ),
      )
      .toBeVisible();
    // The best text is the whole input decrypted with the best key, not only the scored letters.
    const text = document.querySelector("section.search-results__text");
    expect(text?.textContent).toBe(PLAIN_TEXT);
  });

  test("Check the top key reveals the key on a match and says so on a mismatch, without calling it correct", async () => {
    const practice = {
      practiceKey: PRACTICE_KEY,
      breakText: PRACTICE_CIPHERTEXT,
    };
    await render(
      panel(finishedRun(restarts(2, PRACTICE_KEY), PRACTICE_KEY, -240), {
        ...practice,
      }),
    );
    await page.getByRole("button", { name: "Check the top key" }).click();
    await expect
      .element(
        page.getByText(
          "The top key is the practice key, for the 23 letters that occur in the practice text. The key is revealed.",
        ),
      )
      .toBeVisible();
    await expect
      .element(page.getByText(`The practice key is ${PRACTICE_KEY}.`))
      .toBeVisible();
  });

  test("a mismatched top key says so and keeps the practice key hidden", async () => {
    await render(
      panel(finishedRun(restarts(2, OTHER_KEY), OTHER_KEY, -240), {
        practiceKey: PRACTICE_KEY,
        breakText: PRACTICE_CIPHERTEXT,
      }),
    );
    await page.getByRole("button", { name: "Check the top key" }).click();
    await expect
      .element(
        page.getByText(
          `The top key is not the practice key. Its score is -240.0.`,
        ),
      )
      .toBeVisible();
    expect(bodyText()).not.toContain(`The practice key is ${PRACTICE_KEY}`);
    expect(bodyText().toLowerCase()).not.toContain("correct");
  });

  test("the give-up control is absent for learner text, and in practice the key appears only after confirmation", async () => {
    await render(panel(idleRun("idle", "")));
    expect(
      Array.from(document.querySelectorAll("button")).some(
        (button) =>
          button.textContent?.trim() === "Give up and show the practice key",
      ),
    ).toBe(false);
  });

  test("in practice mode the give-up control shows the key only after the confirmation", async () => {
    await render(
      panel(idleRun("idle", ""), {
        practiceKey: PRACTICE_KEY,
        breakText: PRACTICE_CIPHERTEXT,
      }),
    );
    expect(bodyText()).not.toContain(PRACTICE_KEY);
    await page
      .getByRole("button", { name: "Give up and show the practice key" })
      .click();
    await expect
      .element(page.getByText("Show the practice key?"))
      .toBeVisible();
    expect(bodyText()).not.toContain(PRACTICE_KEY);
    await page.getByRole("button", { name: "Show the key" }).click();
    await expect
      .element(page.getByText(`The practice key is ${PRACTICE_KEY}.`))
      .toBeVisible();
    await expect
      .element(
        page.getByText("J, X and Z do not occur in the practice text", {
          exact: false,
        }),
      )
      .toBeVisible();
  });
});

describe("the search runner with a short text", () => {
  test("Run search is disabled below four letters and the reason is shown", async () => {
    await render(
      <SearchRunner
        run={idleRun("idle", "")}
        letterCount={3}
        onRun={() => undefined}
        onStop={() => undefined}
      />,
    );
    const run = page.getByRole("button", { name: "Run search" });
    await expect.element(run).toBeDisabled();
    await expect
      .element(
        page.getByText(
          "Run search needs at least four letters in the break text, because the score reads four-letter groups.",
        ),
      )
      .toBeVisible();
  });

  test("a text of four letters can run the search", async () => {
    await render(
      <SearchRunner
        run={idleRun("idle", "")}
        letterCount={4}
        onRun={() => undefined}
        onStop={() => undefined}
      />,
    );
    await expect
      .element(page.getByRole("button", { name: "Run search" }))
      .toBeEnabled();
  });
});

test("restarts that reach the same text with different keys say why the score ties", async () => {
  // J and X never occur in the practice passage, so swapping their cipher letters changes nothing.
  const letters = PRACTICE_KEY.split("");
  [letters[9], letters[23]] = [letters[23]!, letters[9]!];
  const list = [
    restart(1, PRACTICE_KEY, -240),
    restart(2, letters.join(""), -240),
    restart(3, OTHER_KEY, -300),
  ];
  await render(panel(finishedRun(list, PRACTICE_KEY, -240)));
  await expect
    .element(
      page.getByText(
        "2 restarts reached the same text. Their keys differ only for letters that do not occur in it, so the score cannot tell them apart.",
      ),
    )
    .toBeVisible();
});
