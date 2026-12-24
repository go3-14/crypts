// The replay of the best restart (plan 03-28, D-09, UI-SPEC "Simple substitution", Replay). The engine logs each
// accepted swap of a restart (AcceptedSwap). This module turns that log into an eager trace on the frozen envelope
// (app/trace/FORMAT.md). Step 0 holds the key at the start of the restart, and each later step is one logged swap,
// so the step count is the logged swap count plus one. The replay never invents a swap: a log cut at the engine cap
// stops at the cap, and says so.
//
// The text the replay shows is the text the search scored: the characters up to the last of the first
// SEARCH_TEXT_LETTER_LIMIT letters. Letters after that are not in the replay, because the search did not score them.
// Pure: no React and no DOM, so it is tested in Node.
import {
  decryptSubstitution,
  SubstitutionKeyError,
  validateKey,
} from "../../engine/substitution";
import {
  replaySwaps,
  SEARCH_TEXT_LETTER_LIMIT,
  type AcceptedSwap,
  type RestartResult,
} from "../../engine/substitution-search";
import { arrayTrace } from "../../trace/index";
import type {
  CellRef,
  Link,
  Mark,
  Pane,
  Step,
  TapePane,
  Trace,
} from "../../trace/types";
import { sortRestarts } from "./results";
import { isBusy, type SearchRun } from "./searchRun";

export const REPLAY_LISTING_ID = "substitution-replay";

// The listing the steps point at. It is not drawn: the replay shows the step text and the two tapes.
export const REPLAY_LISTING: readonly { id: string; code: string }[] = [
  { id: "start", code: "key ← the key at the start of the restart" },
  {
    id: "swap",
    code: "swap the cipher letters a and b in the key, and decrypt the text with it",
  },
];

const ALPHABET = 26;
const CODE_A = 65;

// The start note, as UI-SPEC gives it (Replay start).
const START_NOTE =
  "Swap 0: the key from the start of this restart. Press Step forward or Space to begin.";
const END_NOTE = " Done. The last swap of the best restart has been shown.";
// The step text is read aloud after each manual step, so it holds only the start of the text. The box above it
// shows the whole text.
const PREVIEW_LETTERS = 32;
const CAPPED_NOTE =
  " The log stops here, because this restart made more swaps than the log holds.";

// 0 to 25 for an ASCII letter in either case, otherwise -1. Only ASCII counts, as the engine counts letters.
function letterIndex(ch: string): number {
  const code = ch.codePointAt(0) ?? -1;
  if (code >= 97 && code <= 122) return code - 97;
  if (code >= CODE_A && code <= 90) return code - CODE_A;
  return -1;
}

function capital(index: number): string {
  return String.fromCharCode(CODE_A + index);
}

// The decimals the scores of one replay are written with: the fewest, at least one, that show the rise of every
// swap. One decimal can show the same figure before and after a small rise, and then the step text would say the
// score did not rise. One count for the whole replay keeps each score written the same way on every step.
export function scoreDigits(swaps: readonly AcceptedSwap[]): number {
  for (let digits = 1; digits <= 15; digits++) {
    if (
      swaps.every(
        (swap) => swap.before.toFixed(digits) !== swap.after.toFixed(digits),
      )
    ) {
      return digits;
    }
  }
  return 15;
}

// The start of the text, with an ellipsis when there is more of it, and otherwise a full stop.
function previewOf(chars: readonly string[]): string {
  return chars.length > PREVIEW_LETTERS
    ? `${chars.slice(0, PREVIEW_LETTERS).join("").trimEnd()}\u2026`
    : `${chars.join("")}.`;
}

// The decrypted letter in the case of the ciphertext character it replaces.
function matchCase(input: string, upper: string): string {
  const code = input.codePointAt(0) ?? 0;
  return code >= 97 && code <= 122 ? upper.toLowerCase() : upper;
}

