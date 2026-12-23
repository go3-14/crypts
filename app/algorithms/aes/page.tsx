// The AES page, part 1: the Overview, the input panel, and the cipher player with its header,
// explanation, keyboard map and round strip. The What it leaks and How it breaks sections keep their
// headings here, and their content is added by plans 24 to 27.
import { Fragment, useId, useMemo, useState, type ReactNode } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { NR_BY_KEY_SIZE } from "../../engine/aes";
import { findEntry } from "../../catalogue/catalogue";
import { Player, type StepExplanation } from "../../ui/player/Player";
import { usePlayer } from "../../ui/player/PlayerProvider";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import type { Step, Trace } from "../../trace/types";
import { AES_DEFAULT_EXAMPLE } from "./examples";
import { AES_DECRYPT_LISTING, AES_ENCRYPT_LISTING } from "./listing";
import { AES_KEY_ROWS } from "./keyRows";
import { AES_MANIFEST } from "./manifest";
import {
  baseOperationId,
  hexByte,
  operationNameFor,
  type AesDirection,
} from "./copy";
import { workedFormulaFor, type FormulaValues } from "./formula";
import {
  counterFor,
  explainStep,
  headerFor,
  namesFor,
  outputOf,
  roundOfId,
} from "./playerText";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
  type AesGranularity,
} from "./trace";
import { RoundStrip } from "./ui/RoundStrip";
import { StateGrid, type StateGridCell } from "../../ui/views/StateGrid";
import { AesInputPanel, type AesSourceLine } from "./ui/AesInputPanel";
import {
  checkPlaintext,
  displayBytes,
  exampleById,
  stateForExample,
  type AesFieldState,
  type AesMode,
  type LastValidKey,
} from "./ui/aesInputState";
import { FiniteFieldNote } from "./ui/FiniteFieldNote";
import { RoundStructureNote } from "./ui/RoundStructureNote";
import "./ui/aes.css";
import "./ui/page.css";

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

// The example notes end with this claim. The input panel adds it again when the output matches, so the
// page passes the source alone and the claim is never shown twice or shown when it does not hold.
const MATCH_CLAIM = " Matches the published result.";

// The AES tracer has no tape panes, so the player shows no tape window (UI spec, Cipher player).
const NO_TAPES: readonly string[] = [];
const OUTPUT_PANE_ID = "after";
const ASOF = findEntry("aes")?.asOf ?? "";

// The round strip names its rounds by segment, which the AES trace names r0 to rNr.
const segmentIdOf = (round: number): string => `r${round}`;

// Parses an even-length hex string of the published example. Anything else is a programming error.
function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-fA-F]{2})*$/.test(hex)) {
    throw new RangeError(`not an even-length hex string: ${hex}`);
  }
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
}

// What the trace is built from. The key and the block are the last valid values: a typed value that
// does not check is never used, and the results keep the last valid pair until the input is valid.
interface Session {
  mode: AesMode;
  input: AesFieldState;
  block: Uint8Array;
  key: LastValidKey;
}

const INITIAL_SESSION: Session = {
  mode: "encrypt",
  input: stateForExample(
    AES_DEFAULT_EXAMPLE,
    { plaintextFormat: "hex", keyFormat: "hex" },
    "encrypt",
  ),
  block: hexToBytes(AES_DEFAULT_EXAMPLE.plaintextHex),
  key: {
    keySize: AES_DEFAULT_EXAMPLE.keySize,
    keyBytes: hexToBytes(AES_DEFAULT_EXAMPLE.keyHex),
  },
};

// The trace of one session. Encrypt and decrypt build the same kind of trace (D-06).
function traceOf(
  mode: AesMode,
  key: Uint8Array,
  block: Uint8Array,
  granularity: AesGranularity,
): Trace {
  const input = { key, block, granularity };
  return mode === "decrypt"
    ? buildAesDecryptTrace(input)
    : buildAesEncryptTrace(input);
}

// The bytes of one grid pane of a step, read as numbers. A step that has no such grid is a bug.
function gridNumbers(step: Step, paneId: string): number[] {
  const pane = step.panes.find((candidate) => candidate.id === paneId);
  if (pane === undefined || pane.kind !== "grid") {
    throw new Error(`step ${step.id} has no grid pane ${paneId}`);
  }
  return pane.cells.map((cell) => {
    if (typeof cell !== "number") {
      throw new Error(`grid pane ${paneId} has a pending cell`);
    }
    return cell;
  });
}

// The byte or column a step writes, from its id: /b{k} names a byte and /c{j} a column.
function unitOf(id: string): number | null {
  const match = /\/[bc](\d+)$/.exec(id);
  return match?.[1] === undefined ? null : Number(match[1]);
}

