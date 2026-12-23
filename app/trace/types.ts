// Trace envelope shared by every algorithm. The envelope has four pane kinds (tape, grid,
// words and bits); the Vigenere trace uses only tapes. The format is provisional until the
// Phase 2 freeze. Trace values are plain data: no JSX, no colours and no closures over UI state.

export type Role = "plain" | "key" | "cipher" | "state" | "recovered";

// An index, or a name such as 'a', 'R' or 'lambda'.
export type CellId = number | string;

export interface CellRef {
  pane: string;
  cell: CellId;
  bit?: number;
}

export type Format = "char" | "hex" | "dec" | "bin";

export type Value = number | bigint | string;

interface PaneBase {
  id: string;
  label: string;
  role: Role;
}

export interface TapePane extends PaneBase {
  kind: "tape";
  format: Format;
  cells: readonly Value[];
  // Output produced so far. Cells at or beyond this index have no value yet.
  filled?: number;
}

export interface GridPane extends PaneBase {
  kind: "grid";
  format: Format;
  rows: number;
  cols: number;
  // How the cells array maps onto rows and columns. AES state is column-major.
  order: "row" | "column";
  // null marks an empty cell.
  cells: readonly (Value | null)[];
  rowLabels?: string[];
  colLabels?: string[];
}

// A linear list of 32-bit words, for the key schedule and the SHA-256 registers.
export interface WordsPane extends PaneBase {
  kind: "words";
  format: Format;
  // Unsigned 32-bit values. null marks a word with no value yet.
  cells: readonly (number | null)[];
  // Output produced so far. Cells at or beyond this index have no value yet.
  filled?: number;
}

// A rows-by-columns grid of single bits, for the avalanche difference.
export interface BitsPane extends PaneBase {
  kind: "bits";
  rows: number;
  cols: number;
  // How the cells array maps onto rows and columns, as for GridPane.
  order: "row" | "column";
  // null marks a bit with no value yet.
  cells: readonly (0 | 1 | null)[];
}

// The curve pane is deliberately absent. It is a trial-only kind until the ECC trial
// passes (D-27). Add a kind here, and the Adapters type below forces an adapter for it.
export type Pane = TapePane | GridPane | WordsPane | BitsPane;

// `to` is a cell in this step. `from` are cells in the previous step.
export interface Link {
  to: CellRef;
  from: readonly CellRef[];
  worked?: string;
}

export type Ask =
  | { kind: "cells"; prompt: string; targets: readonly CellRef[] }
  | {
      kind: "choice";
      prompt: string;
      options: readonly string[];
      answer: number;
    };

export interface Mark {
  ref: CellRef;
  mark: "read" | "write" | "focus";
}

export interface Step {
  // Stable across extensions of the input: the step for position k keeps its id.
  id: string;
  // The main line of the listing for this step. The id is never a line number.
  line: { listing: string; id: string };
  // Every listing line id this step executes, in execution order. Includes line.id.
  ran: readonly string[];
  // Full snapshot of what is visible at this step.
  panes: readonly Pane[];
  marks: readonly Mark[];
  links: readonly Link[];
  // Worked values may be hidden while a prediction is pending.
  formula?: { general: string; worked?: string };
  // Plain text only.
  note: string;
  ask?: Ask;
  // True when a component was removed by a variant.
  skipped?: boolean;
}

export interface Segment {
  id: string;
  title: string;
  start: number;
  length: number;
}

export interface Trace {
  readonly length: number;
  readonly segments: readonly Segment[];
  at(index: number): Step;
  // Returns -1 when no step has this id.
  find(stepId: string): number;
}

// One adapter per pane kind. Lets the invariant checker and later prediction code work
// without knowing the algorithm.
export interface PaneAdapter<P extends Pane> {
  cells(pane: P): CellId[];
  read(pane: P, cell: CellId): Value | null | undefined;
}

export type Adapters = {
  [K in Pane["kind"]]: PaneAdapter<Extract<Pane, { kind: K }>>;
};
