// SHA-256 trial. One padded block is compressed in 64 rounds, and every round is shown with the
// working variables a to h and the message schedule as words panes. The trial checks that the
// frozen envelope (app/trace) can hold this shape with real links.
//
// Layout of the steps (130 in all):
//   init          the working variables start at H0 to H7
//   sched-t       W[t] is revealed (t = 0 to 63)
//   round-t       the round t update of a to h, linked to W[t] and K[t] in the previous step
//   digest        the digest words, linked to the initial hash and the final working variables
//
// Every value a link reads is shown in the previous step. That is why the schedule word is
// revealed in its own step, and why the constants and the initial hash are repeated in every step.
import {
  arrayTrace,
  type CellRef,
  type Link,
  type Pane,
  type Step,
  type Trace,
} from "../../../app/trace/index";

export const SHA256_LINE_IDS: ReadonlySet<string> = new Set([
  "load",
  "expand",
  "round",
  "digest",
]);

const SHA256_LISTING = "sha256-compression";

const K: readonly number[] = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const H0: readonly number[] = [
  0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c,
  0x1f83d9ab, 0x5be0cd19,
];

// Reads a list element that must exist. This keeps indexing strict under noUncheckedIndexedAccess.
function word(list: readonly number[], index: number): number {
  const value = list[index];
  if (value === undefined) {
    throw new RangeError(`no word at index ${index}`);
  }
  return value;
}

// Addition modulo 2^32. The sum of up to five 32-bit words is below 2^53, so it is exact.
function add(...values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) >>> 0;
}

function rotr(x: number, n: number): number {
  return ((x >>> n) | (x << (32 - n))) >>> 0;
}

function bigSigma0(x: number): number {
  return (rotr(x, 2) ^ rotr(x, 13) ^ rotr(x, 22)) >>> 0;
}

function bigSigma1(x: number): number {
  return (rotr(x, 6) ^ rotr(x, 11) ^ rotr(x, 25)) >>> 0;
}

function smallSigma0(x: number): number {
  return (rotr(x, 7) ^ rotr(x, 18) ^ (x >>> 3)) >>> 0;
}

function smallSigma1(x: number): number {
  return (rotr(x, 17) ^ rotr(x, 19) ^ (x >>> 10)) >>> 0;
}

function choose(e: number, f: number, g: number): number {
  return ((e & f) ^ (~e & g)) >>> 0;
}

function majority(a: number, b: number, c: number): number {
  return ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
}

// Pads one message of at most 55 bytes to one 64-byte block (FIPS 180-4, section 5.1.1).
export function padBlock(message: Uint8Array): Uint8Array {
  if (message.length > 55) {
    throw new RangeError(
      `one block holds at most 55 bytes, got ${message.length}`,
    );
  }
  const block = new Uint8Array(64);
  block.set(message);
  block[message.length] = 0x80;
  // The message length in bits is a big-endian 64-bit value. Lengths here fit in the low 32 bits.
  new DataView(block.buffer).setUint32(60, message.length * 8);
  return block;
}

function readWord(block: Uint8Array, index: number): number {
  const at = index * 4;
  return (
    (((block[at] ?? 0) << 24) |
      ((block[at + 1] ?? 0) << 16) |
      ((block[at + 2] ?? 0) << 8) |
      (block[at + 3] ?? 0)) >>>
    0
  );
}

function cell(pane: string, index: number): CellRef {
  return { pane, cell: index };
}

export interface Sha256Built {
  trace: Trace;
  digest: number[];
  digestHex: string;
}

// The digest as the usual 64 hex digits.
export function digestHex(words: readonly number[]): string {
  return words.map((value) => value.toString(16).padStart(8, "0")).join("");
}

