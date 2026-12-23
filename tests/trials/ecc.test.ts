import { createECDH } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  arrayTrace,
  type CurvePane,
  type CurvePoint,
  parsePointLabel,
  pointLabel,
  tapeValue,
  type Step,
  type TapePane,
  traceViolations,
} from "../../app/trace/index";
import {
  buildToyEccTrace,
  ECC_LINE_IDS,
  isOnCurve,
  P256,
  p256MultiplyG,
} from "./traces/eccTrace";

const P256_3G_X =
  "5ecbe4d1a6330a44c8f7ef951d4bf165e6c6b721efada985fb41661bc6e7fd6c";
const P256_3G_Y =
  "8734640c4998ff7e374b06ce1a64a2ecd82ab036384fb83d9a79b127a27d5032";

// The points of the curve pane as the test reads them: [x, y] as numbers on the toy curve, and
// null for infinity. A point not computed yet is an error here, because no trial trace has one.
type NumericPoint = readonly [number, number] | null;

function rawPoints(step: Step): readonly CurvePoint[] {
  const pane = step.panes.find(
    (candidate): candidate is CurvePane => candidate.kind === "curve",
  );
  if (pane === undefined) {
    throw new Error(`step ${step.id} has no curve pane`);
  }
  return pane.points;
}

function curvePoints(step: Step): readonly NumericPoint[] {
  return rawPoints(step).map((point): NumericPoint => {
    if (point === null) {
      throw new Error(`step ${step.id} has a point not computed yet`);
    }
    if (point === "infinity") {
      return null;
    }
    return [Number(point.x), Number(point.y)];
  });
}

function slopesOf(step: Step): readonly (number | null)[] {
  const pane = step.panes.find((candidate) => candidate.id === "slopes");
  if (pane === undefined || pane.kind !== "words") {
    throw new Error(`step ${step.id} has no slopes pane`);
  }
  return pane.cells;
}

// Modular arithmetic on the toy curve with plain numbers, independent of the trial code.
const P = 17;
const mod = (value: number): number => ((value % P) + P) % P;
const onToyCurve = (x: number, y: number): boolean =>
  mod(y * y) === mod(x * x * x + 2 * x + 2);

describe("ECC trial: toy curve y^2 = x^3 + 2x + 2 mod 17", () => {
  it("gives 2G = (6, 3) and 3G = (10, 6)", () => {
    const steps = buildToyEccTrace(3);
    expect(curvePoints(steps[steps.length - 1] as Step)).toEqual([
      [5, 1],
      [6, 3],
      [10, 6],
    ]);
  });

  it("gives 19G as the point at infinity, and the trace for 19 ends with a null point", () => {
    const steps = buildToyEccTrace(19);
    expect(steps).toHaveLength(19);
    const points = curvePoints(steps[steps.length - 1] as Step);
    expect(points).toHaveLength(19);
    expect(points[17]).toEqual([5, 16]);
    expect(points[18]).toBeNull();
  });

  it("reports zero violations from traceViolations on the scalar 3 trace, curve pane included", () => {
    const steps = buildToyEccTrace(3);
    const trace = arrayTrace(steps, [
      { id: "ecc", title: "Toy curve", start: 0, length: steps.length },
    ]);
    expect(traceViolations(trace, ECC_LINE_IDS)).toEqual([]);
  });

  it("reports zero violations from traceViolations on the scalar 19 trace too", () => {
    const steps = buildToyEccTrace(19);
    const trace = arrayTrace(steps, [
      { id: "ecc", title: "Toy curve", start: 0, length: steps.length },
    ]);
    expect(traceViolations(trace, ECC_LINE_IDS)).toEqual([]);
  });

  it("checks each of the 18 additions for 19G: curve equation, slope and result", () => {
    const steps = buildToyEccTrace(19);
    const G = curvePoints(steps[0] as Step)[0];
    expect(G).toEqual([5, 1]);
    let checked = 0;
    for (let j = 1; j < steps.length; j++) {
      const step = steps[j] as Step;
      const before = curvePoints(steps[j - 1] as Step);
      const after = curvePoints(step);
      const prev = before[j - 1] ?? null;
      const result = after[j] ?? null;
      const slope = slopesOf(step)[j - 1] ?? null;
      const [gx, gy] = G as [number, number];

      if (prev === null) {
        throw new Error(`addition ${j} starts from infinity`);
      }
      const [x1, y1] = prev;
      if (result === null) {
        // The sum is infinity when the points are opposite, so the slope is not drawn.
        expect(slope).toBeNull();
        expect(x1).toBe(gx);
        expect(mod(y1 + gy)).toBe(0);
      } else {
        const [x3, y3] = result;
        expect(onToyCurve(x3, y3)).toBe(true);
        expect(slope).not.toBeNull();
        const lambda = slope as number;
        if (x1 === gx && y1 === gy) {
          // Tangent: 2 y1 lambda = 3 x1^2 + a
          expect(mod(2 * y1 * lambda)).toBe(mod(3 * x1 * x1 + 2));
        } else {
          // Chord: lambda (x2 - x1) = y2 - y1
          expect(mod(lambda * (gx - x1))).toBe(mod(gy - y1));
        }
        expect(x3).toBe(mod(lambda * lambda - x1 - gx));
        expect(y3).toBe(mod(lambda * (x1 - x3) - y1));
      }
      checked++;
    }
    expect(checked).toBe(18);
  });

  it("uses the chord and tangent slopes 13 (tangent at G) and 2 (chord from 2G and G)", () => {
    const steps = buildToyEccTrace(3);
    expect(slopesOf(steps[1] as Step)).toEqual([13]);
    expect(slopesOf(steps[2] as Step)).toEqual([13, 2]);
  });
});

