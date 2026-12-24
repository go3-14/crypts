// Pure helpers for the substitution search results (plan 03-25): the score curve, the ranked restarts, the
// best text and key so far, and the check of the top key. No React and no DOM, so each helper is tested in
// Node. The curve counts swaps across the whole run, the same way the worker reports them.
import { decryptSubstitution } from "../../engine/substitution";
import type { RestartResult } from "../../engine/substitution-search";
import type { SearchRun } from "./searchRun";
import { totalSwaps } from "./searchRun";

// The most points the page draws on the curve (UI-SPEC C42).
export const CURVE_POINT_LIMIT = 500;

export interface CurvePoint {
  readonly x: number;
  readonly y: number;
  // Set on the first and last point of a restart. Thinning never drops them, or the drop would be drawn as a slope.
  readonly corner?: true;
}

// A dashed marker where a restart begins, at the number of swaps tried before it.
export interface CurveMarker {
  readonly x: number;
  readonly restart: number;
}

export interface CurveSeries {
  readonly points: readonly CurvePoint[];
  readonly markers: readonly CurveMarker[];
}

// Keeps at most limit items, evenly spaced. The first and the last item are always kept. The limit must be
// at least 2, which the curve always passes.
export function decimate<T>(
  items: readonly T[],
  limit: number = CURVE_POINT_LIMIT,
): T[] {
  if (items.length <= limit) return [...items];
  const last = items.length - 1;
  const kept: T[] = [];
  for (let i = 0; i < limit; i++) {
    const item = items[Math.round((i * last) / (limit - 1))];
    if (item !== undefined) kept.push(item);
  }
  return kept;
}

// Thins a curve to at most limit points. The corners of every restart stay, and the rest are spaced evenly.
export function thinCurve(
  points: readonly CurvePoint[],
  limit: number = CURVE_POINT_LIMIT,
): CurvePoint[] {
  if (points.length <= limit) return [...points];
  const corners = points.filter((point) => point.corner === true).length;
  const room = limit - corners;
  if (corners === 0 || room < 2) return decimate(points, limit);
  const kept = new Set(
    decimate(
      points.filter((point) => point.corner !== true),
      room,
    ),
  );
  return points.filter((point) => point.corner === true || kept.has(point));
}

// The curve of the finished restarts. Each restart starts counting swaps where the last one stopped, so its
// first point sits at its start score. Between two restarts the line drops from the last best score to the
// next start score, which is how the restart drop shows. There is one point for
// each accepted swap, and the chart draws it as a step, because the score holds until the next accepted swap. A
// restart whose accepted swaps were cut from the log steps to its best score at its end.
export function restartSeries(restarts: readonly RestartResult[]): CurveSeries {
  const points: CurvePoint[] = [];
  const markers: CurveMarker[] = [];
  let offset = 0;
  for (const restart of restarts) {
    markers.push({ x: offset, restart: restart.restart });
    points.push({ x: offset, y: restart.startScore, corner: true });
    for (const swap of restart.swaps) {
      points.push({ x: offset + swap.tried, y: swap.after });
    }
    const end = offset + restart.swapsTried;
    points.push({ x: end, y: restart.bestScore, corner: true });
    offset = end;
  }
  return { points, markers };
}

// The curve for the run as it stands, or null when there is nothing to draw yet. While the search runs, the
// live points are the source, and a marker shows the restart in progress. After it ends, the curve comes from
// the finished restarts, so the drop at each restart is drawn from the restart records.
export function curveOf(run: SearchRun): CurveSeries | null {
  if (run.status === "running") {
    if (run.progress === null) return null;
    const markers = [...restartSeries(run.restarts).markers];
    if (run.progress.restart > run.restarts.length) {
      markers.push({
        x: totalSwaps(run.restarts),
        restart: run.progress.restart,
      });
    }
    return {
      points: run.points.map((point) => ({ x: point.swaps, y: point.score })),
      markers,
    };
  }
  if (run.restarts.length === 0) return null;
  return restartSeries(run.restarts);
}

