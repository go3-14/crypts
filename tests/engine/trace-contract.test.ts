import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { buildVigenereTrace } from "../../app/algorithms/vigenere/trace";
import {
  VIGENERE_LISTING_ID,
  vigenereLines,
} from "../../app/algorithms/vigenere/listing";
import { encrypt } from "../../app/engine/vigenere";
import {
  arrayTrace,
  cellsOf,
  parsePointLabel,
  pointLabel,
  readCell,
  tapeValue,
  traceViolations,
} from "../../app/trace/index";
import { segmentAt, segmentStartFor } from "../../app/trace/segments";
import type {
  BitsPane,
  CurvePane,
  CurvePoint,
  GridPane,
  Link,
  Mark,
  Pane,
  Segment,
  Step,
  TapePane,
  Trace,
  WordsPane,
} from "../../app/trace/types";

const encryptIds = new Set(vigenereLines("encrypt").map((line) => line.id));
const decryptIds = new Set(vigenereLines("decrypt").map((line) => line.id));

function stepsOf(trace: Trace): Step[] {
  return Array.from({ length: trace.length }, (_, index) => trace.at(index));
}

function tape(step: Step, id: string): TapePane {
  const pane = step.panes.find((candidate) => candidate.id === id);
  if (pane === undefined || pane.kind !== "tape") {
    throw new Error(`step ${step.id} has no tape pane ${id}`);
  }
  return pane;
}

// The output tape of the last step, read through the adapter.
function lastOutput(trace: Trace): string {
  const out = tape(trace.at(trace.length - 1), "out");
  return Array.from(
    { length: out.cells.length },
    (_, index) => tapeValue(out, index) ?? "",
  ).join("");
}

