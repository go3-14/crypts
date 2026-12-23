import { expandKey, keySizeForLength, subByte } from "../../engine/aes";
import { arrayTrace } from "../../trace/index";
import type {
  Link,
  Mark,
  Pane,
  Role,
  Segment,
  Step,
  Trace,
  WordsPane,
} from "../../trace/types";
import type { ListingLine } from "./listing";

// The key schedule has its own listing and its own trace (D-05). The ids are the two line kinds.
export const AES_KEY_LISTING_ID = "aes-key";

export const AES_KEY_LISTING: readonly ListingLine[] = [
  { id: "start", code: "w[0] to w[Nk - 1] ← cipher key" },
  {
    id: "word",
    code: "for i = Nk to 4 * (Nr + 1) - 1: w[i] ← w[i - Nk] XOR temp",
  },
];

const WORDS_PANE = "words";

// How temp is formed for a generated word (FIPS 197, Section 5.2). "rotate": a multiple of Nk, so
// SubWord(RotWord(w[i - 1])) XOR Rcon. "sbox": AES-256 at index 4 mod 8, so SubWord(w[i - 1]) alone.
// "plain": temp is w[i - 1] without change.
export type KeyWordKind = "rotate" | "sbox" | "plain";

export function keyWordKindOf(index: number, nk: number): KeyWordKind {
  if (index % nk === 0) {
    return "rotate";
  }
  if (nk > 6 && index % nk === 4) {
    return "sbox";
  }
  return "plain";
}

// The round constants Rcon[j] for j = 1 to 10 (FIPS 197, Section 5.2). Rcon[j] is x to the power j - 1
// in GF(2^8), so the list is the powers of 2 from 0x01, and then 0x1b and 0x36 after 0x80.
const RCON: readonly number[] = [
  0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36,
];

// The round-constant word that a generated word i with i a multiple of Nk adds: Rcon[i / Nk] in the top
// byte, and zero in the other three bytes.
export function rconWordOf(index: number, nk: number): number {
  const round = index / nk;
  const value = Number.isInteger(round) ? RCON[round - 1] : undefined;
  if (value === undefined) {
    throw new RangeError(`no round constant for key schedule word ${index}`);
  }
  return (value << 24) >>> 0;
}

// Throws unless the part of temp that SubWord(RotWord(w[i - 1])) does not give is exactly Rcon[i / Nk].
// The whole word is compared, so a wrong byte in the top position fails as well as a stray low bit.
export function assertRconPart(
  index: number,
  nk: number,
  rconPart: number,
): void {
  if (rconPart !== rconWordOf(index, nk)) {
    throw new Error(
      `key schedule word ${index} is not SubWord(RotWord(w${index - 1})) XOR Rcon[${index / nk}]`,
    );
  }
}

// A word as one number. RotWord moves the first byte to the end of the word.
export function rotWord(word: number): number {
  return ((word << 8) | (word >>> 24)) >>> 0;
}

// SubWord runs the S-box on each of the four bytes, using the engine's byte S-box.
export function subWord(word: number): number {
  const byte = (shift: number): number => subByte((word >>> shift) & 0xff);
  return ((byte(24) << 24) | (byte(16) << 16) | (byte(8) << 8) | byte(0)) >>> 0;
}

function wordAt(words: Uint32Array, index: number): number {
  const value = words[index];
  if (value === undefined) {
    throw new RangeError(`the key schedule has no word ${index}`);
  }
  return value;
}

// An original key word (index below Nk) is in the key role. A generated word is intermediate.
function roleOfWord(index: number, nk: number): Role {
  return index < nk ? "key" : "state";
}

function wordPane(
  id: string,
  label: string,
  role: Role,
  value: number,
): WordsPane {
  return { kind: "words", id, label, role, format: "hex", cells: [value] };
}

// A reference to a cell of the words pane, and to cell 0 of an arithmetic pane.
function wordRef(cell: number): { pane: string; cell: number } {
  return { pane: WORDS_PANE, cell };
}

function paneRef(id: string): { pane: string; cell: number } {
  return { pane: id, cell: 0 };
}

// Step key/start: the cipher key words, copied without change. Each one links with no source.
function startStep(words: Uint32Array, nk: number): Step {
  const wordsOf = (count: number): (number | null)[] =>
    Array.from(words, (word, index) => (index < count ? word : null));

  return {
    id: "key/start",
    line: { listing: AES_KEY_LISTING_ID, id: "start" },
    ran: ["start"],
    panes: [
      {
        kind: "words",
        id: WORDS_PANE,
        label: "Words",
        role: "key",
        format: "hex",
        cells: wordsOf(nk),
      },
    ],
    marks: [],
    links: Array.from({ length: nk }, (_, cell): Link => ({
      to: { pane: WORDS_PANE, cell },
      from: [],
    })),
    note:
      nk === 4
        ? "Round key 0 is the first four words of the cipher key, copied without change."
        : `The first ${nk} words are the cipher key, copied without change.`,
  };
}

