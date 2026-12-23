// ECC trial. Two parts. The toy curve y^2 = x^3 + 2x + 2 mod 17 is traced one addition per step,
// and each step shows the points so far in the trial-only curve pane, plus the slope of the chord
// or tangent. P-256 is checked by plain BigInt affine arithmetic, with node:crypto used only as the
// oracle in the test file, so this file stays self-contained.
import type { CellRef, Link } from "../../../app/trace/index";
import type { CurvePoint, CurvePane, TrialStep } from "./curvePane";

export const ECC_LINE_IDS: ReadonlySet<string> = new Set(["init", "add"]);

export interface Curve {
  readonly p: bigint;
  readonly a: bigint;
  readonly b: bigint;
}

// An affine point with bigint coordinates, or null for the point at infinity.
export type AffinePoint = { readonly x: bigint; readonly y: bigint } | null;

export const TOY_CURVE: Curve = { p: 17n, a: 2n, b: 2n };
export const TOY_GENERATOR: AffinePoint = { x: 5n, y: 1n };

// NIST P-256 parameters (FIPS 186-4, D.1.2.3). Each value is written as eight 32-bit words.
export const P256: Curve = {
  p: BigInt(
    "0x" +
      [
        "ffffffff",
        "00000001",
        "00000000",
        "00000000",
        "00000000",
        "ffffffff",
        "ffffffff",
        "ffffffff",
      ].join(""),
  ),
  a: BigInt(
    "0x" +
      [
        "ffffffff",
        "00000001",
        "00000000",
        "00000000",
        "00000000",
        "ffffffff",
        "ffffffff",
        "fffffffc",
      ].join(""),
  ),
  b: BigInt(
    "0x" +
      [
        "5ac635d8",
        "aa3a93e7",
        "b3ebbd55",
        "769886bc",
        "651d06b0",
        "cc53b0f6",
        "3bce3c3e",
        "27d2604b",
      ].join(""),
  ),
};

export const P256_GENERATOR: AffinePoint = {
  x: BigInt(
    "0x" +
      [
        "6b17d1f2",
        "e12c4247",
        "f8bce6e5",
        "63a440f2",
        "77037d81",
        "2deb33a0",
        "f4a13945",
        "d898c296",
      ].join(""),
  ),
  y: BigInt(
    "0x" +
      [
        "4fe342e2",
        "fe1a7f9b",
        "8ee7eb4a",
        "7c0f9e16",
        "2bce3357",
        "6b315ece",
        "cbb64068",
        "37bf51f5",
      ].join(""),
  ),
};

function mod(value: bigint, p: bigint): bigint {
  const r = value % p;
  return r < 0n ? r + p : r;
}