describe("Vigenere trace: invariants and published values", () => {
  it("builds ATTACKATDAWN with key LEMON in encrypt mode with no violations", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    expect(trace.length).toBe(13);
    expect(traceViolations(trace, encryptIds)).toEqual([]);
    for (const step of stepsOf(trace)) {
      expect(step.line.listing).toBe(VIGENERE_LISTING_ID);
    }
  });

  it("decrypts LXFOPVEFRNHR with key LEMON back to ATTACKATDAWN with no violations", () => {
    const trace = buildVigenereTrace({
      mode: "decrypt",
      text: "LXFOPVEFRNHR",
      key: "LEMON",
    });
    expect(traceViolations(trace, decryptIds)).toEqual([]);
    expect(lastOutput(trace)).toBe("ATTACKATDAWN");
  });

  it("encrypts ATTACKATDAWN with LEMON to the published ciphertext on the last output tape", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    expect(lastOutput(trace)).toBe("LXFOPVEFRNHR");
  });

  it("keeps step ids stable when the text is extended after position k", () => {
    const short = stepsOf(
      buildVigenereTrace({ mode: "encrypt", text: "ATTACK", key: "LEMON" }),
    );
    const longer = stepsOf(
      buildVigenereTrace({ mode: "encrypt", text: "ATTACKX", key: "LEMON" }),
    );
    expect(longer.slice(0, 7).map((step) => step.id)).toEqual(
      short.map((step) => step.id),
    );
    expect(short[1]?.id).toBe("enc/c1");
    expect(short[6]?.id).toBe("enc/c6");
  });

  it("gives a single start step for empty text with the empty-state note", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "",
      key: "LEMON",
    });
    expect(trace.length).toBe(1);
    expect(trace.at(0).id).toBe("enc/start");
    expect(
      trace.at(0).note.startsWith("Enter ciphertext or plaintext above"),
    ).toBe(true);
  });

  it("makes every non-letter a passed-through step for 123 !? with key KEY", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "123 !?",
      key: "KEY",
    });
    expect(trace.length).toBe(7);
    for (const step of stepsOf(trace).slice(1)) {
      expect(step.line.id).toBe("pass-output");
      expect(step.ran).toEqual([
        "loop",
        "test",
        "pass-output",
        "pass-continue",
      ]);
    }
    expect(lastOutput(trace)).toBe("123 !?");
  });

  it("encrypts AB with key LONGKEY to LP and reads the key tape", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "AB",
      key: "LONGKEY",
    });
    expect(trace.length).toBe(3);
    expect(lastOutput(trace)).toBe("LP");
    const key = tape(trace.at(2), "key");
    expect(tapeValue(key, 0)).toBe("L");
    expect(tapeValue(key, 1)).toBe("O");
  });

  it("caps the displayed text at 400 characters", () => {
    const at450 = buildVigenereTrace({
      mode: "encrypt",
      text: "A".repeat(450),
      key: "LEMON",
    });
    expect(at450.length).toBe(401);
    expect(at450.at(400).id).toBe("enc/c400");
    const at4000 = buildVigenereTrace({
      mode: "encrypt",
      text: "B".repeat(4000),
      key: "LEMON",
    });
    expect(at4000.length).toBe(401);
  });

  it("leaves the key tape empty for each non-letter and keeps the key letter for each letter", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "A, B",
      key: "AB",
    });
    const key = tape(trace.at(trace.length - 1), "key");
    expect(tapeValue(key, 0)).toBe("A");
    expect(tapeValue(key, 1)).toBe("");
    expect(tapeValue(key, 2)).toBe("");
    expect(tapeValue(key, 3)).toBe("B");
    expect(trace.at(2).ran).toEqual([
      "loop",
      "test",
      "pass-output",
      "pass-continue",
    ]);
    expect(trace.at(3).ran).toEqual([
      "loop",
      "test",
      "pass-output",
      "pass-continue",
    ]);
  });

  it("gives the start step the init ran list and main line", () => {
    const start = buildVigenereTrace({
      mode: "encrypt",
      text: "AB",
      key: "LONGKEY",
    }).at(0);
    expect(start.ran).toEqual(["init-m", "init-j"]);
    expect(start.line.id).toBe("init-j");
  });

  it("gives a letter step its ran list, the worked formula and the shift line", () => {
    const step = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    }).at(1);
    expect(step.line.id).toBe("shift");
    expect(step.ran).toEqual([
      "loop",
      "test",
      "key",
      "shift",
      "emit",
      "advance",
    ]);
    expect(step.formula?.worked).toContain("(0 + 11)");
  });

  it("links the output cell of the first letter to the input and key cells", () => {
    const step = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    }).at(1);
    expect(tapeValue(tape(step, "out"), 0)).toBe("L");
    const link = step.links.find(
      (candidate) => candidate.to.pane === "out" && candidate.to.cell === 0,
    );
    expect(link).toBeDefined();
    expect(link?.from).toEqual(
      expect.arrayContaining([
        { pane: "in", cell: 0 },
        { pane: "key", cell: 0 },
      ]),
    );
  });

  it("gives encrypt the plain input and cipher output, and decrypt the reverse", () => {
    const encryptTrace = buildVigenereTrace({
      mode: "encrypt",
      text: "A",
      key: "B",
    });
    const encryptStep = encryptTrace.at(1);
    expect(tape(encryptStep, "in").role).toBe("plain");
    expect(tape(encryptStep, "out").role).toBe("cipher");

    const decryptTrace = buildVigenereTrace({
      mode: "decrypt",
      text: "A",
      key: "B",
    });
    const decryptStep = decryptTrace.at(1);
    expect(tape(decryptStep, "in").role).toBe("cipher");
    expect(tape(decryptStep, "out").role).toBe("plain");
  });

  it("holds plain data only: no angle brackets and no style text in a step", () => {
    const first = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    }).at(0);
    const json = JSON.stringify(first);
    expect(json).not.toContain("<");
    expect(json).not.toContain("style");
  });

  it("ends the last note with the letter wording or the character wording", () => {
    const letters = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    expect(
      letters
        .at(letters.length - 1)
        .note.endsWith("Done. The last letter has been processed."),
    ).toBe(true);
    const passed = buildVigenereTrace({
      mode: "encrypt",
      text: "AB!",
      key: "LEMON",
    });
    expect(
      passed
        .at(passed.length - 1)
        .note.endsWith("Done. The last character has been processed."),
    ).toBe(true);
  });

  it("reports a violation when a step's ran list omits its main line", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const broken = steps[2];
    if (broken === undefined) {
      throw new Error("expected a step at index 2");
    }
    steps[2] = {
      ...broken,
      ran: broken.ran.filter((id) => id !== broken.line.id),
    };
    const copy = arrayTrace(steps, trace.segments);
    expect(traceViolations(copy, encryptIds).length).toBeGreaterThan(0);
  });

  it("reports a changed output cell that has no link into it", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const broken = steps[1];
    if (broken === undefined) {
      throw new Error("expected a step at index 1");
    }
    steps[1] = { ...broken, links: [] };
    const copy = arrayTrace(steps, trace.segments);
    const violations = traceViolations(copy, encryptIds);
    expect(violations.some((message) => message.includes("out[0]"))).toBe(true);
  });

  it("decrypts 123 !? with key KEY to the same text, one step per character", () => {
    const trace = buildVigenereTrace({
      mode: "decrypt",
      text: "123 !?",
      key: "KEY",
    });
    expect(trace.length).toBe(7);
    expect(lastOutput(trace)).toBe("123 !?");
  });

  it("holds the invariants and the engine agreement for arbitrary text and keys", () => {
    fc.assert(
      fc.property(
        fc.string({ maxLength: 120 }),
        fc.stringMatching(/^[A-Za-z]{1,12}$/),
        (text, key) => {
          const trace = buildVigenereTrace({ mode: "encrypt", text, key });
          const displayed = Array.from(text).slice(0, 400).join("");
          return (
            traceViolations(trace, encryptIds).length === 0 &&
            lastOutput(trace) === encrypt(displayed, key)
          );
        },
      ),
    );
  });
});

