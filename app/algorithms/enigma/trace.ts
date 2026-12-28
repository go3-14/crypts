// The Enigma trace on the frozen envelope (app/trace/FORMAT.md). It shows one letter as nine stages of the
// signal path, for every letter of the message (up to the player limit). The panes are:
//   in      the plaintext letters, shared by every step (a constant needs no link)
//   wiring  a 3 by 26 grid: the forward wiring of the left, middle and right rotors, one row each
//   signal  the letter after each stage, history for the whole message, 9 cells per letter
//   out     the ciphertext letters, filled as each letter finishes
// Only the encrypt direction is built: the Enigma is its own inverse, so decrypt is the same trace.
import {
  EnigmaSettingsError,
  ROTOR_WIRINGS,
  enigmaLetters,
  enigmaPressKey,
  validateEnigmaSettings,
  type EnigmaPress,
  type EnigmaSettings,
  type EnigmaStage,
} from "../../engine/enigma";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { ENIGMA_LISTING_ID, ENIGMA_STAGE_LINE } from "./listing";

export interface EnigmaTraceInput {
  // The message. Spaces and punctuation are removed and do not step the rotors.
  text: string;
  settings: EnigmaSettings;
  // The page's direction. In decrypt mode the message is the ciphertext, so the input tape is labelled and roled
  // as ciphertext and the output tape as plaintext. The stepping is the same in both directions.
  mode?: "encrypt" | "decrypt";
}

// The message the step player shows when it cannot show every letter. The player counts letters, not characters.
export function limitMessageOf(text: string): string | null {
  return enigmaLetters(text).length > PLAYER_CHAR_LIMIT
    ? `Only the first ${PLAYER_CHAR_LIMIT} letters are shown in the step player.`
    : null;
}

const STAGE_COUNT = 9;

// What each stage does, as one sentence the reader can follow. The letter before and after is added.
const STAGE_TEXT: Readonly<Record<EnigmaStage, string>> = {
  "plugboard-in": "The plugboard swaps it",
  "right-forward": "The right rotor, forward, moves it",
  "middle-forward": "The middle rotor, forward, moves it",
  "left-forward": "The left rotor, forward, moves it",
  reflector: "Reflector B sends it back along the path",
  "left-back": "The left rotor, back, moves it",
  "middle-back": "The middle rotor, back, moves it",
  "right-back": "The right rotor, back, moves it",
  "plugboard-out": "The plugboard swaps it again",
};

const EMPTY_NOTE =
  "Enter a message above. Letters A to Z are used. Spaces and punctuation are removed and do not step the rotors.";

// The rotor names and the alphabet are fixed, so the grid's column labels are too.
const COLUMN_LABELS: string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

