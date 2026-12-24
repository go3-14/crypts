// The substitution search results (plan 03-25): the score curve, the results panel with the best text and key,
// the ranked restarts, the partial and long-text states, the check of the top key and the give-up control.
import { describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { ScoreCurve } from "../../app/algorithms/substitution/ui/ScoreCurve";
import {
  decimate,
  type CurvePoint,
} from "../../app/algorithms/substitution/results";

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