describe("Trace envelope: from references, words and bits panes", () => {
  it("reports a from reference that names a pane missing from the previous step", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const broken = steps[1];
    if (broken === undefined) {
      throw new Error("expected a step at index 1");
    }
    steps[1] = {
      ...broken,
      links: broken.links.map((link) => ({
        ...link,
        from: [{ pane: "missing", cell: 0 }],
      })),
    };
    const violations = traceViolations(
      arrayTrace(steps, trace.segments),
      encryptIds,
    );
    expect(
      violations.some(
        (message) =>
          message.startsWith("step 1 (enc/c1): link 0 from missing[0]") &&
          message.includes("names a pane that is not in the previous step"),
      ),
    ).toBe(true);
  });

  it("reports a from reference whose cell is outside the pane of the previous step", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const broken = steps[1];
    if (broken === undefined) {
      throw new Error("expected a step at index 1");
    }
    steps[1] = {
      ...broken,
      links: broken.links.map((link) => ({
        ...link,
        from: [{ pane: "in", cell: 999 }],
      })),
    };
    const violations = traceViolations(
      arrayTrace(steps, trace.segments),
      encryptIds,
    );
    expect(
      violations.some(
        (message) =>
          message.startsWith("step 1 (enc/c1): link 0 from in[999]") &&
          message.includes("names a cell that is not in pane in"),
      ),
    ).toBe(true);
  });

  it("reports a from reference on step 0, which has no previous step", () => {
    const trace = buildVigenereTrace({
      mode: "encrypt",
      text: "ATTACKATDAWN",
      key: "LEMON",
    });
    const steps = stepsOf(trace);
    const first = steps[0];
    if (first === undefined) {
      throw new Error("expected a step at index 0");
    }
    steps[0] = {
      ...first,
      links: [
        { to: { pane: "out", cell: 0 }, from: [{ pane: "in", cell: 0 }] },
      ],
    };
    const violations = traceViolations(
      arrayTrace(steps, trace.segments),
      encryptIds,
    );
    expect(
      violations.some(
        (message) =>
          message.startsWith("step 0 (enc/start): link 0 from in[0]") &&
          message.includes("has no previous step"),
      ),
    ).toBe(true);
  });

  it("reads a bits pane back as the values written into it", () => {
    const written: (0 | 1 | null)[] = [0, 1, 1, 0];
    const pane: BitsPane = {
      kind: "bits",
      id: "avalanche",
      label: "Avalanche difference",
      role: "state",
      rows: 2,
      cols: 2,
      order: "row",
      cells: written,
    };
    expect(cellsOf(pane)).toEqual([0, 1, 2, 3]);
    expect(cellsOf(pane).map((cell) => readCell(pane, cell))).toEqual(written);
    expect(readCell(pane, 4)).toBeUndefined();
  });

  it("reads a words pane with null for an empty word and undefined past filled", () => {
    const pane: WordsPane = {
      kind: "words",
      id: "w",
      label: "Schedule",
      role: "key",
      format: "hex",
      cells: [0xdeadbeef, null, 7],
      filled: 2,
    };
    expect(cellsOf(pane)).toEqual([0, 1, 2]);
    expect(readCell(pane, 0)).toBe(0xdeadbeef);
    expect(readCell(pane, 1)).toBeNull();
    expect(readCell(pane, 2)).toBeUndefined();
    expect(readCell(pane, 9)).toBeUndefined();
  });
});

