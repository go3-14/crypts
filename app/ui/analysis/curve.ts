// The score curve's data and thinning (plan 03-25, UI-SPEC C42), shared by every search page. It holds no
// algorithm rules and no React, so the curve of any search can use it. Thinning keeps the corners of each restart.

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