// The text the search scored, and whether the text had more letters than the search scored. The text keeps the
// characters up to the last scored letter, so the replay shows nothing that the search did not read.
export function scoredPrefix(text: string): { text: string; cut: boolean } {
  const kept: string[] = [];
  let letters = 0;
  for (const ch of text) {
    if (letterIndex(ch) >= 0) {
      if (letters === SEARCH_TEXT_LETTER_LIMIT) {
        return { text: kept.join(""), cut: true };
      }
      letters += 1;
    }
    kept.push(ch);
  }
  return { text: kept.join(""), cut: false };
}

export interface ReplayInput {
  // The break text the run read. Only its scored letters are replayed.
  readonly text: string;
  // The key at the start of the restart, in encryption order (index is the plain letter).
  readonly startKey: string;
  readonly startScore: number;
  // The accepted swaps the engine logged, in order.
  readonly swaps: readonly AcceptedSwap[];
  // True when the restart accepted more swaps than the log holds.
  readonly swapLogTruncated: boolean;
}

export interface ReplayModel {
  readonly trace: Trace;
  // The logged swaps, one per step after the start step.
  readonly swaps: readonly AcceptedSwap[];
  readonly startKey: string;
  readonly startScore: number;
  // The key after the last logged swap. It is the best key only when the log was not cut.
  readonly lastKey: string;
  readonly swapLogTruncated: boolean;
  // The text the replay shows, and whether the search left letters out of it.
  readonly shownText: string;
  readonly textCut: boolean;
}

