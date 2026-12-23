// Test-only fixtures for the step player: the three trial traces (SHA-256, RC4 and the toy
// elliptic curve) with the segments, listing and pane choices a page would give them. Nothing under
// app/ imports this file. The segments are built here from the trace's own step ids, because the
// trial traces each carry a single segment, and a segment jump needs several starts to test.
import {
  arrayTrace,
  type Segment,
  type Step,
  type Trace,
} from "../../../app/trace/index";
import { buildRc4Trace } from "./rc4Trace";
import { buildSha256Trace } from "./sha256Trace";
import { buildToyEccTrace } from "./eccTrace";

export interface ListingEntry {
  readonly id: string;
  readonly code: string;
}

export interface SegmentStart {
  readonly id: string;
  readonly start: number;
  // The id of the step the segment must begin with. A jump that lands on the start shows this step.
  readonly firstStepId: string;
}

export interface TrialFixture {
  readonly name: string;
  readonly trace: Trace;
  readonly listing: readonly ListingEntry[];
  readonly modeLabel: string;
  readonly outputPaneId: string;
  // The tapes the player aligns in its tape window, by pane id. Empty when the trace has no tape.
  readonly tapePaneIds: readonly string[];
  readonly segmentStarts: readonly SegmentStart[];
}

const encoder = new TextEncoder();
const RC4_KEY = Uint8Array.from([0x01, 0x02, 0x03, 0x04, 0x05]);

function stepsOf(trace: Trace): Step[] {
  return Array.from({ length: trace.length }, (_, index) => trace.at(index));
}

// The SHA-256 trace of abc: 130 steps. init, then sched-t and round-t for t = 0 to 63, then digest.
export function sha256Fixture(): TrialFixture {
  const { trace } = buildSha256Trace(encoder.encode("abc"));
  const segmentStarts: SegmentStart[] = [
    { id: "init", start: 0, firstStepId: "init" },
  ];
  const segments: Segment[] = [
    { id: "init", title: "Load the block", start: 0, length: 1 },
  ];
  for (let t = 0; t < 64; t++) {
    const start = 1 + 2 * t;
    segments.push({ id: `round-${t}`, title: `Round ${t}`, start, length: 2 });
    segmentStarts.push({
      id: `round-${t}`,
      start,
      firstStepId: `sched-${t}`,
    });
  }
  segments.push({ id: "digest", title: "Digest", start: 129, length: 1 });
  segmentStarts.push({ id: "digest", start: 129, firstStepId: "digest" });
  return {
    name: "SHA-256",
    trace: arrayTrace(stepsOf(trace), segments),
    listing: [
      { id: "load", code: "M[0..15] = the 16 words of the padded block" },
      {
        id: "expand",
        code: "W[t] = sigma1(W[t-2]) + W[t-7] + sigma0(W[t-15]) + W[t-16]",
      },
      {
        id: "round",
        code: "T1 = h + Sigma1(e) + Ch(e,f,g) + K[t] + W[t]; T2 = Sigma0(a) + Maj(a,b,c)",
      },
      { id: "digest", code: "H[i] = H[i] + the final working variable" },
    ],
    modeLabel: "SHA-256 compression",
    outputPaneId: "digest",
    tapePaneIds: [],
    segmentStarts,
  };
}

// The RC4 trace with a keystream of the given length: init, 256 key-schedule swaps, the generator
// reset, then one step per keystream byte. Three segments: init, ksa and prga.
export function rc4Fixture(length: number): TrialFixture {
  const { trace } = buildRc4Trace(RC4_KEY, length);
  // The reset step follows the 256 swaps of ksa, so it is the first step of prga.
  const prgaStart = 1 + 256;
  const segments: Segment[] = [
    { id: "init", title: "Identity state", start: 0, length: 1 },
    { id: "ksa", title: "Key schedule", start: 1, length: 256 },
    {
      id: "prga",
      title: "Keystream",
      start: prgaStart,
      length: trace.length - prgaStart,
    },
  ];
  return {
    name: `RC4, ${length} keystream bytes`,
    trace: arrayTrace(stepsOf(trace), segments),
    listing: [
      { id: "init", code: "S[k] = k for k = 0 to 255" },
      {
        id: "ksa",
        code: "j = j + S[i] + key[i mod keylength] mod 256; swap S[i], S[j]",
      },
      {
        id: "prga",
        code: "i = i + 1; j = j + S[i]; swap S[i], S[j]; output S[(S[i] + S[j]) mod 256]",
      },
    ],
    modeLabel: "RC4 keystream",
    outputPaneId: "keystream",
    tapePaneIds: ["keystream"],
    segmentStarts: [
      { id: "init", start: 0, firstStepId: "init" },
      { id: "ksa", start: 1, firstStepId: "ksa-0" },
      { id: "prga", start: prgaStart, firstStepId: "prga-reset" },
    ],
  };
}

// The toy curve trace of 19G: init, then 18 additions, so 19 steps. Each addition is its own segment.
export function eccFixture(scalar: number): TrialFixture {
  const steps = buildToyEccTrace(scalar);
  const segments: Segment[] = [
    { id: "init", title: "Start point", start: 0, length: 1 },
  ];
  const segmentStarts: SegmentStart[] = [
    { id: "init", start: 0, firstStepId: "init" },
  ];
  for (let j = 1; j < steps.length; j++) {
    segments.push({
      id: `add-${j}`,
      title: `Addition ${j}`,
      start: j,
      length: 1,
    });
    segmentStarts.push({ id: `add-${j}`, start: j, firstStepId: `add-${j}` });
  }
  return {
    name: `toy curve, ${scalar}G`,
    trace: arrayTrace(steps, segments),
    listing: [
      { id: "init", code: "P = G on y^2 = x^3 + 2x + 2 mod 17" },
      { id: "add", code: "(j+1)G = jG + G, by the chord or tangent rule" },
    ],
    modeLabel: "Toy curve",
    outputPaneId: "curve",
    tapePaneIds: [],
    segmentStarts,
  };
}