// The trace for a message under one setting. It throws an EnigmaSettingsError for a refused setting, as the
// engine does, so no trace is built from a setting that the engine would not use.
export function buildEnigmaTrace(input: EnigmaTraceInput): Trace {
  const validation = validateEnigmaSettings(input.settings);
  if (!validation.ok) {
    throw new EnigmaSettingsError(validation);
  }
  const { settings } = input;
  const letters = Array.from(enigmaLetters(input.text)).slice(
    0,
    PLAYER_CHAR_LIMIT,
  );
  const count = letters.length;

  // Each press starts from the window the one before it left. This is the same stepping as enigmaEncrypt.
  const presses: { start: string; press: EnigmaPress }[] = [];
  let start = settings.window;
  for (const letter of letters) {
    const press = enigmaPressKey({ ...settings, window: start }, letter);
    presses.push({ start, press });
    start = press.windowAfter;
  }

  const inCells: string[] = letters;
  const signalCells: string[] = presses.flatMap(({ press }) =>
    press.steps.map((step) => step.letter),
  );
  const outCells: string[] = presses.map(({ press }) => press.output);
  const wiringCells: string[] = settings.order.flatMap((rotor) =>
    Array.from(ROTOR_WIRINGS[rotor]),
  );
  const rowLabels: string[] = [
    `Left ${settings.order[0]}`,
    `Middle ${settings.order[1]}`,
    `Right ${settings.order[2]}`,
  ];

  const decrypting = input.mode === "decrypt";
  const panes = (signalFilled: number, outFilled: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: decrypting ? "Ciphertext" : "Plaintext",
      role: decrypting ? "cipher" : "plain",
      format: "char",
      cells: inCells,
    },
    {
      kind: "grid",
      id: "wiring",
      label: "Rotor wiring, forward",
      role: "key",
      format: "char",
      rows: 3,
      cols: 26,
      order: "row",
      cells: wiringCells,
      rowLabels,
      colLabels: COLUMN_LABELS,
    },
    {
      kind: "tape",
      id: "signal",
      label: "Signal path",
      role: "state",
      format: "char",
      cells: signalCells,
      filled: signalFilled,
    },
    {
      kind: "tape",
      id: "out",
      label: decrypting ? "Plaintext" : "Ciphertext",
      role: decrypting ? "plain" : "cipher",
      format: "char",
      cells: outCells,
      filled: outFilled,
    },
  ];

  const steps: Step[] = [
    {
      id: "enc/start",
      line: { listing: ENIGMA_LISTING_ID, id: "loop" },
      ran: ["loop"],
      panes: panes(0, 0),
      marks: [],
      links: [],
      note:
        count === 0
          ? EMPTY_NOTE
          : `Step 0: the rotors start at ${settings.window}. No letter has been processed. Press Step forward or Space to begin.`,
    },
  ];

  presses.forEach(({ start: before, press }, i) => {
    const letter = letters[i] ?? "";
    const after = press.windowAfter;
    press.steps.forEach((stage, j) => {
      const k = i * STAGE_COUNT + j;
      const isFirst = j === 0;
      const isLast = j === STAGE_COUNT - 1;
      const toCell: CellRef = { pane: "signal", cell: k };
      const fromCell: CellRef = isFirst
        ? { pane: "in", cell: i }
        : { pane: "signal", cell: k - 1 };
      const links: Link[] = [{ to: toCell, from: [fromCell] }];
      // The tape follows the letter, not the small step: the player marks the current column from the write
      // mark, so every stage of letter i marks column i of the letter tapes (plaintext and ciphertext).
      const letterIn: CellRef = { pane: "in", cell: i };
      const letterOut: CellRef = { pane: "out", cell: i };
      const marks: Mark[] = [
        { ref: letterIn, mark: "read" },
        { ref: letterOut, mark: "write" },
      ];
      if (isLast) {
        // The output letter is the plugboard's value, computed from the letter before it.
        links.push({
          to: letterOut,
          from: [{ pane: "signal", cell: k - 1 }],
        });
      }
      const previous = isFirst ? letter : (press.steps[j - 1]?.letter ?? "");
      const lead = isFirst
        ? `Letter ${i + 1} of ${count} is ${letter}. The rotors step from ${before} to ${after}. `
        : "";
      const tail = isLast
        ? ` Letter ${i + 1} of ${count} is done, and its output is ${stage.letter}.`
        : "";
      const ran = [
        ...(isFirst ? ["loop", "step"] : []),
        ENIGMA_STAGE_LINE[stage.stage],
        ...(isLast ? ["emit"] : []),
      ];
      steps.push({
        id: `enc/c${i + 1}/s${j + 1}`,
        line: {
          listing: ENIGMA_LISTING_ID,
          id: ENIGMA_STAGE_LINE[stage.stage],
        },
        ran,
        panes: panes(k + 1, isLast ? i + 1 : i),
        marks,
        links,
        note: `${lead}${STAGE_TEXT[stage.stage]}: ${previous} becomes ${stage.letter}.${tail}`,
      });
    });
  });

  return arrayTrace(steps, [
    {
      id: "enc",
      title: decrypting ? "Decrypt" : "Encrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