// The worked formula of a step, from the engine's own values. The byte is byte 0 at operation level,
// and the byte or column of the step in byte mode. A line is shown only when the engine agrees with the
// step's output (formula.ts). The start has no formula.
function formulaOf(step: Step, direction: AesDirection): Step["formula"] {
  const id = step.line.id;
  const base = baseOperationId(id);
  if (base === "load") {
    return undefined;
  }
  const isMix = base === "mix" || base === "inv-mix";
  const isArk = base === "ark" || base === "ark0";
  const unit = unitOf(step.id) ?? 0;
  const before = gridNumbers(step, "before");
  const after = gridNumbers(step, "after");
  const target = isMix ? unit * 4 : unit;
  const round = roundOfId(step.id) ?? 0;
  const keyCells = isArk ? gridNumbers(step, "key") : [];
  const values: FormulaValues = {
    input: before[target] ?? 0,
    key: isArk ? (keyCells[16 * round + target] ?? null) : null,
    output: after[target] ?? 0,
    ...(isMix ? { column: before.slice(target, target + 4) } : {}),
  };
  const result = workedFormulaFor(id, values, direction);
  if (result === null) {
    return undefined;
  }
  return result.worked === null
    ? { general: result.general }
    : { general: result.general, worked: result.worked };
}

// The cells of one side of a step's state, read from its grid pane. The After grid marks the bytes this
// step changed. The Before grid marks none, so the change is shown once (plan 26).
function gridCells(step: Step, side: "before" | "after"): StateGridCell[] {
  const before = gridNumbers(step, "before");
  const after = gridNumbers(step, "after");
  const shown = side === "before" ? before : after;
  return shown.map((value, index) => ({
    value,
    changed: side === "after" && before[index] !== after[index],
    filler: false,
  }));
}

// The grid name for one side of the step, as the UI spec gives it: State after SubBytes, round 1, 4 by 4.
function gridLabel(
  side: "before" | "after",
  name: string,
  round: number,
): string {
  return `State ${side} ${name}, round ${round}, 4 by 4. Column 0 is the first four bytes.`;
}

// The round a step belongs to. The start belongs to round 0 in encrypt and to round Nr in decrypt.
function roundOfStep(step: Step, direction: AesDirection, nr: number): number {
  if (step.id.endsWith("/start")) {
    return direction === "encrypt" ? 0 : nr;
  }
  return roundOfId(step.id) ?? 0;
}

interface StepViewsProps {
  trace: Trace;
  step: Step;
  index: number;
  direction: AesDirection;
  rounds: number;
}

// The round strip above the transport, and the before and after states of the step. The strip reads the
// player store for its jump, so it sits inside the player's provider.
function AesStepViews({
  trace,
  step,
  index,
  direction,
  rounds,
}: StepViewsProps) {
  const dispatch = usePlayer((state) => state.dispatch);
  const name = operationNameFor(direction, step.line.id);
  const round = roundOfStep(step, direction, rounds);
  return (
    <>
      <RoundStrip
        trace={trace}
        currentIndex={index}
        rounds={rounds}
        direction={direction}
        segmentIdOf={segmentIdOf}
        currentOperation={name}
        onJump={(target) => dispatch({ type: "jump", index: target })}
        label="Round"
      />
      <figure className="aes-state">
        <figcaption className="aes-state__caption">Before {name}</figcaption>
        <StateGrid
          label={gridLabel("before", name, round)}
          cells={gridCells(step, "before")}
        />
      </figure>
      <figure className="aes-state">
        <figcaption className="aes-state__caption">After {name}</figcaption>
        <StateGrid
          label={gridLabel("after", name, round)}
          cells={gridCells(step, "after")}
        />
      </figure>
    </>
  );
}