function modPow(base: bigint, exponent: bigint, m: bigint): bigint {
  let result = 1n;
  let b = mod(base, m);
  let e = exponent;
  while (e > 0n) {
    if ((e & 1n) === 1n) {
      result = (result * b) % m;
    }
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

// Inverse modulo a prime, by Fermat's little theorem.
function inverse(value: bigint, p: bigint): bigint {
  return modPow(value, p - 2n, p);
}

export interface AddResult {
  point: AffinePoint;
  // Slope of the chord or tangent, or null when no line is drawn.
  slope: bigint | null;
  rule: "identity" | "inverse" | "tangent" | "chord";
}

// Affine addition on y^2 = x^3 + ax + b over a prime field. P and Q must be reduced.
export function addPoints(
  curve: Curve,
  P: AffinePoint,
  Q: AffinePoint,
): AddResult {
  const p = curve.p;
  if (P === null) {
    return { point: Q, slope: null, rule: "identity" };
  }
  if (Q === null) {
    return { point: P, slope: null, rule: "identity" };
  }
  if (P.x === Q.x && mod(P.y + Q.y, p) === 0n) {
    return { point: null, slope: null, rule: "inverse" };
  }
  const tangent = P.x === Q.x && P.y === Q.y;
  const slope = tangent
    ? mod((3n * P.x * P.x + curve.a) * inverse(2n * P.y, p), p)
    : mod((Q.y - P.y) * inverse(Q.x - P.x, p), p);
  const x = mod(slope * slope - P.x - Q.x, p);
  const y = mod(slope * (P.x - x) - P.y, p);
  return {
    point: { x, y },
    slope,
    rule: tangent ? "tangent" : "chord",
  };
}

// True when the point satisfies the curve equation, and null (infinity) is always on the curve.
export function isOnCurve(curve: Curve, point: AffinePoint): boolean {
  if (point === null) {
    return true;
  }
  const lhs = mod(point.y * point.y, curve.p);
  const rhs = mod(
    point.x * point.x * point.x + curve.a * point.x + curve.b,
    curve.p,
  );
  return lhs === rhs;
}

// The scalar multiple nG on P-256 by left-to-right double-and-add, with BigInt arithmetic.
export function p256MultiplyG(scalar: bigint): { x: bigint; y: bigint } {
  if (scalar <= 0n) {
    throw new RangeError("scalar must be a positive integer");
  }
  let result: AffinePoint = null;
  for (const bit of scalar.toString(2)) {
    result = addPoints(P256, result, result).point;
    if (bit === "1") {
      result = addPoints(P256, result, P256_GENERATOR).point;
    }
  }
  if (result === null) {
    throw new RangeError("the multiple is the point at infinity");
  }
  return result;
}

// The point shape that plan 22 adds to the frozen format (decided by the orchestrator). A point is
// { x, y } in bigint, the distinct infinity value, or null for a point that is not computed yet.
// The adapter reads a point as a label string: "(x,y)" in decimal, or "O" for infinity. The
// trial checks in ecc.test.ts that this shape holds the toy curve and 256-bit P-256 coordinates.
export const INFINITY_POINT = "infinity" as const;

export type PointValue =
  { readonly x: bigint; readonly y: bigint } | typeof INFINITY_POINT | null;

export function toPointValue(point: AffinePoint): PointValue {
  return point === null ? INFINITY_POINT : { x: point.x, y: point.y };
}

// The label the adapter reads for one cell. Undefined when the point is not computed yet, so
// "not yet" and infinity ("O") never share a label.
export function pointLabel(value: PointValue): string | undefined {
  if (value === null) {
    return undefined;
  }
  if (value === INFINITY_POINT) {
    return "O";
  }
  return `(${value.x.toString()},${value.y.toString()})`;
}

// The inverse of pointLabel. Throws when the label is not a point label.
export function parsePointLabel(label: string): Exclude<PointValue, null> {
  if (label === "O") {
    return INFINITY_POINT;
  }
  const match = /^\((\d+),(\d+)\)$/.exec(label);
  if (match === null || match[1] === undefined || match[2] === undefined) {
    throw new RangeError(`not a point label: ${label}`);
  }
  return { x: BigInt(match[1]), y: BigInt(match[2]) };
}

function toCurvePoint(point: AffinePoint): CurvePoint {
  return point === null ? null : [Number(point.x), Number(point.y)];
}

function cell(pane: string, index: number): CellRef {
  return { pane, cell: index };
}

// Trace of scalar * G on the toy curve by repeated addition: step j computes (j+1)G = jG + G.
// Cell i of the curve pane is (i+1)G, so the last cell is the scalar multiple. For scalar 19 the
// last point is the point at infinity.
export function buildToyEccTrace(scalar: number): TrialStep[] {
  if (!Number.isInteger(scalar) || scalar < 1) {
    throw new RangeError(`scalar must be a positive integer, got ${scalar}`);
  }
  const G = TOY_GENERATOR;
  const points: AffinePoint[] = [G];
  const slopes: (number | null)[] = [];
  const bits = Array.from(scalar.toString(2), (digit) =>
    digit === "1" ? 1 : 0,
  );

  const curvePane = (): CurvePane => ({
    kind: "curve",
    id: "curve",
    label: "points so far on y^2 = x^3 + 2x + 2 mod 17",
    role: "state",
    points: points.map(toCurvePoint),
  });
  const scalarPane = {
    kind: "words" as const,
    id: "scalar",
    label: "scalar bits, most significant first",
    role: "plain" as const,
    format: "bin" as const,
    cells: bits,
  };
  const slopePane = () => ({
    kind: "words" as const,
    id: "slopes",
    label: "slope of each chord or tangent",
    role: "state" as const,
    format: "dec" as const,
    cells: [...slopes],
  });

  const steps: TrialStep[] = [
    {
      id: "init",
      line: { listing: "toy-ecc", id: "init" },
      ran: ["init"],
      panes: [curvePane(), scalarPane, slopePane()],
      marks: [],
      links: [],
      note: "Start with G = (5, 1) on y^2 = x^3 + 2x + 2 mod 17.",
    },
  ];

  for (let j = 1; j < scalar; j++) {
    const previous = points[j - 1] ?? null;
    const result = addPoints(TOY_CURVE, previous, G);
    points.push(result.point);
    slopes.push(result.slope === null ? null : Number(result.slope));

    const ruleText =
      result.rule === "tangent"
        ? "tangent"
        : result.rule === "inverse"
          ? "inverse points, so the sum is the point at infinity"
          : "chord";
    const links: Link[] = [
      {
        to: cell("curve", j),
        from: [cell("curve", j - 1), cell("curve", 0)],
        worked: `${j + 1}G = ${j}G + G`,
      },
      {
        to: cell("slopes", j - 1),
        from: [cell("curve", j - 1), cell("curve", 0)],
        worked: `slope of the ${ruleText} line`,
      },
    ];
    steps.push({
      id: `add-${j}`,
      line: { listing: "toy-ecc", id: "add" },
      ran: ["add"],
      panes: [curvePane(), scalarPane, slopePane()],
      marks: [],
      links,
      note: `Addition ${j}: ${j + 1}G from ${j}G and G, by the ${ruleText} rule.`,
    });
  }

  return steps;
}