export function buildSha256Trace(message: Uint8Array): Sha256Built {
  const block = padBlock(message);
  const messageWords: number[] = [];
  for (let t = 0; t < 16; t++) {
    messageWords.push(readWord(block, t));
  }

  const schedule: number[] = [...messageWords];
  for (let t = 16; t < 64; t++) {
    schedule.push(
      add(
        smallSigma1(word(schedule, t - 2)),
        word(schedule, t - 7),
        smallSigma0(word(schedule, t - 15)),
        word(schedule, t - 16),
      ),
    );
  }

  const panesAt = (
    work: readonly number[],
    scheduleFilled: number,
    digest?: readonly number[],
  ): Pane[] => {
    const panes: Pane[] = [
      {
        kind: "words",
        id: "message",
        label: "input block M[0..15]",
        role: "plain",
        format: "hex",
        cells: messageWords,
      },
      {
        kind: "words",
        id: "initial",
        label: "initial hash H0 to H7",
        role: "plain",
        format: "hex",
        cells: H0,
      },
      {
        kind: "words",
        id: "constants",
        label: "round constants K[0..63]",
        role: "plain",
        format: "hex",
        cells: K,
      },
      {
        kind: "words",
        id: "schedule",
        label: "message schedule W[0..63]",
        role: "state",
        format: "hex",
        cells: schedule,
        filled: scheduleFilled,
      },
      {
        kind: "words",
        id: "work",
        label: "working variables a to h",
        role: "state",
        format: "hex",
        cells: [...work],
      },
    ];
    if (digest !== undefined) {
      panes.push({
        kind: "words",
        id: "digest",
        label: "digest words",
        role: "recovered",
        format: "hex",
        cells: [...digest],
      });
    }
    return panes;
  };

  const steps: Step[] = [];
  const stepOf = (
    id: string,
    lineId: string,
    panes: Pane[],
    links: Link[],
    note: string,
  ): Step => ({
    id,
    line: { listing: SHA256_LISTING, id: lineId },
    ran: [lineId],
    panes,
    marks: [],
    links,
    note,
  });

  let work: number[] = [...H0];
  steps.push(
    stepOf(
      "init",
      "load",
      panesAt(work, 0),
      [],
      "The padded block is loaded. The working variables start at H0 to H7.",
    ),
  );

  for (let t = 0; t < 64; t++) {
    // sched-t: reveal W[t] in its own step, so round t can cite it from the previous step.
    const schedLinks: Link[] =
      t < 16
        ? [
            {
              to: cell("schedule", t),
              from: [cell("message", t)],
              worked: `W[${t}] = M[${t}]`,
            },
          ]
        : [
            {
              to: cell("schedule", t),
              from: [
                cell("schedule", t - 2),
                cell("schedule", t - 7),
                cell("schedule", t - 15),
                cell("schedule", t - 16),
              ],
              worked: `W[${t}] = sigma1(W[${t - 2}]) + W[${t - 7}] + sigma0(W[${t - 15}]) + W[${t - 16}]`,
            },
          ];
    steps.push(
      stepOf(
        `sched-${t}`,
        "expand",
        panesAt(work, t + 1),
        schedLinks,
        `Message schedule word W[${t}] is ready for round ${t}.`,
      ),
    );

    // round-t: the eight working variables after round t.
    const a = word(work, 0);
    const b = word(work, 1);
    const c = word(work, 2);
    const d = word(work, 3);
    const e = word(work, 4);
    const f = word(work, 5);
    const g = word(work, 6);
    const h = word(work, 7);
    const t1 = add(
      h,
      bigSigma1(e),
      choose(e, f, g),
      word(K, t),
      word(schedule, t),
    );
    const t2 = add(bigSigma0(a), majority(a, b, c));
    const next = [add(t1, t2), a, b, c, add(d, t1), e, f, g];

    const readsA: CellRef[] = [
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => cell("work", i)),
      cell("schedule", t),
      cell("constants", t),
    ];
    const readsE: CellRef[] = [
      ...[3, 4, 5, 6, 7].map((i) => cell("work", i)),
      cell("schedule", t),
      cell("constants", t),
    ];
    const roundLinks: Link[] = [
      { to: cell("work", 0), from: readsA, worked: "a = T1 + T2" },
      { to: cell("work", 4), from: readsE, worked: "e = d + T1" },
      { to: cell("work", 1), from: [cell("work", 0)], worked: "b = a" },
      { to: cell("work", 2), from: [cell("work", 1)], worked: "c = b" },
      { to: cell("work", 3), from: [cell("work", 2)], worked: "d = c" },
      { to: cell("work", 5), from: [cell("work", 4)], worked: "f = e" },
      { to: cell("work", 6), from: [cell("work", 5)], worked: "g = f" },
      { to: cell("work", 7), from: [cell("work", 6)], worked: "h = g" },
    ];
    work = next;
    steps.push(
      stepOf(
        `round-${t}`,
        "round",
        panesAt(work, t + 1),
        roundLinks,
        `Round ${t}: T1 uses h, Sigma1(e), Ch(e, f, g), K[${t}] and W[${t}]. T2 uses Sigma0(a) and Maj(a, b, c).`,
      ),
    );
  }

  const digest = work.map((value, i) => add(word(H0, i), value));
  const digestLinks: Link[] = digest.map((_, i) => ({
    to: cell("digest", i),
    from: [cell("initial", i), cell("work", i)],
    worked: `digest word ${i} = H${i} + working variable ${i}`,
  }));
  steps.push(
    stepOf(
      "digest",
      "digest",
      panesAt(work, 64, digest),
      digestLinks,
      "The digest is the initial hash plus the final working variables, word by word.",
    ),
  );

  return {
    trace: arrayTrace(steps, [
      { id: "sha256", title: "Compression", start: 0, length: steps.length },
    ]),
    digest,
    digestHex: digestHex(digest),
  };
}