// The AES page. The trace is derived from the session with useMemo, and the page keeps no copy of it.
export default function AesPage() {
  const idBase = useId();
  const [session, setSession] = useState<Session>(INITIAL_SESSION);
  // Each byte of a step is shown only after the byte toggle of plan 25. Operations are shown here.
  const [granularity] = useState<AesGranularity>("operation");
  const { mode, block, key } = session;
  const direction: AesDirection = mode;
  const nr = NR_BY_KEY_SIZE[key.keySize];
  const trace = useMemo(
    () => traceOf(mode, key.keyBytes, block, granularity),
    [mode, key, block, granularity],
  );

  // A typed value updates the input. The block changes only when the plaintext checks, and the key
  // changes only when it is valid, so a failed check keeps the last valid value.
  const onInputChange = (next: AesFieldState) => {
    setSession((previous) => {
      const check = checkPlaintext(
        next.plaintextText,
        next.plaintextFormat,
        previous.mode,
      );
      return {
        mode: previous.mode,
        input: next,
        block: check.ok ? check.block : previous.block,
        key: next.lastValid ?? previous.key,
      };
    });
  };

  // Changing mode carries the output across as the new input (the WR-08 rule), so no value is lost.
  const onModeChange = (next: AesMode) => {
    if (next === mode) {
      return;
    }
    const output = outputOf(trace);
    setSession((previous) => {
      if (output === null) {
        return { ...previous, mode: next };
      }
      const shown = displayBytes(
        Uint8Array.from(output),
        previous.input.plaintextFormat,
      );
      return {
        mode: next,
        input: {
          ...previous.input,
          plaintextText: shown.text,
          plaintextFormat: shown.format,
        },
        block: Uint8Array.from(output),
        key: previous.key,
      };
    });
  };

  // The input panel loads an example through onChange, which already carries it. Nothing else
  // follows from choosing one, so the page has nothing to do here.
  const onExampleChange = () => undefined;

  const example = exampleById(session.input.exampleId);
  const output = outputOf(trace);
  const sourceLine: AesSourceLine | null =
    example === undefined
      ? null
      : {
          text: example.source.note.replace(MATCH_CLAIM, ""),
          matches:
            output !== null &&
            output.map(hexByte).join("") ===
              (mode === "encrypt"
                ? example.ciphertextHex
                : example.plaintextHex),
        };

  const header = (step: Step, index: number, lastIndex: number) =>
    [
      headerFor(direction, step, nr),
      counterFor(index, lastIndex, step.id),
    ] as const;

  // The finite field note is shown only where the field arithmetic is the operation (MixColumns and
  // InvMixColumns), and the round-level pair only on the last round's AddRoundKey. The field note is
  // always in the Overview.
  const explain = (step: Step): StepExplanation => {
    const sentences = explainStep(direction, step, nr);
    const base = baseOperationId(step.line.id);
    const isMix = base === "mix" || base === "inv-mix";
    const round = sentences.round;
    if (round === null && !isMix) {
      return { happens: sentences.happens, purpose: sentences.purpose };
    }
    return {
      happens: sentences.happens,
      purpose: sentences.purpose,
      extra: (
        <>
          {round !== null ? (
            <section className="aes-round-pair" aria-label="This round">
              <p>{round.happens}</p>
              <p>{round.purpose}</p>
            </section>
          ) : null}
          {isMix ? <FiniteFieldNote /> : null}
        </>
      ),
    };
  };

  const listing =
    mode === "decrypt" ? AES_DECRYPT_LISTING : AES_ENCRYPT_LISTING;
  const names = namesFor(direction, listing);

  const renderViews = (step: Step, index: number): ReactNode => (
    <AesStepViews
      trace={trace}
      step={step}
      index={index}
      direction={direction}
      rounds={nr}
    />
  );

  return (
    <div className="aes-page">
      <SectionNav sections={SECTIONS} />

      <section
        id="overview"
        className="page-section aes-section"
        aria-labelledby={`${idBase}-overview`}
      >
        <h2 id={`${idBase}-overview`} className="heading">
          Overview
        </h2>
        <p className="aes-section__summary">{AES_MANIFEST.summary.join(" ")}</p>
        <dl className="aes-facts">
          <dt>Formula</dt>
          <dd className="aes-facts__formula">
            <Tex math={AES_MANIFEST.facts.formulaGeneral} displayMode />
            <Tex math={AES_MANIFEST.facts.formulaDecrypt} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{AES_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{AES_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{AES_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{AES_MANIFEST.facts.inputRule}</dd>
          {AES_MANIFEST.notes.map((note) => (
            <Fragment key={note.title}>
              <dt>{note.title}</dt>
              <dd>{note.body}</dd>
            </Fragment>
          ))}
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={AES_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{AES_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="aes-notes">
          <RoundStructureNote nr={nr} />
          <FiniteFieldNote />
        </div>
      </section>

      <section
        id="how-it-works"
        className="page-section aes-section"
        aria-labelledby={`${idBase}-how`}
      >
        <h2 id={`${idBase}-how`} className="heading">
          How it works
        </h2>
        <ToggleGroup
          aria-label="Mode"
          className="control-group aes-mode"
          value={[mode]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "encrypt" || next === "decrypt") {
              onModeChange(next);
            }
          }}
        >
          <Toggle value="encrypt" className="control-group__item">
            Encrypt
          </Toggle>
          <Toggle value="decrypt" className="control-group__item">
            Decrypt
          </Toggle>
        </ToggleGroup>
        <AesInputPanel
          state={session.input}
          mode={mode}
          onChange={onInputChange}
          onExampleChange={onExampleChange}
          sourceLine={sourceLine}
        />
        <Player
          key={`${mode}-${key.keySize}`}
          trace={trace}
          listing={listing}
          names={names}
          modeLabel={mode === "decrypt" ? "Decrypt" : "Encrypt"}
          keyLength={null}
          tapePaneIds={NO_TAPES}
          outputPaneId={OUTPUT_PANE_ID}
          header={header}
          explain={explain}
          keyRows={AES_KEY_ROWS}
          workedFormula={(step) => formulaOf(step, direction)}
          renderViews={renderViews}
        />
      </section>

      <section
        id="what-it-leaks"
        className="page-section aes-section"
        aria-labelledby={`${idBase}-leaks`}
      >
        <h2 id={`${idBase}-leaks`} className="heading">
          What it leaks
        </h2>
      </section>

      <section
        id="how-it-breaks"
        className="page-section aes-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
      </section>
    </div>
  );
}
