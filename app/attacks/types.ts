// Shared attack and attack-map vocabulary. Every attack and every attack-map row uses these
// types. This file imports nothing from the catalogue or the UI, so it can run in a worker.

/**
 * One progress report from a running attack. The snapshot is bounded by the attack itself:
 * the top candidates and a histogram, never the full history of the run.
 */
export interface AttackProgress {
  /** Units of work finished so far. */
  done: number;
  /** Total units of work for the run. */
  total: number;
  /** Plain text describing the current step. Never HTML. */
  label: string;
  /** Bounded, plain data for the page. */
  snapshot: unknown;
}

/**
 * An attack is a generator: it yields progress and returns its final result.
 *
 * Yield contract: an attack must yield often, with at most a few milliseconds of work between
 * two yields. The harness cannot split one step of work, and it posts progress only at a yield,
 * so a longer step makes the gap between progress messages longer by the same amount.
 */
export type AttackRun<R> = Generator<AttackProgress, R, void>;

/** Builds a run from parameters that arrived over the worker message channel. */
export type AttackFactory = (params: unknown) => AttackRun<unknown>;

/** Attacks keyed by name. Each algorithm's attacks/index.ts exports one of these. */
export type AttackRegistry = Record<string, AttackFactory>;

/**
 * Why a scheme is weak. The attack map shows cause and feasibility as separate columns,
 * and these values are the same on every page. "none-known" is for an attack on a full scheme
 * where no weakness is known, so the row names no cause.
 */
export type AttackCause =
  "algorithm" | "parameters" | "misuse" | "implementation" | "none-known";

/**
 * How practical an attack is. The attack map shows this as its own column, and these values
 * are the same on every page.
 */
export type Feasibility =
  "practical" | "toy-only" | "misuse-only" | "none-known";

/**
 * How an attack is demonstrated on the page. Live kinds run in the attack runner or the charts;
 * text-only rows are explained without a run. "simulated-below" is a model of the attack,
 * not a measurement, and is shown below the map.
 */
export type DemoKind =
  | "live-above"
  | "live-below"
  | "live-below-limited"
  | "text-only"
  | "simulated-below";

/**
 * The technique a row uses. The attack index groups rows by `id`, across pages. Every row that
 * shares an id must give the same `name`. The cause and feasibility stay on each row, because
 * the same technique can be a different weakness on different pages (C53).
 */
export interface AttackTechnique {
  /** Stable, public id, such as "brute-force-keys". Never changes after release. */
  id: string;
  /** Display name, the same on every row that shares the id. */
  name: string;
}

/**
 * One row of the attack map. The columns are the same on every page: what the attack needs,
 * what it exploits, its result and complexity, then the cause, feasibility and demo columns,
 * each with a note.
 */
export interface AttackMapRow {
  /** Row id, unique within its page. The public anchor is attack-<id>, and demo-<id> for a live demo. */
  id: string;
  name: string;
  technique: AttackTechnique;
  needs: string;
  exploits: string;
  /**
   * The exploits text as parts, when a power or index needs a real superscript. A string part is text and a
   * { sup } part is set as a superscript. It must read the same as `exploits`.
   */
  exploitsParts?: readonly (string | { sup: string })[];
  result: string;
  complexity: string;
  /**
   * The complexity as parts, when a power needs a real superscript. A string part is text and a
   * { sup } part is set as a superscript. It must read the same as `complexity`.
   */
  complexityParts?: readonly (string | { sup: string })[];
  cause: AttackCause;
  causeNote: string;
  feasibility: Feasibility;
  feasibilityNote: string;
  demo: DemoKind;
  demoNote: string;
  /** A link to a page the note names, such as a planned page. Rendered after the note. */
  demoLink?: { to: string; label: string };
}