const CURVE_LINES: ReadonlySet<string> = new Set(["init", "add"]);
const P256_3G = {
  x: BigInt(
    "0x5ecbe4d1a6330a44c8f7ef951d4bf165e6c6b721efada985fb41661bc6e7fd6c",
  ),
  y: BigInt(
    "0x8734640c4998ff7e374b06ce1a64a2ecd82ab036384fb83d9a79b127a27d5032",
  ),
};

// One segment that covers every step, as a built trace has.
function wholeTrace(steps: readonly Step[]): Segment[] {
  return [{ id: "all", title: "All", start: 0, length: steps.length }];
}

function curvePaneOf(points: CurvePane["points"]): CurvePane {
  return {
    kind: "curve",
    id: "curve",
    label: "points",
    role: "state",
    points,
  };
}

function curveStep(
  id: string,
  line: string,
  points: CurvePane["points"],
  links: Step["links"],
): Step {
  return {
    id,
    line: { listing: "curve", id: line },
    ran: [line],
    panes: [curvePaneOf(points)],
    marks: [],
    links,
    note: id,
  };
}

describe("Trace envelope: curve pane, segments of zero length", () => {
  it("reads each point as its label, with infinity as O and 256-bit coordinates whole", () => {
    const points: CurvePoint[] = [{ x: 5n, y: 1n }, "infinity", P256_3G];
    const pane = curvePaneOf(points);
    expect(cellsOf(pane)).toEqual([0, 1, 2]);
    const labels = cellsOf(pane).map((cell) => readCell(pane, cell));
    expect(labels).toEqual([
      "(5,1)",
      "O",
      `(${P256_3G.x.toString()},${P256_3G.y.toString()})`,
    ]);
    labels.forEach((label, index) => {
      expect(parsePointLabel(label as string)).toEqual(points[index]);
    });
  });

  it("reads a point not computed yet as undefined, the same as a cell past the end", () => {
    const pane = curvePaneOf([{ x: 1n, y: 2n }, null]);
    expect(readCell(pane, 0)).toBe("(1,2)");
    expect(readCell(pane, 1)).toBeUndefined();
    expect(readCell(pane, 2)).toBeUndefined();
    expect(readCell(pane, -1)).toBeUndefined();
  });

  it("rejects text that pointLabel never produces", () => {
    expect(() => parsePointLabel("(-1,2)")).toThrow(RangeError);
    expect(() => parsePointLabel("(1, 2)")).toThrow(RangeError);
    expect(() => parsePointLabel("o")).toThrow(RangeError);
    expect(pointLabel(null)).toBeUndefined();
  });

  it("throws a RangeError from pointLabel for a negative x or a negative y", () => {
    expect(() => pointLabel({ x: -1n, y: 2n })).toThrow(RangeError);
    expect(() => pointLabel({ x: 1n, y: -2n })).toThrow(RangeError);
    expect(() => pointLabel({ x: -1n, y: -2n })).toThrow(RangeError);
  });

  it("refuses a label with a leading zero, and accepts zero as the single digit 0", () => {
    expect(() => parsePointLabel("(05,3)")).toThrow(RangeError);
    expect(() => parsePointLabel("(3,05)")).toThrow(RangeError);
    expect(() => parsePointLabel("(00,0)")).toThrow(RangeError);
    expect(parsePointLabel("(0,3)")).toEqual({ x: 0n, y: 3n });
    expect(pointLabel({ x: 0n, y: 3n })).toBe("(0,3)");
    expect(parsePointLabel("(0,0)")).toEqual({ x: 0n, y: 0n });
  });

  it("round-trips a 256-bit coordinate, including the largest 256-bit value, through its label", () => {
    const largest = (1n << 256n) - 1n;
    const point = { x: largest, y: P256_3G.y };
    const label = pointLabel(point);
    expect(label).toBe(`(${largest.toString()},${P256_3G.y.toString()})`);
    expect(parsePointLabel(label as string)).toEqual(point);
  });

  it("accepts a trace whose curve pane has no points, with no violations", () => {
    const steps = [
      curveStep("init", "init", [], []),
      curveStep("next", "add", [], []),
    ];
    expect(
      traceViolations(arrayTrace(steps, wholeTrace(steps)), CURVE_LINES),
    ).toEqual([]);
  });

  it("accepts a new curve point that has a link, and reports the same point without one", () => {
    const G = { x: 5n, y: 1n };
    const twoG = { x: 6n, y: 3n };
    const linked: Link = {
      to: { pane: "curve", cell: 1 },
      from: [{ pane: "curve", cell: 0 }],
    };
    const linkedSteps = [
      curveStep("init", "init", [G], []),
      curveStep("add-1", "add", [G, twoG], [linked]),
    ];
    const ok = arrayTrace(linkedSteps, wholeTrace(linkedSteps));
    expect(traceViolations(ok, CURVE_LINES)).toEqual([]);

    const unlinkedSteps = [
      curveStep("init", "init", [G], []),
      curveStep("add-1", "add", [G, twoG], []),
    ];
    const unlinked = arrayTrace(unlinkedSteps, wholeTrace(unlinkedSteps));
    expect(traceViolations(unlinked, CURVE_LINES)).toEqual([
      "step 1 (add-1): cell curve[1] changed but is not the to cell of a link",
    ]);
  });

  it("never returns a zero-length segment from segmentAt, and gives its start from segmentStartFor", () => {
    const segments: Segment[] = [
      { id: "a", title: "A", start: 0, length: 1 },
      { id: "empty", title: "Empty", start: 0, length: 0 },
      { id: "b", title: "B", start: 1, length: 2 },
    ];
    expect(segmentAt(segments, 0)?.id).toBe("a");
    expect(segmentAt(segments, 1)?.id).toBe("b");
    expect(segmentAt(segments, 2)?.id).toBe("b");
    expect(segmentAt(segments, 3)).toBeUndefined();
    expect(segmentStartFor(segments, "empty")).toBe(0);
    expect(segmentStartFor(segments, "missing")).toBe(-1);
  });
});

