// RC4 as steps: one per swap of the key schedule and one per output value. The engine makes every value. Step ids are
// public, because links carry them: n16/start, n16/k3, n16/reset and n16/o5, or n256/ for the real size.
//
// The player follows the first write mark of a step to a tape cell, so a swap in the state carries no write mark.
import {
  initialPermutation,
  outputStep,
  RC4_SIZE,
  RC4_TEACHING_SIZE,
  scheduleStep,
  type Rc4Size,
} from "../../engine/rc4";
import { arrayTrace } from "../../trace/index";
import type {
  CellRef,
  Link,
  Pane,
  Step,
  TapePane,
  Trace,
} from "../../trace/types";
import { valuesFor, type Rc4Mode } from "./inputState";
import { RC4_LISTING_ID } from "./listing";

export interface Rc4TraceInput {
  mode: Rc4Mode;
  message: Uint8Array;
  key: Uint8Array;
  size: Rc4Size;
}

export function sizeOfStepId(id: string): Rc4Size {
  return id.startsWith(`n${RC4_SIZE}/`) ? RC4_SIZE : RC4_TEACHING_SIZE;
}

// The step of the other size at the same place. Two digits of the teaching size are one byte of the real one.
export function switchStepSize(id: string, size: Rc4Size): string {
  const [, part = "start"] = id.split("/");
  const from = sizeOfStepId(id);
  const at = Number(part.slice(1));
  if (from === size || !/^[ko]\d+$/.test(part)) return `n${size}/${part}`;
  if (part.startsWith("k")) return `n${size}/k${Math.min(at, size)}`;
  return `n${size}/o${size === RC4_SIZE ? Math.ceil(at / 2) : 2 * at - 1}`;
}

const ref = (pane: string, cell: number): CellRef => ({ pane, cell });
const line = (id: string) => ({ listing: RC4_LISTING_ID, id });