// The restarts sorted by best score, the highest first. A tie keeps the earlier restart first, the same rule
// the engine uses for the best candidate.
export function sortRestarts(
  restarts: readonly RestartResult[],
): RestartResult[] {
  return [...restarts].sort(
    (a, b) => b.bestScore - a.bestScore || a.restart - b.restart,
  );
}

export interface RankedRestart {
  readonly restart: number;
  readonly rank: number;
  readonly key: string;
  readonly score: number;
  // The break text decrypted with this key. The table cuts it to its preview length.
  readonly preview: string;
}

export function rankRestarts(
  restarts: readonly RestartResult[],
  breakText: string,
): RankedRestart[] {
  return sortRestarts(restarts).map((restart, index) => ({
    restart: restart.restart,
    rank: index + 1,
    key: restart.bestKey,
    score: restart.bestScore,
    preview: decryptSubstitution(breakText, restart.bestKey),
  }));
}

export interface BestSoFar {
  readonly key: string;
  readonly score: number;
}

// The best key the run has so far. A finished run gives its best candidate. A running search gives the best
// over every restart so far. A stopped search gives the best of the restarts it finished, and nothing when it
// finished none.
export function bestOf(run: SearchRun): BestSoFar | null {
  if (run.status === "finished" && run.finished !== null) {
    return {
      key: run.finished.bestCandidate.key,
      score: run.finished.bestCandidate.score,
    };
  }
  if (run.status === "running") {
    if (run.progress === null) return null;
    return { key: run.progress.bestKey, score: run.progress.bestScore };
  }
  const top = sortRestarts(run.restarts)[0];
  return top === undefined ? null : { key: top.bestKey, score: top.bestScore };
}

// The restarts whose key turns the break text into the same text as the top key, the top one included, and
// whether their keys are all equal. Keys that give the same text can differ only for letters that never occur.
export function sameTextAsTop(ranked: readonly RankedRestart[]): {
  count: number;
  keysDiffer: boolean;
} {
  const top = ranked[0];
  if (top === undefined) return { count: 0, keysDiffer: false };
  const same = ranked.filter((row) => row.preview === top.preview);
  return {
    count: same.length,
    keysDiffer: same.some((row) => row.key !== top.key),
  };
}

// The cipher letters the practice ciphertext uses, as capitals.
function lettersIn(text: string): Set<string> {
  const letters = new Set<string>();
  for (const ch of text.toUpperCase()) {
    if (ch >= "A" && ch <= "Z") letters.add(ch);
  }
  return letters;
}

export interface TopKeyCheck {
  // True when the top key agrees with the practice key on every letter that occurs in the text.
  readonly match: boolean;
  // How many plain letters the check compared, the ones that occur in the practice text.
  readonly compared: number;
}

// Compares the top key with the practice key, for the letters that occur in the practice ciphertext only. A
// letter that never occurs leaves no trace in the ciphertext, so the check does not count it. Keys are in
// encryption order: index is the plain letter and the value is its cipher letter.
export function checkTopKey(
  topKey: string,
  practiceKey: string,
  practiceCiphertext: string,
): TopKeyCheck {
  const occurring = lettersIn(practiceCiphertext);
  let compared = 0;
  let match = true;
  for (let plain = 0; plain < 26; plain++) {
    const cipher = practiceKey.charAt(plain);
    if (!occurring.has(cipher)) continue;
    compared += 1;
    if (topKey.charAt(plain) !== cipher) match = false;
  }
  return { match, compared };
}

// The plain letters that never occur in the practice text, in alphabet order. No attack can recover them.
export function absentPlainLetters(
  practiceKey: string,
  practiceCiphertext: string,
): string[] {
  const occurring = lettersIn(practiceCiphertext);
  const absent: string[] = [];
  for (let plain = 0; plain < 26; plain++) {
    if (!occurring.has(practiceKey.charAt(plain))) {
      absent.push(String.fromCharCode(65 + plain));
    }
  }
  return absent;
}

// The number of letters a key shares with another key, position by position.
export function matchingLetters(a: string, b: string): number {
  let same = 0;
  for (let i = 0; i < 26; i++) {
    if (a.charAt(i) === b.charAt(i)) same += 1;
  }
  return same;
}