// The checks added before the freeze (orchestrator round): each one has a broken trace that fails
// and a valid trace that passes. The lines and segments below are the smallest that make a trace.
const CHECK_LINES: ReadonlySet<string> = new Set(["init"]);

function checkStep(
  id: string,
  panes: readonly Pane[],
  links: readonly Link[] = [],
  marks: readonly Mark[] = [],
): Step {
  return {
    id,
    line: { listing: "check", id: "init" },
    ran: ["init"],
    panes,
    marks,
    links,
    note: id,
  };
}

function tapeOf(cells: readonly string[], filled?: number): TapePane {
  return {
    kind: "tape",
    id: "t",
    label: "t",
    role: "plain",
    format: "char",
    cells,
    ...(filled === undefined ? {} : { filled }),
  };
}

function wholeOf(steps: readonly Step[]): Segment[] {
  return [{ id: "all", title: "All", start: 0, length: steps.length }];
}

describe("Trace checks added before the freeze", () => {
  it("accepts a valid two-step tape trace, and a constant assignment with an empty from", () => {
    const steps = [
      checkStep("a", [tapeOf(["a", "b"])]),
      checkStep(
        "b",
        [tapeOf(["a", "c"])],
        [{ to: { pane: "t", cell: 1 }, from: [] }],
      ),
    ];
    expect(
      traceViolations(arrayTrace(steps, wholeOf(steps)), CHECK_LINES),
    ).toEqual([]);
  });

  it("reports a to cell that is not a cell of its step", () => {
    const steps = [
      checkStep("a", [tapeOf(["a", "b"])]),
      checkStep(
        "b",
        [tapeOf(["a", "c"])],
        [{ to: { pane: "t", cell: 9 }, from: [{ pane: "t", cell: 1 }] }],
      ),
    ];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CHECK_LINES,
    );
    expect(violations).toContain(
      "step 1 (b): link 0 to t[9] is not a cell of this step",
    );
  });

  it("reports a to cell that names a pane missing from its step", () => {
    const steps = [
      checkStep("a", [tapeOf(["a"])]),
      checkStep(
        "b",
        [tapeOf(["a"])],
        [{ to: { pane: "nope", cell: 0 }, from: [{ pane: "t", cell: 0 }] }],
      ),
    ];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CHECK_LINES,
    );
    expect(violations).toContain(
      "step 1 (b): link 0 to nope[0] is not a cell of this step",
    );
  });

  it("reports a from cell with no value in the previous step, for a null word and an unfilled cell", () => {
    const words: WordsPane = {
      kind: "words",
      id: "w",
      label: "w",
      role: "key",
      format: "hex",
      cells: [5, null],
    };
    const nullFrom = [
      checkStep("a", [words]),
      checkStep(
        "b",
        [{ ...words, cells: [7, null] }],
        [{ to: { pane: "w", cell: 0 }, from: [{ pane: "w", cell: 1 }] }],
      ),
    ];
    expect(
      traceViolations(arrayTrace(nullFrom, wholeOf(nullFrom)), CHECK_LINES),
    ).toContain(
      "step 1 (b): link 0 from w[1] has no value in the previous step",
    );

    const unfilled = [
      checkStep("a", [tapeOf(["a", "b"], 1)]),
      checkStep(
        "b",
        [tapeOf(["a", "c"], 2)],
        [{ to: { pane: "t", cell: 1 }, from: [{ pane: "t", cell: 1 }] }],
      ),
    ];
    expect(
      traceViolations(arrayTrace(unfilled, wholeOf(unfilled)), CHECK_LINES),
    ).toContain(
      "step 1 (b): link 0 from t[1] has no value in the previous step",
    );
  });

  it("reports a mark that names no cell of its step, or a pane the step lacks", () => {
    const steps = [
      checkStep(
        "a",
        [tapeOf(["a", "b"])],
        [],
        [{ ref: { pane: "t", cell: 5 }, mark: "read" }],
      ),
      checkStep(
        "b",
        [tapeOf(["a", "b"])],
        [],
        [{ ref: { pane: "missing", cell: 0 }, mark: "write" }],
      ),
    ];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CHECK_LINES,
    );
    expect(violations).toContain(
      "step 0 (a): mark read on t[5] names no cell of this step",
    );
    expect(violations).toContain(
      "step 1 (b): mark write on missing[0] names no cell of this step",
    );
  });

  it("reports a pane id used twice in one step, and a grid whose rows and columns do not match its cells", () => {
    const grid: GridPane = {
      kind: "grid",
      id: "g",
      label: "g",
      role: "state",
      format: "hex",
      rows: 2,
      cols: 2,
      order: "row",
      cells: [1, 2, 3],
    };
    const steps = [checkStep("a", [tapeOf(["a"]), tapeOf(["b"]), grid])];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CHECK_LINES,
    );
    expect(violations).toContain(
      'step 0 (a): pane id "t" is used more than once',
    );
    expect(violations).toContain(
      "step 0 (a): pane g is 2 by 2, so it needs 4 cells, but it has 3",
    );
  });

  it("reports a filled count that is not a whole number from 0 to the number of cells", () => {
    const steps = [
      checkStep("a", [tapeOf(["a", "b"], 5)]),
      checkStep("b", [tapeOf(["a", "b"], 1.5)]),
    ];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CHECK_LINES,
    );
    expect(violations).toContain(
      "step 0 (a): pane t has filled 5, which is not a whole number from 0 to 2",
    );
    expect(violations).toContain(
      "step 1 (b): pane t has filled 1.5, which is not a whole number from 0 to 2",
    );
  });

  it("reports segments that repeat an id, leave a gap, or do not cover every step", () => {
    const steps = [
      checkStep("a", [tapeOf(["a"])]),
      checkStep("b", [tapeOf(["a"])]),
      checkStep("c", [tapeOf(["a"])]),
    ];
    const repeated: Segment[] = [
      { id: "x", title: "X", start: 0, length: 1 },
      { id: "x", title: "X", start: 1, length: 2 },
    ];
    expect(traceViolations(arrayTrace(steps, repeated), CHECK_LINES)).toContain(
      "segment 1 (x): segment id is used more than once",
    );
    const gap: Segment[] = [
      { id: "x", title: "X", start: 0, length: 1 },
      { id: "y", title: "Y", start: 2, length: 1 },
    ];
    expect(traceViolations(arrayTrace(steps, gap), CHECK_LINES)).toContain(
      "segment 1 (y): starts at 2, expected 1",
    );
    const short: Segment[] = [{ id: "x", title: "X", start: 0, length: 1 }];
    expect(traceViolations(arrayTrace(steps, short), CHECK_LINES)).toContain(
      "segments cover 1 steps, but the trace has 3",
    );
  });

  it("allows a zero-length segment anywhere in 0 to the trace length, and rejects one outside it", () => {
    const steps = [
      checkStep("a", [tapeOf(["a"])]),
      checkStep("b", [tapeOf(["a"])]),
      checkStep("c", [tapeOf(["a"])]),
    ];
    const withEmpty: Segment[] = [
      { id: "x", title: "X", start: 0, length: 1 },
      { id: "empty", title: "Empty", start: 0, length: 0 },
      { id: "y", title: "Y", start: 1, length: 2 },
    ];
    expect(traceViolations(arrayTrace(steps, withEmpty), CHECK_LINES)).toEqual(
      [],
    );
    const outside: Segment[] = [
      { id: "x", title: "X", start: 0, length: 3 },
      { id: "empty", title: "Empty", start: 9, length: 0 },
    ];
    expect(traceViolations(arrayTrace(steps, outside), CHECK_LINES)).toContain(
      "segment 1 (empty): zero-length start 9 is outside 0 to 3",
    );
  });
});