// Builds the replay trace. The key and text panes are updated one logged swap at a time, and each change is
// linked, so the trace checker (traceViolations) accepts every step. The result is checked against the engine:
// the last key must be the engine's replay of the log, and the last text the engine's decryption of the shown text.
export function buildReplay(input: ReplayInput): ReplayModel {
  const check = validateKey(input.startKey);
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  const shown = scoredPrefix(input.text);
  const chars = Array.from(shown.text);
  // The cipher letter index of each displayed character, or -1 for a character that is not a letter.
  const cipherOf = chars.map(letterIndex);
  // The displayed positions of each cipher letter, so a swap rewrites only the positions it touches.
  const positionsOf: number[][] = Array.from({ length: ALPHABET }, () => []);
  cipherOf.forEach((cipher, position) => {
    if (cipher >= 0) positionsOf[cipher]?.push(position);
  });

  // key[p] is the cipher letter for plain letter p. plainOf[c] is the plain letter p whose key cell holds c.
  const key: string[] = Array.from(check.key);
  const plainOf: number[] = new Array<number>(ALPHABET).fill(0);
  key.forEach((letter, plain) => {
    plainOf[letterIndex(letter)] = plain;
  });
  const out: string[] = chars.map((ch, position) => {
    const cipher = cipherOf[position] ?? -1;
    return cipher < 0 ? ch : matchCase(ch, capital(plainOf[cipher] ?? 0));
  });

  const inPane: TapePane = {
    kind: "tape",
    id: "in",
    label: "Ciphertext",
    role: "cipher",
    format: "char",
    cells: chars,
  };
  const panes = (keyCells: string[], outCells: string[]): Pane[] => [
    {
      kind: "tape",
      id: "key",
      label: "Key, A to Z",
      role: "key",
      format: "char",
      cells: keyCells,
    },
    inPane,
    {
      kind: "tape",
      id: "out",
      label: "Text with this key",
      role: "recovered",
      format: "char",
      cells: outCells,
    },
  ];

  const steps: Step[] = [];
  // Step 0 assigns the key and the text from the start key. These are constants, so each link has no source.
  const startLinks: Link[] = [
    ...key.map((_, plain) => ({
      to: { pane: "key", cell: plain },
      from: [],
    })),
    ...out.map((_, position) => ({
      to: { pane: "out", cell: position },
      from: [],
    })),
  ];
  steps.push({
    id: "replay/start",
    line: { listing: REPLAY_LISTING_ID, id: "start" },
    ran: ["start"],
    panes: panes(key.slice(), out.slice()),
    marks: [],
    links: startLinks,
    note: START_NOTE,
  });

  const digits = scoreDigits(input.swaps);
  input.swaps.forEach((swap, index) => {
    const a = letterIndex(swap.a);
    const b = letterIndex(swap.b);
    if (a < 0 || b < 0 || a === b) {
      throw new RangeError(
        `A logged swap must name two different letters, not "${swap.a}" and "${swap.b}".`,
      );
    }
    // The plain letters that hold a and b now, before the swap.
    const plainA = plainOf[a] ?? 0;
    const plainB = plainOf[b] ?? 0;
    key[plainA] = swap.b;
    key[plainB] = swap.a;
    plainOf[a] = plainB;
    plainOf[b] = plainA;

    // Exactly the text positions whose cipher letter is a or b change. Their plain letter is now the other one.
    const changed = [...(positionsOf[a] ?? []), ...(positionsOf[b] ?? [])].sort(
      (x, y) => x - y,
    );
    for (const position of changed) {
      const cipher = cipherOf[position] ?? 0;
      out[position] = matchCase(
        chars[position] ?? "",
        capital(plainOf[cipher] ?? 0),
      );
    }

    const keyLinks: Link[] = [plainA, plainB].map((plain) => ({
      to: { pane: "key", cell: plain },
      from: [
        { pane: "key", cell: plainA },
        { pane: "key", cell: plainB },
      ],
    }));
    const textLinks: Link[] = changed.map((position) => ({
      to: { pane: "out", cell: position },
      from: [
        { pane: "in", cell: position },
        { pane: "key", cell: plainA },
        { pane: "key", cell: plainB },
      ],
    }));
    const marks: Mark[] = [
      ...[plainA, plainB].map((plain) => ({
        ref: { pane: "key", cell: plain } as CellRef,
        mark: "write" as const,
      })),
      ...changed.flatMap((position) => [
        {
          ref: { pane: "in", cell: position } as CellRef,
          mark: "read" as const,
        },
        {
          ref: { pane: "out", cell: position } as CellRef,
          mark: "write" as const,
        },
      ]),
    ];

    const isLast = index === input.swaps.length - 1;
    const tail = !isLast ? "" : input.swapLogTruncated ? CAPPED_NOTE : END_NOTE;
    steps.push({
      id: `replay/s${index + 1}`,
      line: { listing: REPLAY_LISTING_ID, id: "swap" },
      ran: ["swap"],
      panes: panes(key.slice(), out.slice()),
      marks,
      links: [...keyLinks, ...textLinks],
      note: `Swap ${swap.a} and ${swap.b} in the key. The score rises from ${swap.before.toFixed(digits)} to ${swap.after.toFixed(digits)}. The text now reads: ${previewOf(out)}${tail}`,
    });
  });

  // The engine's own replay of the log, and its own decryption, must agree with what the steps show.
  const lastKey = key.join("");
  if (lastKey !== replaySwaps(check.key, input.swaps)) {
    throw new Error("replay key diverges from the engine");
  }
  if (out.join("") !== decryptSubstitution(shown.text, lastKey)) {
    throw new Error("replay text diverges from the engine");
  }

  const trace = arrayTrace(steps, [
    {
      id: "replay",
      title: "Best restart",
      start: 0,
      length: steps.length,
    },
  ]);
  return {
    trace,
    swaps: input.swaps,
    startKey: check.key,
    startScore: input.startScore,
    lastKey,
    swapLogTruncated: input.swapLogTruncated,
    shownText: shown.text,
    textCut: shown.cut,
  };
}

// The restart the replay shows, which follows the results panel. A finished run shows its best candidate's restart.
// A stopped or failed run shows the top finished restart, as the results panel does. Nothing is shown while the
// run is still going, because its best restart is not yet final.
export function bestRestartOf(run: SearchRun): RestartResult | null {
  if (run.status === "finished" && run.finished !== null) {
    const bestRestart = run.finished.bestCandidate.restart;
    return run.restarts.find((item) => item.restart === bestRestart) ?? null;
  }
  if (isBusy(run.status)) return null;
  return sortRestarts(run.restarts)[0] ?? null;
}