describe("ECC trial: P-256 3G with node:crypto as the oracle", () => {
  it("computes 3G with the published x and y coordinates", () => {
    const point = p256MultiplyG(3n);
    expect(point.x.toString(16).padStart(64, "0")).toBe(P256_3G_X);
    expect(point.y.toString(16).padStart(64, "0")).toBe(P256_3G_Y);
  });

  it("matches the uncompressed public key of the scalar 3 from node:crypto createECDH", () => {
    const point = p256MultiplyG(3n);
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(Buffer.from(`${"00".repeat(31)}03`, "hex"));
    const oracle = ecdh.getPublicKey(undefined, "uncompressed");
    expect(oracle[0]).toBe(0x04);
    expect(oracle.subarray(1, 33).toString("hex")).toBe(
      point.x.toString(16).padStart(64, "0"),
    );
    expect(oracle.subarray(33).toString("hex")).toBe(
      point.y.toString(16).padStart(64, "0"),
    );
  });

  it("puts 3G on the P-256 curve", () => {
    expect(isOnCurve(P256, p256MultiplyG(3n))).toBe(true);
  });
});

describe("ECC trial: point shape of the curve pane (toy curve and P-256)", () => {
  it("labels the toy-curve points as (x,y) and infinity as O, and reads them back", () => {
    const steps = buildToyEccTrace(19);
    const values = rawPoints(steps[steps.length - 1] as Step);
    const labels = values.map((value) => pointLabel(value));
    expect(labels[0]).toBe("(5,1)");
    expect(labels[1]).toBe("(6,3)");
    expect(labels[2]).toBe("(10,6)");
    expect(labels[17]).toBe("(5,16)");
    expect(labels[18]).toBe("O");
    labels.forEach((label, index) => {
      expect(parsePointLabel(label as string)).toEqual(values[index]);
    });
  });

  it("keeps not-yet-computed (undefined label) apart from infinity (O)", () => {
    expect(pointLabel(null)).toBeUndefined();
    expect(pointLabel("infinity")).toBe("O");
  });

  it("holds the 256-bit P-256 coordinates as a label in a tape cell and reads them back", () => {
    const point = p256MultiplyG(3n);
    const label = pointLabel({ x: point.x, y: point.y });
    expect(label).toBeDefined();
    const x = point.x.toString();
    const y = point.y.toString();
    expect(label).toBe(`(${x},${y})`);
    expect(x.length).toBeGreaterThanOrEqual(76);
    const pane: TapePane = {
      kind: "tape",
      id: "point",
      label: "3G on P-256",
      role: "state",
      format: "char",
      cells: [label as string],
    };
    const read = tapeValue(pane, 0);
    expect(typeof read).toBe("string");
    expect(parsePointLabel(read as string)).toEqual({ x: point.x, y: point.y });
  });
});