// The checks added to version 1 before any release (FORMAT.md, version history): one link per to cell,
// a grid order that is row or column, positive whole rows and columns, and a layout that a pane keeps
// from step to step. Each check has a damaged trace that fails, and a valid trace that passes.
describe("Trace checks added to version 1 before release", () => {
  it("accepts a step whose links set different to cells, and reports two links that set the same cell", () => {
    const valid = [
      checkStep("a", [tapeOf(["a", "b"])]),
      checkStep(
        "b",
        [tapeOf(["c", "d"])],
        [
          { to: { pane: "t", cell: 0 }, from: [] },
          { to: { pane: "t", cell: 1 }, from: [] },
        ],
      ),
    ];
    expect(
      traceViolations(arrayTrace(valid, wholeOf(valid)), CHECK_LINES),
    ).toEqual([]);

    const doubled = [
      checkStep("a", [tapeOf(["a", "b"])]),
      checkStep(
        "b",
        [tapeOf(["c", "d"])],
        [
          { to: { pane: "t", cell: 1 }, from: [] },
          { to: { pane: "t", cell: 1 }, from: [{ pane: "t", cell: 0 }] },
        ],
      ),
    ];
    expect(
      traceViolations(arrayTrace(doubled, wholeOf(doubled)), CHECK_LINES),
    ).toContain("step 1 (b): t[1] is the to cell of more than one link");
  });

  it("reports a grid order that is neither row nor column, and accepts row and column", () => {
    const gridWith = (order: GridPane["order"]): GridPane => ({
      kind: "grid",
      id: "g",
      label: "g",
      role: "state",
      format: "hex",
      rows: 2,
      cols: 2,
      order,
      cells: [1, 2, 3, 4],
    });
    for (const order of ["row", "column"] as const) {
      const steps = [checkStep("a", [gridWith(order)])];
      expect(
        traceViolations(arrayTrace(steps, wholeOf(steps)), CHECK_LINES),
      ).toEqual([]);
    }
    const damaged = [
      checkStep("a", [gridWith("diagonal" as GridPane["order"])]),
    ];
    expect(
      traceViolations(arrayTrace(damaged, wholeOf(damaged)), CHECK_LINES),
    ).toContain(
      'step 0 (a): pane g has order "diagonal", which is not row or column',
    );
  });

  it("reports a grid or bits pane whose rows or columns are not positive whole numbers", () => {
    const emptyGrid: GridPane = {
      kind: "grid",
      id: "g",
      label: "g",
      role: "state",
      format: "hex",
      rows: 0,
      cols: 0,
      order: "row",
      cells: [],
    };
    const negativeBits: BitsPane = {
      kind: "bits",
      id: "b",
      label: "b",
      role: "state",
      rows: -2,
      cols: -2,
      order: "row",
      cells: [0, 1, null, 0],
    };
    const fractionalBits: BitsPane = {
      kind: "bits",
      id: "c",
      label: "c",
      role: "state",
      rows: 1.5,
      cols: 2,
      order: "row",
      cells: [0, 1, null],
    };
    const steps = [checkStep("a", [emptyGrid, negativeBits, fractionalBits])];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CHECK_LINES,
    );
    expect(violations).toContain(
      "step 0 (a): pane g has 0 rows and 0 columns, which must be positive whole numbers",
    );
    expect(violations).toContain(
      "step 0 (a): pane b has -2 rows and -2 columns, which must be positive whole numbers",
    );
    expect(violations).toContain(
      "step 0 (a): pane c has 1.5 rows and 2 columns, which must be positive whole numbers",
    );
  });

  it("reports a grid or bits pane that changes its rows, columns or order from one step to the next", () => {
    const cells = [1, 2, 3, 4];
    const grid = (
      rows: number,
      cols: number,
      order: GridPane["order"],
    ): GridPane => ({
      kind: "grid",
      id: "g",
      label: "g",
      role: "state",
      format: "hex",
      rows,
      cols,
      order,
      cells,
    });
    const steady = [
      checkStep("a", [grid(2, 2, "row")]),
      checkStep("b", [grid(2, 2, "row")]),
    ];
    expect(
      traceViolations(arrayTrace(steady, wholeOf(steady)), CHECK_LINES),
    ).toEqual([]);

    const reshaped = [
      checkStep("a", [grid(2, 2, "row")]),
      checkStep("b", [grid(1, 4, "row")]),
    ];
    expect(
      traceViolations(arrayTrace(reshaped, wholeOf(reshaped)), CHECK_LINES),
    ).toContain(
      "step 1 (b): pane g changes its rows, cols or order from the previous step",
    );

    const reordered = [
      checkStep("a", [grid(2, 2, "row")]),
      checkStep("b", [grid(2, 2, "column")]),
    ];
    expect(
      traceViolations(arrayTrace(reordered, wholeOf(reordered)), CHECK_LINES),
    ).toContain(
      "step 1 (b): pane g changes its rows, cols or order from the previous step",
    );

    const bitsA: BitsPane = {
      kind: "bits",
      id: "x",
      label: "x",
      role: "state",
      rows: 2,
      cols: 2,
      order: "row",
      cells: [0, 1, 1, 0],
    };
    const bitsB: BitsPane = { ...bitsA, rows: 4, cols: 1 };
    const bitsSteps = [checkStep("a", [bitsA]), checkStep("b", [bitsB])];
    expect(
      traceViolations(arrayTrace(bitsSteps, wholeOf(bitsSteps)), CHECK_LINES),
    ).toContain(
      "step 1 (b): pane x changes its rows, cols or order from the previous step",
    );
  });
});

