// One ChaCha20 block as steps: one per quarter round, or one per add, XOR and rotate (D-18). The engine makes
// every value. Step ids are public, because links carry them:
// b1/start, b1/r3/q2, b1/r3/q2/s5, b1/add, b1/bytes and b1/xor.
import {
  addStates,
  applyQuarterOp,
  CHACHA_BLOCK_BYTES,
  CHACHA_ROUNDS,
  initialState,
  QUARTER_OPS,
  quartersOfRound,
  stateBytes,
  type QuarterCells,
  type QuarterOp,
} from "../../engine/chacha20";
import { arrayTrace } from "../../trace/index";
import type {
  CellRef,
  GridPane,
  Link,
  Mark,
  Pane,
  Segment,
  Step,
  TapePane,
  Trace,
} from "../../trace/types";
import type { ChachaMode } from "./inputState";
import { CHACHA_LISTING_ID } from "./listing";

export interface ChachaTraceInput {
  mode: ChachaMode;
  message: Uint8Array;
  key: Uint8Array;
  nonce: Uint8Array;
  // The counter of the first block of the message.
  counter: number;
  // The block to show, from 0.
  block: number;
  // True for one step per operation.
  detail: boolean;
}

const LETTERS = ["a", "b", "c", "d"] as const;
const DETAIL_SUFFIX = /\/s\d+$/;
const QUARTER_ID = /\/r\d+\/q\d+$/;

// What a step id says about the page's view.
export function viewOfStepId(id: string): { block: number; detail: boolean } {
  const block = /^b([1-9]\d*)\//.exec(id);
  return {
    block: block === null ? 0 : Number(block[1]) - 1,
    detail: DETAIL_SUFFIX.test(id),
  };
}

// The step of the other view that shows the same state. A quarter round ends where its last operation ends.
export function switchDetail(id: string, detail: boolean): string {
  const plain = id.replace(DETAIL_SUFFIX, "");
  return detail && QUARTER_ID.test(plain)
    ? `${plain}/s${QUARTER_OPS.length}`
    : plain;
}

export interface QuarterPlace {
  round: number;
  // 1 to 4.
  quarter: number;
  cells: QuarterCells;
}

// The quarter round a step is in, or null for the setup and the finish.
export function quarterPlace(id: string): QuarterPlace | null {
  const found = /\/r(\d+)\/q(\d+)/.exec(id);
  if (found === null) return null;
  const round = Number(found[1]);
  const quarter = Number(found[2]);
  const cells = quartersOfRound(round)[quarter - 1];
  return cells === undefined ? null : { round, quarter, cells };
}

const hex = (word: number) => word.toString(16).padStart(8, "0");
const tex = (word: number) => `\\mathtt{${hex(word)}}`;
const ref = (pane: string, cell: number): CellRef => ({ pane, cell });
const line = (id: string) => ({ listing: CHACHA_LISTING_ID, id });
const range = (length: number) => Array.from({ length }, (_, i) => i);

const grid = (id: string, label: string, state: Uint32Array): GridPane => ({
  kind: "grid",
  id,
  label,
  role: "state",
  format: "hex",
  rows: 4,
  cols: 4,
  order: "row",
  cells: [...state],
});

// What one operation does, as a formula and a sentence.
function describe(op: QuarterOp, before: Uint32Array, cells: QuarterCells) {
  const value = (place: number) => before[cells[place] ?? 0] ?? 0;
  const after = before.slice();
  applyQuarterOp(after, cells, op);
  const result = after[cells[op.to] ?? 0] ?? 0;
  const to = LETTERS[op.to] ?? "a";
  if (op.kind === "rotate") {
    return {
      after,
      general: `${to} \\leftarrow ${to} \\lll ${op.bits}`,
      worked: `${tex(value(op.to))} \\lll ${op.bits} = ${tex(result)}`,
      note: `Rotate ${to} left by ${op.bits} bits. The bits that leave on the left come back on the right.`,
    };
  }
  const from = LETTERS[op.from] ?? "a";
  const sign = op.kind === "add" ? "+" : "\\oplus";
  return {
    after,
    general: `${to} \\leftarrow ${to} ${sign} ${from}`,
    worked: `${tex(value(op.to))} ${sign} ${tex(value(op.from))} = ${tex(result)}`,
    note:
      op.kind === "add"
        ? `Add ${from} to ${to}. Only the low 32 bits are kept.`
        : `XOR ${to} with ${from}.`,
  };
}

