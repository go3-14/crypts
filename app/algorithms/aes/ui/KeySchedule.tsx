import { useCallback, useEffect, useMemo, useRef } from "react";
import { Player, type StepExplanation } from "../../../ui/player/Player";
import { usePlayer } from "../../../ui/player/PlayerProvider";
import { WordsView, wordHex } from "../../../ui/views/WordsView";
import {
  clampToTrace,
  segmentAt,
  segmentStartFor,
} from "../../../trace/segments";
import type { Pane, Step, Trace, WordsPane } from "../../../trace/types";
import { buildAesKeyTrace, keyWordKindOf, type KeyWordKind } from "../keyTrace";
import {
  KEY_ROW_LABELS,
  hexByte,
  hexBytes,
  keyRowSentence,
  keyScheduleExplainFor,
  keyTempFormula,
  roundKeySentence,
} from "../copy";
import { RoundStrip } from "./RoundStrip";
import "./keySchedule.css";

// The key schedule player (D-05). It is a second Player with its own store, so its counter and its
// transport are separate from the cipher player (Choices C4). It shows the cipher key, the arithmetic
// of each generated word, and the words grouped by round key. The UI reads the trace only through the
// key trace builder, so it never imports the engine.

export type KeySchedulePlayerKeySize = 128 | 192 | 256;

// A request from another part of the page (the AddRoundKey link) to show a round key. The nonce makes
// each click a new request, so the same round can be asked for again.
export interface KeyJumpRequest {
  round: number;
  nonce: number;
}

export interface KeyScheduleProps {
  keyBytes: Uint8Array;
  keySize: KeySchedulePlayerKeySize;
  direction: "encrypt" | "decrypt";
  jumpRequest?: KeyJumpRequest | null;
}

// The keyboard rows the key schedule player shows. Its steps are words, so the tape rows are left out.
const KEY_SCHEDULE_KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Next step (one word)"],
  ["Left arrow", "Previous step (one word)"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  ["Escape", "Pause playback"],
  ["?", "Show or hide the keyboard map"],
];

const ROUND_KEY_PREFIX = "rk";

function roundKeyId(round: number): string {
  return `${ROUND_KEY_PREFIX}${round}`;
}

// The round number of the round key segment that holds an index, or null for an index in no segment.
function roundKeyInUse(trace: Trace, index: number): number | null {
  const id = segmentAt(trace.segments, index)?.id;
  if (id === undefined || !id.startsWith(ROUND_KEY_PREFIX)) {
    return null;
  }
  const round = Number(id.slice(ROUND_KEY_PREFIX.length));
  return Number.isInteger(round) ? round : null;
}

// The word number of a generated step, from its id key/w{i}. The start step has no number.
function wordIndexOf(step: Step): number | null {
  const match = /^key\/w(\d+)$/.exec(step.id);
  const digits = match?.[1];
  return digits === undefined ? null : Number(digits);
}

function wordsPaneOf(step: Step): WordsPane {
  const pane = step.panes.find(
    (candidate): candidate is WordsPane =>
      candidate.kind === "words" && candidate.id === "words",
  );
  if (pane === undefined) {
    throw new Error(`key schedule step ${step.id} has no words pane`);
  }
  return pane;
}

// The one word of an arithmetic pane. A generated step always has the pane it needs.
function wordOfPane(step: Step, id: string): number {
  const pane: Pane | undefined = step.panes.find(
    (candidate) => candidate.id === id,
  );
  if (pane === undefined || pane.kind !== "words") {
    throw new Error(`key schedule step ${step.id} has no words pane ${id}`);
  }
  const value = pane.cells[0];
  if (value === null || value === undefined) {
    throw new Error(`key schedule step ${step.id} has no value in ${id}`);
  }
  return value;
}

// The four bytes of a word, most significant first, as the picture shows them.
function bytesOf(word: number): number[] {
  return [24, 16, 8, 0].map((shift) => (word >>> shift) & 0xff);
}

function bytesText(word: number): string {
  return hexBytes(bytesOf(word));
}

function explainFor(step: Step, nk: number): StepExplanation {
  const index = wordIndexOf(step);
  if (index === null) {
    const sentences = keyScheduleExplainFor(null, nk, "plain");
    return { happens: sentences.happens, purpose: sentences.purpose };
  }
  const sentences = keyScheduleExplainFor(index, nk, keyWordKindOf(index, nk));
  return { happens: sentences.happens, purpose: sentences.purpose };
}

interface PictureRow {
  key: string;
  tag: "Going in" | "Operation" | "Result";
  label: string;
  value: number;
  role: "key" | "state";
  extra?: string;
  text: string;
}

