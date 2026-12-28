// The shared score curve (app/ui/analysis/ScoreCurve.tsx). Its copy is passed in as props. With no props it shows the
// substitution search's wording, and each prop replaces its own string and nothing else.
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { ScoreCurve } from "../../app/ui/analysis/ScoreCurve";
import type { CurveMarker, CurvePoint } from "../../app/ui/analysis/curve";

// Twenty points over a wide x range, with one marker at the start, so the single restart label has room.
const POINTS: readonly CurvePoint[] = Array.from({ length: 20 }, (_, i) => ({
  x: i,
  y: -300 + i,
}));
const MARKERS: readonly CurveMarker[] = [{ x: 0, restart: 1 }];

function text(selector: string): string {
  return document.querySelector(selector)?.textContent ?? "";
}

describe("the shared score curve copy", () => {
  test("with no copy props it shows the substitution wording", async () => {
    await render(
      <ScoreCurve points={POINTS} markers={MARKERS} bestScore={-280} />,
    );
    expect(text(".field-label")).toBe("Score by swap");
    expect(text(".score-curve__y-label")).toBe(
      "Score (higher is closer to English)",
    );
    expect(text("text.score-curve__axis")).toBe("Swaps tried");
    expect(text(".score-curve__marker-label")).toBe("Restart 1");
  });

  test("the empty state shows the default copy", async () => {
    await render(<ScoreCurve points={[]} markers={[]} bestScore={null} />);
    expect(text(".score-curve")).toBe(
      "The curve appears here once the search has scored a swap.",
    );
  });

  test("each copy prop replaces its own string", async () => {
    await render(
      <ScoreCurve
        points={POINTS}
        markers={MARKERS}
        bestScore={-280}
        title="Fit by flip"
        xLabel="Flips tried"
        yLabel="Fit to the language"
        markerLabel="Round"
      />,
    );
    expect(text(".field-label")).toBe("Fit by flip");
    expect(text(".score-curve__y-label")).toBe("Fit to the language");
    expect(text("text.score-curve__axis")).toBe("Flips tried");
    expect(text(".score-curve__marker-label")).toBe("Round 1");
  });

  test("the empty state shows the emptyCopy prop", async () => {
    await render(
      <ScoreCurve
        points={[]}
        markers={[]}
        bestScore={null}
        emptyCopy="Waiting for the first flip."
      />,
    );
    expect(text(".score-curve")).toBe("Waiting for the first flip.");
  });

  test("the substitution copy does not leak into a page that overrides it", async () => {
    await render(
      <ScoreCurve
        points={POINTS}
        markers={MARKERS}
        bestScore={-280}
        title="Fit by flip"
        xLabel="Flips tried"
        yLabel="Fit to the language"
        markerLabel="Round"
      />,
    );
    expect(document.body.textContent).not.toContain("Score by swap");
    expect(document.body.textContent).not.toContain("Swaps tried");
    expect(document.body.textContent).not.toContain("Restart 1");
  });
});
