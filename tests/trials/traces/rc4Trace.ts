// RC4 trial. The key-scheduling algorithm (256 swaps) and the keystream generator (one swap and
// one output byte per step) are both shown. The 256-cell state is a 16 by 16 grid pane. The
// registers i and j are a words pane, the key is a tape, and the keystream is a tape with
// `filled`, so the output shows only the bytes produced so far.
//
// Every link reads cells of the previous step. A swap writes two cells, so each swap step cites
// the cells it read before the swap. When i equals j the swap writes one cell, so that step has one
// link for it, and never two links to the same cell (invariant 12). The output step cites the three
// cells it read, which are the pre-swap cells i, j and (S[i] + S[j]) mod 256.
//
// Each keystream step carries one write mark, on the keystream cell it writes. The player follows the first
// write mark of a step, so the state swaps carry none: their cells are not the output tape's cells (F4).
import {
  arrayTrace,
  type CellRef,
  type Link,
  type Mark,
  type Pane,
  type Step,
  type Trace,
} from "../../../app/trace/index";

export const RC4_LINE_IDS: ReadonlySet<string> = new Set([
  "init",
  "ksa",
  "prga",
]);

const RC4_LISTING = "rc4";

export interface Rc4Built {
  trace: Trace;
  keystream: number[];
}

function cell(pane: string, index: number): CellRef {
  return { pane, cell: index };
}

export function buildRc4Trace(key: Uint8Array, length: number): Rc4Built {
  if (key.length === 0) {
    throw new RangeError("RC4 needs a key of at least one byte");
  }
  if (!Number.isInteger(length) || length < 0) {
    throw new RangeError(
      `keystream length must be a whole number, got ${length}`,
    );
  }

  const keyCells = Array.from(key);
  const keyLength = keyCells.length;
  const keyByte = (index: number): number => {
    const value = keyCells[index % keyLength];
    if (value === undefined) {
      throw new RangeError(`no key byte at ${index}`);
    }
    return value;
  };
  // Shared backing array. Each step reads only the cells below its `filled` count.
  const keystream: number[] = new Array<number>(length).fill(0);

  const state: number[] = Array.from({ length: 256 }, (_, index) => index);
  let i = 0;
  let j = 0;

  const panesAt = (filled: number): Pane[] => [
    {
      kind: "tape",
      id: "key",
      label: "key bytes",
      role: "key",
      format: "hex",
      cells: keyCells,
    },
    {
      kind: "grid",
      id: "state",
      label: "state S, 256 cells",
      role: "state",
      format: "dec",
      rows: 16,
      cols: 16,
      order: "row",
      cells: [...state],
    },
    {
      kind: "words",
      id: "registers",
      label: "registers i and j",
      role: "state",
      format: "dec",
      cells: [i, j],
    },
    {
      kind: "tape",
      id: "keystream",
      label: "keystream bytes",
      role: "cipher",
      format: "hex",
      cells: keystream,
      filled,
    },
  ];

  const steps: Step[] = [];
  const pushStep = (
    id: string,
    lineId: string,
    links: Link[],
    note: string,
    filled: number,
    marks: Mark[] = [],
  ): void => {
    steps.push({
      id,
      line: { listing: RC4_LISTING, id: lineId },
      ran: [lineId],
      panes: panesAt(filled),
      marks,
      links,
      note,
    });
  };

  pushStep(
    "init",
    "init",
    [],
    "The state starts as the identity permutation: S[k] = k for k from 0 to 255.",
    0,
  );

  // Key-scheduling algorithm (RFC 6229 section 2, KSA).
  for (let k = 0; k < 256; k++) {
    const keyValue = keyByte(k);
    i = k;
    const before = state[i] ?? 0;
    j = (j + before + keyValue) & 255;
    const sj = state[j] ?? 0;
    const links: Link[] = [
      {
        to: cell("registers", 0),
        from: [cell("registers", 0)],
        worked: `i = ${k}`,
      },
      {
        to: cell("registers", 1),
        from: [
          cell("registers", 1),
          cell("state", i),
          cell("key", k % keyLength),
        ],
        worked: "j = j + S[i] + key[i mod keylength] mod 256",
      },
      {
        to: cell("state", i),
        from: [cell("state", j), cell("state", i)],
        worked: "S[i] takes the old S[j]",
      },
    ];
    if (j !== i) {
      links.push({
        to: cell("state", j),
        from: [cell("state", i), cell("state", j)],
        worked: "S[j] takes the old S[i]",
      });
    }
    state[i] = sj;
    state[j] = before;
    pushStep(
      `ksa-${k}`,
      "ksa",
      links,
      `Key schedule, swap ${k}: j becomes ${j}, then S[${i}] and S[${j}] are swapped.`,
      0,
    );
  }

  // The generator starts with i = 0 and j = 0, whatever the key schedule left behind. Both are
  // constants, so these two links cite no cell. This is the only link without a from cell.
  i = 0;
  j = 0;
  pushStep(
    "prga-reset",
    "prga",
    [
      { to: cell("registers", 0), from: [], worked: "i = 0" },
      { to: cell("registers", 1), from: [], worked: "j = 0" },
    ],
    "The generator starts with i = 0 and j = 0. These are constants, so no cell is read.",
    0,
  );

  // Keystream generator (RFC 6229 section 2, PRGA). One swap and one output byte per step.
  for (let n = 0; n < length; n++) {
    i = (i + 1) & 255;
    const preI = state[i] ?? 0;
    j = (j + preI) & 255;
    const preJ = state[j] ?? 0;
    const t = (preI + preJ) & 255;
    // After the swap, S[t] is read. Its value is preI or preJ when t is i or j, so the output
    // step cites the three pre-swap cells that the value came from.
    const links: Link[] = [
      {
        to: cell("registers", 0),
        from: [cell("registers", 0)],
        worked: "i = i + 1 mod 256",
      },
      {
        to: cell("registers", 1),
        from: [cell("registers", 1), cell("state", i)],
        worked: "j = j + S[i] mod 256",
      },
      {
        to: cell("state", i),
        from: [cell("state", j), cell("state", i)],
        worked: "S[i] takes the old S[j]",
      },
    ];
    if (j !== i) {
      links.push({
        to: cell("state", j),
        from: [cell("state", i), cell("state", j)],
        worked: "S[j] takes the old S[i]",
      });
    }
    state[i] = preJ;
    state[j] = preI;
    const output = state[t] ?? 0;
    keystream[n] = output;
    links.push({
      to: cell("keystream", n),
      from: [cell("state", i), cell("state", j), cell("state", t)],
      worked: `K = S[(S[i] + S[j]) mod 256] = S[${t}]`,
    });
    pushStep(
      `prga-${n}`,
      "prga",
      links,
      `Keystream byte ${n}: i = ${i}, j = ${j}, output S[${t}] = ${output}.`,
      n + 1,
      // The byte this step writes. The player follows it, so the write mark sits on the output tape only.
      [{ ref: cell("keystream", n), mark: "write" }],
    );
  }

  return {
    trace: arrayTrace(steps, [
      { id: "rc4", title: "RC4", start: 0, length: steps.length },
    ]),
    keystream,
  };
}