// The rows of the picture for a generated word, in reading order. Ordinary words are a single XOR, so
// they have three rows. The AES-256 SubWord-only case has no RotWord and no Rcon row.
function pictureRowsFor(step: Step, index: number, nk: number): PictureRow[] {
  const kind: KeyWordKind = keyWordKindOf(index, nk);
  const roleOf = (word: number): "key" | "state" =>
    word < nk ? "key" : "state";
  const prev = wordOfPane(step, "prev");
  const back = wordOfPane(step, "back");
  const next = wordOfPane(step, "new");
  const inputRow: PictureRow = {
    key: "prev",
    tag: "Going in",
    label: kind === "plain" ? `temp = w${index - 1}` : `w${index - 1}`,
    value: prev,
    role: roleOf(index - 1),
    text: keyRowSentence(kind === "plain" ? "temp" : "input", index, nk),
  };
  const backRow: PictureRow = {
    key: "back",
    tag: "Going in",
    label: `w${index - nk}`,
    value: back,
    role: roleOf(index - nk),
    text: keyRowSentence("back", index, nk),
  };
  const resultRow: PictureRow = {
    key: "new",
    tag: "Result",
    label: `w${index}`,
    value: next,
    role: "state",
    text: keyRowSentence("new", index, nk),
  };

  if (kind === "plain") {
    return [inputRow, backRow, resultRow];
  }

  if (kind === "sbox") {
    const sub = wordOfPane(step, "sub");
    return [
      inputRow,
      {
        key: "sub",
        tag: "Operation",
        label: KEY_ROW_LABELS.subWord,
        value: sub,
        role: "state",
        text: keyRowSentence("sub-only", index, nk),
      },
      backRow,
      resultRow,
    ];
  }

  const rot = wordOfPane(step, "rot");
  const sub = wordOfPane(step, "sub");
  const rcon = wordOfPane(step, "rcon");
  // The rcon pane holds SubWord XOR Rcon. XOR with SubWord again gives the round constant word, whose
  // top byte is Rcon[i / Nk].
  const rconByte = ((rcon ^ sub) >>> 24) & 0xff;
  return [
    inputRow,
    {
      key: "rot",
      tag: "Operation",
      label: KEY_ROW_LABELS.rotWord,
      value: rot,
      role: "state",
      text: keyRowSentence("rot", index, nk),
    },
    {
      key: "sub",
      tag: "Operation",
      label: KEY_ROW_LABELS.subWord,
      value: sub,
      role: "state",
      text: keyRowSentence("sub", index, nk),
    },
    {
      key: "rcon",
      tag: "Operation",
      label: KEY_ROW_LABELS.xorRcon,
      value: rcon,
      role: "state",
      extra: `Rcon[${index / nk}] = ${hexByte(rconByte)}`,
      text: keyRowSentence("rcon", index, nk),
    },
    backRow,
    resultRow,
  ];
}

