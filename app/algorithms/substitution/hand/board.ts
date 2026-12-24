// The hand board state for the simple substitution break (UI-SPEC, "Break it by hand"). Pure: no DOM
// types, no React and no imports from the UI. The board holds 26 guesses, one for each ciphertext
// letter, and a lock flag for each row. A guess is the plaintext letter the learner thinks a ciphertext
// letter stands for. The board never changes the encryption key on the page.

export const BOARD_SIZE = 26;

const CODE_A = 65;
const CODE_Z = 90;
const CODE_LOWER_A = 97;
const CODE_LOWER_Z = 122;
const CASE_OFFSET = 32;

export interface HandBoardState {
  // Index 0 is the row for cipher letter A. Each entry is "" or one capital letter.
  readonly guesses: readonly string[];
  readonly locked: readonly boolean[];
}

export type HandBoardAction =
  | { type: "setGuess"; cipher: number; letter: string }
  | { type: "clearGuess"; cipher: number }
  | { type: "toggleLock"; cipher: number };

// Why an action did nothing. The board keeps its state in every refusal.
// A locked row refuses any change to its guess. A letter already guessed for another row is refused
// (UI-SPEC C38): the board never swaps two guesses and never keeps a conflicting one.
export type HandBoardRefusal =
  | { reason: "locked"; cipher: number }
  | { reason: "empty"; cipher: number }
  | { reason: "conflict"; cipher: number; other: number; letter: string };

export interface HandBoardResult {
  readonly state: HandBoardState;
  readonly refusal: HandBoardRefusal | null;
}

// One cell of the plaintext so far. A guessed letter shows the guess, an unknown letter shows a middle
// dot, and any other character passes through unchanged.
export type PlainCell =
  | { kind: "guess"; char: string; locked: boolean }
  | { kind: "unknown"; char: "·" }
  | { kind: "text"; char: string };

export function emptyHandBoard(): HandBoardState {
  return {
    guesses: Array.from({ length: BOARD_SIZE }, () => ""),
    locked: Array.from({ length: BOARD_SIZE }, () => false),
  };
}

// The capital letter for one typed character, or null when it is not an ASCII letter.
export function guessLetter(raw: string): string | null {
  const code = raw.codePointAt(0) ?? -1;
  if (Array.from(raw).length !== 1) return null;
  const upper =
    code >= CODE_LOWER_A && code <= CODE_LOWER_Z ? code - CASE_OFFSET : code;
  return upper >= CODE_A && upper <= CODE_Z ? String.fromCharCode(upper) : null;
}

// The 0 to 25 position of an ASCII letter in the ciphertext, or -1 for anything else.
export function cipherIndex(ch: string): number {
  const code = ch.codePointAt(0) ?? -1;
  if (code >= CODE_LOWER_A && code <= CODE_LOWER_Z) return code - CODE_LOWER_A;
  if (code >= CODE_A && code <= CODE_Z) return code - CODE_A;
  return -1;
}

function isRow(cipher: number): boolean {
  return Number.isInteger(cipher) && cipher >= 0 && cipher < BOARD_SIZE;
}

// The other row that already guesses this letter, or null when no other row does.
export function conflictingRow(
  state: HandBoardState,
  cipher: number,
  letter: string,
): number | null {
  for (let row = 0; row < BOARD_SIZE; row++) {
    if (row !== cipher && state.guesses[row] === letter) return row;
  }
  return null;
}

function replaceAt<T>(list: readonly T[], index: number, value: T): T[] {
  return list.map((item, i) => (i === index ? value : item));
}

// Applies one action. A refused action returns the same state and the reason for the refusal.
export function applyHandBoardAction(
  state: HandBoardState,
  action: HandBoardAction,
): HandBoardResult {
  const { cipher } = action;
  if (!isRow(cipher)) return { state, refusal: null };

  if (action.type === "toggleLock") {
    const next = !state.locked[cipher];
    // A lock keeps a guess fixed for the search, so a row without a guess has nothing to lock.
    if (next && state.guesses[cipher] === "") {
      return { state, refusal: { reason: "empty", cipher } };
    }
    return {
      state: { ...state, locked: replaceAt(state.locked, cipher, next) },
      refusal: null,
    };
  }

  if (state.locked[cipher]) {
    return { state, refusal: { reason: "locked", cipher } };
  }

  if (action.type === "clearGuess") {
    return {
      state: { ...state, guesses: replaceAt(state.guesses, cipher, "") },
      refusal: null,
    };
  }

  const letter = guessLetter(action.letter);
  if (letter === null) return { state, refusal: null };

  const other = conflictingRow(state, cipher, letter);
  if (other !== null) {
    return {
      state,
      refusal: { reason: "conflict", cipher, other, letter },
    };
  }
  return {
    state: { ...state, guesses: replaceAt(state.guesses, cipher, letter) },
    refusal: null,
  };
}

// How many rows have a guess, and how many are locked. The board reports these and never a count of
// correct guesses, because the board cannot know the learner's key.
export function boardCounts(state: HandBoardState): {
  filled: number;
  locked: number;
} {
  return {
    filled: state.guesses.filter((guess) => guess !== "").length,
    locked: state.locked.filter((flag) => flag).length,
  };
}

// The ciphertext with the guesses applied. Each ciphertext letter with a guess shows the guess, each
// letter without one shows a middle dot, and every other character is copied unchanged.
export function plaintextSoFar(
  ciphertext: string,
  state: HandBoardState,
): PlainCell[] {
  return Array.from(ciphertext).map((ch): PlainCell => {
    const index = cipherIndex(ch);
    if (index < 0) return { kind: "text", char: ch };
    const guess = state.guesses[index] ?? "";
    if (guess === "") return { kind: "unknown", char: "·" };
    return { kind: "guess", char: guess, locked: state.locked[index] ?? false };
  });
}