// Step key/w{i}: one generated word. The words pane gains w[i], and the arithmetic panes show the
// words that go in and each operation's result. Every arithmetic pane is a words pane with one cell,
// and every cell is linked to cells of the previous step only (D-37). The engine's word is the
// reference: each intermediate is checked against it, so a disagreement throws instead of showing.
function wordStep(words: Uint32Array, index: number, nk: number): Step {
  const kind = keyWordKindOf(index, nk);
  const prev = wordAt(words, index - 1);
  const back = wordAt(words, index - nk);
  const next = wordAt(words, index);
  const temp = (next ^ back) >>> 0;

  const cellsOf = (count: number): (number | null)[] =>
    Array.from(words, (word, cell) => (cell < count ? word : null));

  const panes: Pane[] = [
    {
      kind: "words",
      id: WORDS_PANE,
      label: "Words",
      role: "key",
      format: "hex",
      cells: cellsOf(index + 1),
    },
  ];
  const links: Link[] = [];
  const marks: Mark[] = [{ ref: wordRef(index), mark: "write" }];

  const prevId = "prev";
  panes.push(
    wordPane(prevId, `w${index - 1}`, roleOfWord(index - 1, nk), prev),
  );
  links.push({ to: paneRef(prevId), from: [wordRef(index - 1)] });

  if (kind === "rotate") {
    const rot = rotWord(prev);
    const sub = subWord(rot);
    assertRconPart(index, nk, (sub ^ temp) >>> 0);
    panes.push(
      wordPane("rot", "RotWord", "state", rot),
      wordPane("sub", "SubWord", "state", sub),
      wordPane("rcon", "XOR Rcon", "state", temp),
    );
    links.push(
      { to: paneRef("rot"), from: [wordRef(index - 1)] },
      { to: paneRef("sub"), from: [wordRef(index - 1)] },
      { to: paneRef("rcon"), from: [wordRef(index - 1)] },
    );
  } else if (kind === "sbox") {
    const sub = subWord(prev);
    if (sub !== temp) {
      throw new Error(
        `key schedule word ${index} is not SubWord(w${index - 1})`,
      );
    }
    panes.push(wordPane("sub", "SubWord", "state", sub));
    links.push({ to: paneRef("sub"), from: [wordRef(index - 1)] });
  } else if (temp !== prev) {
    throw new Error(
      `key schedule word ${index} is not w${index - nk} XOR w${index - 1}`,
    );
  }

  panes.push(
    wordPane("back", `w${index - nk}`, roleOfWord(index - nk, nk), back),
    wordPane("new", `w${index}`, "state", next),
  );
  links.push(
    { to: paneRef("back"), from: [wordRef(index - nk)] },
    {
      to: paneRef("new"),
      from: [wordRef(index - nk), wordRef(index - 1)],
    },
    {
      to: wordRef(index),
      from: [wordRef(index - nk), wordRef(index - 1)],
    },
  );

  const extra =
    kind === "rotate"
      ? "RotWord, SubWord and the round constant Rcon are applied to temp first."
      : kind === "sbox"
        ? "SubWord is applied to temp first."
        : "temp is w[i - 1] without change.";

  return {
    id: `key/w${index}`,
    line: { listing: AES_KEY_LISTING_ID, id: "word" },
    ran: ["word"],
    panes,
    marks,
    links,
    note: `w${index} is w${index - nk} XOR temp, where temp comes from w${index - 1}. ${extra}`,
  };
}

// The round key segments. rk0 is the start step, and rk{n} holds the steps that generate words 4n to
// 4n+3. Word i is generated at step i - Nk + 1. A round key with no generated word (AES-256 round key 1)
// gets a zero-length segment at step 0, so its chip lands on the start step.
function roundKeySegments(nk: number, nr: number, total: number): Segment[] {
  const segments: Segment[] = [
    { id: "rk0", title: "Round key 0", start: 0, length: 1 },
  ];
  for (let round = 1; round <= nr; round++) {
    const first = Math.max(4 * round, nk);
    const last = Math.min(4 * round + 3, total - 1);
    const count = Math.max(last - first + 1, 0);
    segments.push({
      id: `rk${round}`,
      title: `Round key ${round}`,
      start: count > 0 ? first - nk + 1 : 0,
      length: count,
    });
  }
  return segments;
}

// The key schedule trace. Step key/start holds the cipher key words, and each later step generates one
// word w[i]. A word that does not exist yet is null (D-39). The key sizes give 44, 52 and 60 words, so
// 40, 46 and 52 generated steps. Step ids, line ids and the words pane are the ones from plan 11.
export function buildAesKeyTrace(key: Uint8Array): Trace {
  const size = keySizeForLength(key.length);
  if (size === null) {
    throw new RangeError(
      `AES key must be 16, 24 or 32 bytes, found ${key.length}`,
    );
  }
  const words = expandKey(key);
  const nk = size / 32;
  const total = words.length;
  const nr = total / 4 - 1;

  const steps: Step[] = [startStep(words, nk)];
  for (let index = nk; index < total; index++) {
    steps.push(wordStep(words, index, nk));
  }

  return arrayTrace(steps, roundKeySegments(nk, nr, total));
}