export function buildRc4Trace({
  mode,
  message,
  key: keyBytes,
  size,
}: Rc4TraceInput): Trace {
  const teaching = size === RC4_TEACHING_SIZE;
  const { key, data } = valuesFor(size, keyBytes, message);
  const encrypting = mode === "encrypt";
  const unit = teaching ? "digit" : "byte";
  const hex = (value: number) =>
    value.toString(16).padStart(teaching ? 1 : 2, "0");
  const tex = (value: number) => `\\mathtt{${hex(value)}}`;
  const side = teaching ? 4 : 16;

  const state = initialPermutation(size);
  let i = 0;
  let j = 0;

  // A tape shows a number in hex as two digits. One digit is given as text.
  const tape = (
    id: string,
    label: string,
    role: TapePane["role"],
    cells: TapePane["cells"],
    filled?: number,
  ): TapePane => ({
    kind: "tape",
    id,
    label,
    role,
    format: teaching ? "char" : "hex",
    cells,
    ...(filled === undefined ? {} : { filled }),
  });
  const shown = (values: Iterable<number>): TapePane["cells"] =>
    teaching ? Array.from(values, hex) : [...values];
  const keyPane = tape("key", "Key", "key", shown(key));
  const inPane = tape(
    "in",
    encrypting ? "Message" : "Ciphertext",
    encrypting ? "plain" : "cipher",
    shown(data),
  );
  // Every step shares these two arrays. They grow as the steps are made, and `filled` says how much a step shows.
  const streamCells: (number | string)[] = [];
  const outCells: (number | string)[] = [];
  const panes = (filled: number): Pane[] => [
    {
      kind: "grid",
      id: "state",
      label: "State S",
      role: "state",
      format: "hex",
      rows: side,
      cols: side,
      order: "row",
      cells: [...state],
    },
    {
      kind: "words",
      id: "pointers",
      label: "Pointers i and j",
      role: "state",
      format: "hex",
      cells: [i, j],
    },
    keyPane,
    inPane,
    tape("stream", "Keystream", "key", streamCells, filled),
    tape(
      "out",
      encrypting ? "Ciphertext" : "Message",
      encrypting ? "cipher" : "plain",
      outCells,
      filled,
    ),
  ];

  const steps: Step[] = [
    {
      id: `n${size}/start`,
      line: line("init"),
      ran: ["init"],
      panes: panes(0),
      marks: [],
      links: [],
      note: `The state S starts with the ${size} values in order. Everything here is in hex. RC4 only ever swaps these values, so each one is always in S exactly once.`,
    },
  ];

  const swapLinks = (a: number, b: number): Link[] =>
    a === b
      ? []
      : [
          { to: ref("state", a), from: [ref("state", b)] },
          { to: ref("state", b), from: [ref("state", a)] },
        ];

  for (let k = 0; k < size; k += 1) {
    const keyAt = k % key.length;
    const before = j;
    const value = state[k] ?? 0;
    i = k;
    j = scheduleStep(state, key, k, j);
    steps.push({
      id: `n${size}/k${k + 1}`,
      line: line("ksa-swap"),
      ran: ["ksa", "ksa-j", "ksa-swap"],
      panes: panes(0),
      marks: [{ ref: ref("key", keyAt), mark: "read" }],
      links: [
        { to: ref("pointers", 0), from: [ref("pointers", 0)] },
        {
          to: ref("pointers", 1),
          from: [ref("pointers", 1), ref("state", k), ref("key", keyAt)],
        },
        ...swapLinks(k, j),
      ],
      formula: {
        general: "j \\leftarrow (j + S[i] + key[i \\bmod L]) \\bmod N",
        worked: `${tex(before)} + ${tex(value)} + ${tex(key[keyAt] ?? 0)} \\to ${tex(j)}`,
      },
      note:
        k === j
          ? `The key moves j to ${hex(j)}, which is also i, so nothing is swapped.`
          : `The key moves j to ${hex(j)}. Then S[${hex(k)}] and S[${hex(j)}] swap places.`,
    });
  }

  i = 0;
  j = 0;
  steps.push({
    id: `n${size}/reset`,
    line: line("reset"),
    ran: ["reset"],
    panes: panes(0),
    marks: [],
    links: [
      { to: ref("pointers", 0), from: [] },
      { to: ref("pointers", 1), from: [] },
    ],
    note: "The key has done its work. It is not read again, and both pointers go back to 0.",
  });

  for (let n = 0; n < data.length; n += 1) {
    const beforeJ = j;
    const step = outputStep(state, i, j);
    i = step.i;
    j = step.j;
    // After the swap, S[i] holds the old S[j] and the other way round.
    const sum = `${tex(state[i] ?? 0)} + ${tex(state[j] ?? 0)}`;
    const input = data[n] ?? 0;
    const output = input ^ step.value;
    streamCells.push(teaching ? hex(step.value) : step.value);
    outCells.push(teaching ? hex(output) : output);
    // Where the output value was before this step's swap.
    const source = step.at === i ? j : step.at === j ? i : step.at;
    const reads = [...new Set([i, j, source])].map((cell) =>
      ref("state", cell),
    );
    steps.push({
      id: `n${size}/o${n + 1}`,
      line: line("out-xor"),
      ran: ["out", "out-i", "out-j", "out-swap", "out-t", "out-xor"],
      panes: panes(n + 1),
      marks: [
        { ref: ref("out", n), mark: "write" },
        { ref: ref("stream", n), mark: "write" },
        { ref: ref("state", step.at), mark: "read" },
      ],
      links: [
        { to: ref("pointers", 0), from: [ref("pointers", 0)] },
        {
          to: ref("pointers", 1),
          from: [ref("pointers", 1), ref("state", i)],
        },
        ...swapLinks(i, j),
        { to: ref("stream", n), from: reads },
        { to: ref("out", n), from: [ref("in", n), ...reads] },
      ],
      formula: {
        general:
          "\\begin{aligned}t &\\leftarrow (S[i] + S[j]) \\bmod N \\\\ out &\\leftarrow in \\oplus S[t]\\end{aligned}",
        worked: `\\begin{aligned}j &: ${tex(beforeJ)} \\to ${tex(j)} \\\\ t &: ${sum} \\to ${tex(step.at)} \\\\ out &: ${tex(input)} \\oplus ${tex(step.value)} = ${tex(output)}\\end{aligned}`,
      },
      note: `S[${hex(i)}] and S[${hex(j)}] swap places${i === j ? ", which are the same place" : ""}. Their sum points to S[${hex(step.at)}], which gives keystream ${unit} ${hex(step.value)}.`,
    });
  }

  return arrayTrace(steps, [
    { id: `n${size}/setup`, title: "Setup", start: 0, length: 1 },
    { id: `n${size}/schedule`, title: "Key schedule", start: 1, length: size },
    {
      id: `n${size}/output`,
      title: "Output",
      start: size + 1,
      length: data.length + 1,
    },
  ]);
}