// The word picture. Step 0 shows the cipher key words in the key role. A generated word shows the
// words going in, each operation with its result, and the new word, each with one sentence.
function KeyPicture({
  step,
  index,
  nk,
}: {
  step: Step;
  index: number;
  nk: number;
}) {
  if (index === 0 || wordIndexOf(step) === null) {
    const pane = wordsPaneOf(step);
    const cipherWords = pane.cells.slice(0, nk);
    return (
      <section className="key-picture" aria-label="Cipher key words">
        <h3 className="heading key-picture__title">Cipher key</h3>
        <ol className="key-picture__rows">
          {cipherWords.map((word, position) => (
            <li key={position} className="key-row key-row--key">
              <div className="key-row__head">
                <span className="key-row__marker" aria-hidden="true" />
                <span className="key-row__label">{`w${position}`}</span>
                <span className="key-row__value">
                  {word === null ? "" : bytesText(word)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  const wordIndex = wordIndexOf(step) ?? index;
  const kind = keyWordKindOf(wordIndex, nk);
  const rows = pictureRowsFor(step, wordIndex, nk);
  return (
    <section className="key-picture" aria-label="Word arithmetic">
      <h3 className="heading key-picture__title">
        {`Word w${wordIndex} = w${wordIndex - nk} XOR temp`}
      </h3>
      <p className="key-picture__formula">
        {keyTempFormula(wordIndex, nk, kind)}
      </p>
      <ol className="key-picture__rows">
        {rows.map((row) => (
          <li key={row.key} className={`key-row key-row--${row.role}`}>
            <div className="key-row__head">
              <span className="key-row__marker" aria-hidden="true" />
              <span className="key-row__tag">{row.tag}</span>
              <span className="key-row__label">{row.label}</span>
              <span className="key-row__value">{bytesText(row.value)}</span>
              {row.extra !== undefined ? (
                <span className="key-row__extra">{row.extra}</span>
              ) : null}
            </div>
            <p className="key-row__text">{row.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// The words in groups of four, one group per round key. Groups with no computed word are not shown:
// the rest are summed up in one line, so the boxes that are not yet computed do not bury the point.
function KeyWords({
  step,
  nr,
  inUse,
}: {
  step: Step;
  nr: number;
  inUse: number | null;
}) {
  const pane = wordsPaneOf(step);
  const groups = Array.from({ length: nr + 1 }, (_, round) => ({
    round,
    first: 4 * round,
    cells: pane.cells.slice(4 * round, 4 * round + 4),
  }));
  const shown = groups.filter((group) =>
    group.cells.some((cell) => cell !== null),
  );
  const hidden = groups.length - shown.length;

  return (
    <section className="key-groups" aria-label="Round key words">
      {shown.map((group) => {
        const current = group.round === inUse;
        const complete = group.cells.every((cell) => cell !== null);
        return (
          <section
            key={group.round}
            className={current ? "key-group key-group--in-use" : "key-group"}
            aria-label={`Round key ${group.round}`}
          >
            <h4 className="key-group__title">
              {`Round key ${group.round}: words ${group.first} to ${group.first + 3}`}
              {current ? ", in use" : ""}
            </h4>
            <WordsView
              pane={{ ...pane, cells: group.cells }}
              label={`Round key ${group.round} words`}
              firstIndex={group.first}
            />
            {current && complete ? (
              <p className="key-group__words">
                {`Words of round key ${group.round}: `}
                <span className="key-group__hex">
                  {group.cells.map((cell) => wordHex(cell ?? 0)).join(" ")}
                </span>
              </p>
            ) : null}
            {current ? (
              <p className="key-group__sentence">
                {roundKeySentence(group.round)}
              </p>
            ) : null}
          </section>
        );
      })}
      <p className="key-groups__more">
        {hidden === 0
          ? "All round keys are computed."
          : `${hidden} more round key${hidden === 1 ? "" : "s"} to come`}
      </p>
    </section>
  );
}

interface KeyScheduleViewsProps {
  trace: Trace;
  step: Step;
  index: number;
  nk: number;
  nr: number;
  direction: "encrypt" | "decrypt";
  jumpRequest: KeyJumpRequest | null;
}

// The views inside the player column. They sit inside the player's store, so the strip and the jump
// request dispatch to this player only.
function KeyScheduleViews({
  trace,
  step,
  index,
  nk,
  nr,
  direction,
  jumpRequest,
}: KeyScheduleViewsProps) {
  const dispatch = usePlayer((state) => state.dispatch);
  // The nonce of the last request this player handled. A request runs once, so a re-render or a
  // re-created request object with the same nonce does nothing.
  const handled = useRef<number | null>(null);

  useEffect(() => {
    if (jumpRequest === null || handled.current === jumpRequest.nonce) {
      return;
    }
    handled.current = jumpRequest.nonce;
    const start = segmentStartFor(
      trace.segments,
      roundKeyId(jumpRequest.round),
    );
    if (start === -1) {
      return;
    }
    dispatch({ type: "jump", index: clampToTrace(start, trace.length) });
  }, [dispatch, jumpRequest, trace]);

  const inUse = roundKeyInUse(trace, index);

  return (
    <>
      {direction === "decrypt" ? (
        <p className="key-schedule__note">
          {`Decryption uses round keys from ${nr} down to 0.`}
        </p>
      ) : null}
      <RoundStrip
        trace={trace}
        currentIndex={index}
        rounds={nr}
        direction="encrypt"
        segmentIdOf={roundKeyId}
        onJump={(target) => dispatch({ type: "jump", index: target })}
        label="Round keys"
        noun="Round key"
      />
      <KeyPicture step={step} index={index} nk={nk} />
      <KeyWords step={step} nr={nr} inUse={inUse} />
    </>
  );
}

export function KeySchedule({
  keyBytes,
  keySize,
  direction,
  jumpRequest = null,
}: KeyScheduleProps) {
  if (keyBytes.length * 8 !== keySize) {
    throw new RangeError(
      `the key schedule needs a ${keySize}-bit key, found ${keyBytes.length} bytes`,
    );
  }
  const trace = useMemo(() => buildAesKeyTrace(keyBytes), [keyBytes]);
  const nk = keyBytes.length / 4;
  // rk0 to rkNr: one segment per round key, so Nr is the count of segments minus one.
  const nr = trace.segments.length - 1;

  const explain = useCallback((step: Step) => explainFor(step, nk), [nk]);
  const header = useCallback(
    (_step: Step, index: number, lastIndex: number) =>
      [
        `Key schedule, AES-${keySize}`,
        `Step ${index} of ${lastIndex}`,
      ] as const,
    [keySize],
  );
  const renderViews = (step: Step, index: number) => (
    <KeyScheduleViews
      trace={trace}
      step={step}
      index={index}
      nk={nk}
      nr={nr}
      direction={direction}
      jumpRequest={jumpRequest}
    />
  );

  return (
    <div className="key-schedule">
      <Player
        trace={trace}
        listing={[]}
        modeLabel="Key schedule"
        keyLength={null}
        tapePaneIds={[]}
        outputPaneId="words"
        header={header}
        explain={explain}
        keyRows={KEY_SCHEDULE_KEY_ROWS}
        renderViews={renderViews}
      />
    </div>
  );
}