describe("Trace checks added to version 1 before release: bits order and negative points", () => {
  it("reports a bits pane whose order is neither row nor column, and accepts row and column", () => {
    const bitsWith = (order: BitsPane["order"]): BitsPane => ({
      kind: "bits",
      id: "b",
      label: "b",
      role: "state",
      rows: 2,
      cols: 2,
      order,
      cells: [0, 1, 1, 0],
    });
    for (const order of ["row", "column"] as const) {
      const steps = [checkStep("a", [bitsWith(order)])];
      expect(
        traceViolations(arrayTrace(steps, wholeOf(steps)), CHECK_LINES),
      ).toEqual([]);
    }
    const damaged = [
      checkStep("a", [bitsWith("diagonal" as BitsPane["order"])]),
    ];
    expect(
      traceViolations(arrayTrace(damaged, wholeOf(damaged)), CHECK_LINES),
    ).toContain(
      'step 0 (a): pane b has order "diagonal", which is not row or column',
    );
  });

  it("reports a curve point with a negative coordinate as a message, with another violation in the same trace, and does not throw", () => {
    const negative = { x: -1n, y: 2n };
    const plus = { x: 1n, y: 1n };
    const steps = [
      curveStep("init", "init", [negative], []),
      // The new point is not linked, so rule 10 reports it. The negative point stays and is in the
      // same step, so rule 16 reports it as well.
      curveStep("add-1", "add", [negative, plus], []),
    ];
    const trace = arrayTrace(steps, wholeOf(steps));
    let violations: string[] = [];
    expect(() => {
      violations = traceViolations(trace, CURVE_LINES);
    }).not.toThrow();
    expect(violations).toContain(
      "step 0 (init): curve pane curve point 0 has a negative coordinate",
    );
    expect(violations).toContain(
      "step 1 (add-1): curve pane curve point 0 has a negative coordinate",
    );
    expect(violations).toContain(
      "step 1 (add-1): cell curve[1] changed but is not the to cell of a link",
    );
    expect(violations).toHaveLength(3);
  });

  it("does not read a negative point in a from reference, so rule 9 reports nothing for it", () => {
    const negative = { x: -1n, y: 2n };
    const plus = { x: 1n, y: 1n };
    const linked: Link = {
      to: { pane: "curve", cell: 1 },
      from: [{ pane: "curve", cell: 0 }],
    };
    const steps = [
      curveStep("init", "init", [negative], []),
      curveStep("add-1", "add", [negative, plus], [linked]),
    ];
    const violations = traceViolations(
      arrayTrace(steps, wholeOf(steps)),
      CURVE_LINES,
    );
    expect(violations).toEqual([
      "step 0 (init): curve pane curve point 0 has a negative coordinate",
      "step 1 (add-1): curve pane curve point 0 has a negative coordinate",
    ]);
  });
});