export function buildChachaTrace({
  mode,
  message,
  key,
  nonce,
  counter,
  block,
  detail,
}: ChachaTraceInput): Trace {
  const encrypting = mode === "encrypt";
  const prefix = `b${block + 1}`;
  const start = block * CHACHA_BLOCK_BYTES;
  const input = message.slice(start, start + CHACHA_BLOCK_BYTES);
  const initial = initialState(key, counter + block, nonce);
  let state: Uint32Array = initial.slice();

  const initialPane = grid("initial", "Starting state", initial);
  const tape = (
    id: string,
    label: string,
    role: TapePane["role"],
    data: Uint8Array,
    filled?: number,
  ): TapePane => ({
    kind: "tape",
    id,
    label,
    role,
    format: "hex",
    cells: [...data],
    ...(filled === undefined ? {} : { filled }),
  });
  const inPane = tape(
    "in",
    encrypting ? "Message" : "Ciphertext",
    encrypting ? "plain" : "cipher",
    input,
  );
  const outLabel = encrypting ? "Ciphertext" : "Message";
  const outRole = encrypting ? "cipher" : "plain";
  // The keystream and the output are empty until their own steps. Their length never changes.
  const noStream = tape(
    "stream",
    "Keystream",
    "key",
    new Uint8Array(CHACHA_BLOCK_BYTES),
    0,
  );
  const noOut = tape("out", outLabel, outRole, new Uint8Array(input.length), 0);
  const panes = (stream = noStream, out = noOut): Pane[] => [
    grid("state", "State", state),
    initialPane,
    inPane,
    stream,
    out,
  ];

  const steps: Step[] = [
    {
      id: `${prefix}/start`,
      line: line("setup"),
      ran: ["setup", "copy"],
      panes: panes(),
      marks: [],
      links: [],
      note: `Block ${block + 1} starts as 16 words of 32 bits: 4 fixed constants, 8 words of key, the block counter and 3 words of nonce. Each word is read from its 4 bytes with the lowest byte first.`,
    },
  ];
  const segments: Segment[] = [
    { id: `${prefix}/setup`, title: "Setup", start: 0, length: 1 },
  ];
  const addSegment = (id: string, title: string, from: number) =>
    segments.push({
      id: `${prefix}/${id}`,
      title,
      start: from,
      length: steps.length - from,
    });

  for (let round = 1; round <= CHACHA_ROUNDS; round++) {
    const from = steps.length;
    const columns = round % 2 === 1;
    const shape = columns ? "columns" : "diagonals";
    quartersOfRound(round).forEach((cells, q) => {
      const id = `${prefix}/r${round}/q${q + 1}`;
      const before = state;
      QUARTER_OPS.forEach((op, i) => {
        const { after, general, worked, note } = describe(op, state, cells);
        state = after;
        if (!detail) return;
        const to = ref("state", cells[op.to] ?? 0);
        const reads = [
          to,
          ...(op.kind === "rotate" ? [] : [ref("state", cells[op.from] ?? 0)]),
        ];
        const main = `q${Math.floor(i / 3) + 1}`;
        steps.push({
          id: `${id}/s${i + 1}`,
          line: line(main),
          ran: [shape, main],
          panes: panes(),
          marks: [
            ...reads
              .slice(1)
              .map((cell): Mark => ({ ref: cell, mark: "read" })),
            { ref: to, mark: "write" },
          ],
          links: [{ to, from: reads, worked }],
          formula: { general, worked },
          note,
        });
      });
      if (detail) return;
      const sources = cells.map((cell) => ref("state", cell));
      const rows = cells.map(
        (cell, i) =>
          `${LETTERS[i]}:\\; ${tex(before[cell] ?? 0)} &\\to ${tex(state[cell] ?? 0)}`,
      );
      steps.push({
        id,
        line: line(shape),
        ran: ["loop", shape, "qr", "q1", "q2", "q3", "q4"],
        panes: panes(),
        marks: sources.map((cell): Mark => ({ ref: cell, mark: "write" })),
        links: sources.map((to): Link => ({ to, from: sources })),
        formula: {
          general: `(a, b, c, d) \\leftarrow QR(x_{${cells[0]}}, x_{${cells[1]}}, x_{${cells[2]}}, x_{${cells[3]}})`,
          worked: `\\begin{aligned}${rows.join(" \\\\ ")}\\end{aligned}`,
        },
        note: `Round ${round} works on the ${shape}. This quarter round mixes words ${cells.slice(0, 3).join(", ")} and ${cells[3]}, and each of the four affects the other three.`,
      });
    });
    addSegment(`round-${round}`, `Round ${round}`, from);
  }

  const ending = steps.length;
  const mixed0 = state[0] ?? 0;
  state = addStates(state, initial);
  const wordSum = `${tex(mixed0)} + ${tex(initial[0] ?? 0)} = ${tex(state[0] ?? 0)}`;
  steps.push({
    id: `${prefix}/add`,
    line: line("add"),
    ran: ["add"],
    panes: panes(),
    marks: range(16).map((i): Mark => ({
      ref: ref("state", i),
      mark: "write",
    })),
    links: range(16).map((i): Link => ({
      to: ref("state", i),
      from: [ref("state", i), ref("initial", i)],
    })),
    formula: { general: "x_i \\leftarrow x_i + s_i", worked: wordSum },
    note: "Add the starting state to each word. Every round can be run backwards, so without this step anyone with the keystream could work back to the key.",
  });

  const keystream = stateBytes(state);
  const stream = tape("stream", "Keystream", "key", keystream);
  steps.push({
    id: `${prefix}/bytes`,
    line: line("bytes"),
    ran: ["bytes"],
    panes: panes(stream),
    marks: range(CHACHA_BLOCK_BYTES).map((i): Mark => ({
      ref: ref("stream", i),
      mark: "write",
    })),
    links: range(CHACHA_BLOCK_BYTES).map((i): Link => ({
      to: ref("stream", i),
      from: [ref("state", i >> 2)],
    })),
    note: "Write each word as 4 bytes, lowest byte first. These 64 bytes are the keystream of this block.",
  });

  const output = input.map((byte, i) => byte ^ (keystream[i] ?? 0));
  steps.push({
    id: `${prefix}/xor`,
    line: line("xor"),
    ran: ["xor"],
    panes: panes(stream, tape("out", outLabel, outRole, output)),
    marks: range(input.length).map((i): Mark => ({
      ref: ref("out", i),
      mark: "write",
    })),
    links: range(input.length).map((i): Link => ({
      to: ref("out", i),
      from: [ref("in", i), ref("stream", i)],
    })),
    note:
      input.length === 0
        ? `Type a ${encrypting ? "message" : "ciphertext"} above to use this keystream.`
        : `XOR each byte of the ${encrypting ? "message" : "ciphertext"} with the keystream.${input.length < CHACHA_BLOCK_BYTES ? ` This block has ${input.length} bytes, so the rest of the keystream is thrown away.` : ""}`,
  });
  addSegment("finish", "Finish", ending);

  return arrayTrace(steps, segments);
}
