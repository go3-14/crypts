// The shared score curve (app/ui/analysis/ScoreCurve.tsx). Its copy is passed in as props. With no props it shows the
// substitution search's wording, and each prop replaces its own string and nothing else.
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { placeLabel, ScoreCurve } from "../../app/ui/analysis/ScoreCurve";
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

describe("marker labels stay inside the chart", () => {
  test("a label that would run past the left edge starts at the edge", () => {
    // The head label "Candidate" ends 12px left of the plot, so it would start at about -10px.
    expect(placeLabel(60, "Candidate", "end", 320)).toEqual({
      x: 0,
      anchor: "start",
    });
  });

  test("a centred number at the first restart starts at the edge, not half outside", () => {
    expect(placeLabel(72, "1", "middle", 320)).toEqual({
      x: 72,
      anchor: "middle",
    });
    expect(placeLabel(2, "12", "middle", 320)).toEqual({
      x: 0,
      anchor: "start",
    });
  });

  test("a label that would run past the right edge ends at the edge", () => {
    expect(placeLabel(315, "Candidate 20", "start", 320)).toEqual({
      x: 320,
      anchor: "end",
    });
  });

  test("a label that fits keeps its anchor and place", () => {
    expect(placeLabel(150, "Candidate 4", "start", 320)).toEqual({
      x: 150,
      anchor: "start",
    });
  });

  test("the head label of a chart with many restarts is drawn inside the svg", async () => {
    const markers: CurveMarker[] = Array.from({ length: 20 }, (_, i) => ({
      x: i,
      restart: i + 1,
    }));
    await render(
      <ScoreCurve
        points={POINTS}
        markers={markers}
        bestScore={-280}
        markerLabel="Candidate"
      />,
    );
    const head = Array.from(
      document.querySelectorAll<SVGTextElement>(".score-curve__marker-label"),
    ).find((node) => node.textContent === "Candidate");
    expect(head).toBeDefined();
    expect(Number(head!.getAttribute("x"))).toBeGreaterThanOrEqual(0);
  });

  test("the head label shares the row of the restart numbers, inside the svg (C-10)", async () => {
    const markers: CurveMarker[] = Array.from({ length: 20 }, (_, i) => ({
      x: i,
      restart: i + 1,
    }));
    await render(
      <ScoreCurve
        points={POINTS}
        markers={markers}
        bestScore={-280}
        markerLabel="Candidate"
      />,
    );
    const rows = new Set(
      Array.from(
        document.querySelectorAll<SVGTextElement>(".score-curve__marker-label"),
        (node) => Number(node.getAttribute("y")),
      ),
    );
    // The head label used to sit 22px above the plot, and the numbers 8px. Both now share one row, 20px down.
    expect(rows).toEqual(new Set([20]));
  });
});
