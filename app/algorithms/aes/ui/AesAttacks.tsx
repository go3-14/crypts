// How it breaks for AES: the attack map, the view switch, the live 4-round square attack with its
// stages, the balanced-sum view, the demo box and the simulated side-channel block (D-14, D-15, D-16,
// D-44). The attack runs in the worker through useAttack. The page compares the recovered key with its
// own key afterwards, because the attack never receives the key.
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import type { AesKeySize } from "../../../engine/aes";
import { AttackMap } from "../../../ui/attacks/AttackMap";
import {
  AttackRunner,
  type AttackMode,
} from "../../../ui/attacks/AttackRunner";
import { RoleMarker } from "../../../ui/attacks/Markers";
import { useAttack, type AttackState } from "../../../workers/useAttack";
import type {
  SquareByteCheck,
  SquareResult,
  SquareSnapshot,
  SquareStage,
} from "../attacks/square";
import { AES_ATTACK_MAP } from "../attack-map";
import { DemoBox } from "./DemoBox";
import {
  chanceLines,
  recoveredByte,
  stayingGuess,
  timeLabel,
} from "./workedGuesses";
import { SideChannel } from "./SideChannel";
import { SumsView } from "./SumsView";
import "../../../ui/attacks/attacks.css";
import "./attacks.css";

const ATTACK_NAME = "aes-square-4";
const MODE_ID = "square-4";
const BYTES = 16;
const FULL_SET = 256;
const TOTAL_GUESSES = BYTES * FULL_SET;
const MAX_SEED = 2147483647;
// Byte indexes in the order the state grids read them: down each column, so 0 4 8 12 is the first row.
const COLUMN_MAJOR: readonly number[] = [
  0, 4, 8, 12, 1, 5, 9, 13, 2, 6, 10, 14, 3, 7, 11, 15,
];
const CANDIDATE_CAPTION = "Possible values left for each byte of round key 4";
const IDLE_ATTACK: AttackState = {
  status: "idle",
  progress: null,
  result: null,
  message: null,
};

const STAGE_TITLES: Readonly<Record<SquareStage["id"], string>> = {
  start: "Before any set",
  "set-1": "After set 1",
  "set-2": "After set 2",
  check: "The check block",
};

const RUNNER_COPY = {
  progressLabel: "Encrypting set 1 of 2: 0 of 256 plaintexts",
  resultNoun: "candidates",
  emptyBody:
    "Run the attack to recover the key of the 4-round cut for this key. Results appear here.",
};

const RUNNER_NOTE =
  "The attack receives only plaintexts and ciphertexts from the 4-round cut, never the key. The page compares the result with your key afterwards.";
const DISABLED_KEY = "Fix the key to run the attack.";
const DISABLED_SIZE =
  "This demo needs an AES-128 key. Choose AES-128 to run it.";
const INPUT_CHANGED =
  "Input changed, so the attack was cancelled. Run it again on the new input.";
const MATCHED_COPY = "Recovered the cipher key. It matches the key you used.";
const NOT_MATCHED_COPY =
  "Not matched to the key you used. The key is shown as a candidate only.";

export interface AesAttacksProps {
  /** The 16-byte AES key of the page. Named keyBytes because React reserves the prop name key. */
  keyBytes: Uint8Array;
  /** The same key as hex. The attack gets this string; the page compares against it afterwards. */
  keyHex: string;
  /** The key size chosen on the page. The live attack runs for AES-128 only. */
  keySize: AesKeySize;
  /** The 16-byte plaintext of the page, which the balanced-sum view varies in byte 0. In Decrypt it is the decryption shown above (C-1). */
  plaintext: Uint8Array;
  /** The line the Decrypt analysis shows, or null in Encrypt. */
  analysisNote?: string | null;
  /** Called with 128 by the Switch to AES-128 button. The page applies its key size rules. */
  onKeySizeChange: (size: AesKeySize) => void;
}

type AesView = "run" | "sums";

// The worker sends plain data. These checks keep a malformed message from reaching the render.
function isSquareSnapshot(value: unknown): value is SquareSnapshot {
  if (typeof value !== "object" || value === null) return false;
  const { candidates, plaintexts } = value as Record<string, unknown>;
  return (
    Array.isArray(candidates) &&
    candidates.length === BYTES &&
    candidates.every((count) => typeof count === "number") &&
    typeof plaintexts === "number"
  );
}

function isSquareResult(value: unknown): value is SquareResult {
  if (typeof value !== "object" || value === null) return false;
  const result = value as Record<string, unknown>;
  return (
    typeof result.roundKey4 === "string" &&
    typeof result.cipherKey === "string" &&
    typeof result.chosenPlaintexts === "number" &&
    typeof result.matched === "boolean" &&
    Array.isArray(result.stages)
  );
}

// The set the run was in when it had sent this many plaintexts.
function setOf(plaintexts: number): number {
  return plaintexts <= FULL_SET ? 1 : 2;
}

function hexByte(value: number): string {
  return value.toString(16).padStart(2, "0");
}

function cancelledLine(snapshot: SquareSnapshot | null): string {
  if (snapshot === null || snapshot.plaintexts === 0) {
    return "Cancelled before any set finished. No key recovered yet.";
  }
  return `Cancelled during set ${setOf(snapshot.plaintexts)} of 2. No key recovered yet.`;
}

function remaining(counts: readonly number[]): number {
  return counts.reduce((sum, count) => sum + count, 0);
}

// The plain sentence for one stage. Every number is read from the run's own stages.
function stageSentence(
  stage: SquareStage,
  previous: SquareStage | undefined,
  combinations: number,
): string {
  const counts = stage.candidates;
  const low = Math.min(...counts);
  const high = Math.max(...counts);
  const left = remaining(counts);
  switch (stage.id) {
    case "start":
      return "Before any set, each byte of round key 4 could be any of the 256 values, so every count is 256. No plaintext has been sent yet.";
    case "set-1":
      return `After set 1, 256 plaintexts that differ only in byte 0 have been sent. For each byte, a guess stays only when the XOR of its 256 results is 00. A wrong guess can also stay by chance, and set 2 removes most of those. The counts are now between ${low} and ${high}.`;
    case "set-2": {
      const before =
        previous === undefined ? TOTAL_GUESSES : remaining(previous.candidates);
      const removed = before - left;
      return `After set 2, another 256 plaintexts with a different fixed part have been sent. A guess must pass both sets. ${removed} more guesses are ruled out in this set, and ${left} of ${TOTAL_GUESSES} are still possible across the 16 bytes.`;
    }
    case "check": {
      const left =
        combinations === 1
          ? "The 1 combination left is run"
          : `The ${combinations} combinations left are run`;
      return `The check block is the last plaintext. ${left} through the key schedule and the 4-round cut, and only a combination that reproduces the check block's ciphertext is kept.`;
    }
  }
}

// Sixteen counts by byte index, laid out down the columns like the other AES grids.
function CandidateGrid({
  label,
  counts,
}: {
  label: string;
  counts: readonly number[];
}) {
  return (
    <figure className="candidate-grid-figure">
      <figcaption className="candidate-grid__caption">
        {CANDIDATE_CAPTION}
      </figcaption>
      <ol className="candidate-grid" aria-label={label}>
        {COLUMN_MAJOR.map((index) => {
          const count = counts[index] ?? 0;
          return (
            <li
              key={index}
              className="candidate-grid__cell role-cell role-cell--state"
              aria-label={`Byte ${index}, ${index + 1} of ${BYTES}: ${count} ${count === 1 ? "value" : "values"} still possible`}
            >
              <span className="candidate-grid__index" aria-hidden="true">
                {index}
              </span>
              <span className="candidate-grid__count">{count}</span>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

// The worked test of one guess for one byte, from set 1 of the run (D-44). The page only reads the
// run's own checks; the attack never receives the key.
function WorkedGuesses({
  check,
  byte,
  recovered,
  onByteChange,
}: {
  check: SquareByteCheck | undefined;
  byte: number;
  recovered: number | null;
  onByteChange: (next: number) => void;
}) {
  const steps = `Take byte ${byte} of the 256 ciphertexts, XOR the guess, undo the S-box, then XOR all 256 results`;
  const staying = check === undefined ? null : stayingGuess(check, recovered);
  return (
    <div className="aes-attacks__worked">
      <p className="aes-attacks__worked-intro">
        One guess is tested against set 1 for one byte of round key 4. A guess
        stays only if its sum is 00.
      </p>
      <label className="aes-attacks__worked-label" htmlFor="worked-byte">
        Byte to test
      </label>
      <select
        id="worked-byte"
        className="aes-attacks__worked-select"
        value={byte}
        onChange={(event) => onByteChange(Number(event.target.value))}
      >
        {Array.from({ length: BYTES }, (_, index) => (
          <option key={index} value={index}>
            {`Byte ${index}, ${index + 1} of ${BYTES}`}
          </option>
        ))}
      </select>
      {staying !== null && (
        <p className="aes-attacks__worked-line">
          {`Guess ${hexByte(staying)} stays. ${steps} = 00.`}
        </p>
      )}
      {check !== undefined &&
        chanceLines(check, staying).map((line) => (
          <p key={line} className="aes-attacks__worked-line">
            {line}
          </p>
        ))}
      {check?.ruledOut && (
        <p className="aes-attacks__worked-line">
          {`Guess ${hexByte(check.ruledOut.guess)} is ruled out. ${steps} = ${hexByte(check.ruledOut.sum)}, not 00.`}
        </p>
      )}
    </div>
  );
}

// The stages of a finished run, stepped with Back and Next (D-44).
function StageStepper({
  stages,
  index,
  onIndexChange,
  checks,
  checkByte,
  roundKey4,
  onCheckByteChange,
}: {
  stages: readonly SquareStage[];
  index: number;
  onIndexChange: (next: number) => void;
  checks: readonly SquareByteCheck[];
  checkByte: number;
  roundKey4: string;
  onCheckByteChange: (next: number) => void;
}) {
  const stage = stages[index];
  if (stage === undefined) return null;
  const previous = index > 0 ? stages[index - 1] : undefined;
  const checkStage = stages.find((candidate) => candidate.id === "check");
  const combinations =
    checkStage === undefined
      ? 0
      : checkStage.candidates.reduce((product, count) => product * count, 1);
  const last = stages.length - 1;
  return (
    <section
      className="aes-attacks__stages"
      aria-labelledby="attack-stages-title"
    >
      <h4 id="attack-stages-title" className="aes-attacks__subhead">
        {`Stages of the run, ${index + 1} of ${stages.length}: ${STAGE_TITLES[stage.id]}`}
      </h4>
      <p className="aes-attacks__stage-text">
        {stageSentence(stage, previous, combinations)}
      </p>
      {stage.id === "set-1" && checks.length === BYTES && (
        <WorkedGuesses
          check={checks[checkByte]}
          byte={checkByte}
          recovered={recoveredByte(roundKey4, checkByte)}
          onByteChange={onCheckByteChange}
        />
      )}
      <CandidateGrid
        label={`Values still possible for each byte of round key 4, ${STAGE_TITLES[stage.id].toLowerCase()}`}
        counts={stage.candidates}
      />
      <p className="aes-attacks__stage-count">
        {`Chosen plaintexts sent so far: ${stage.plaintexts}.`}
      </p>
      <div className="aes-attacks__stage-nav">
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          disabled={index === 0}
          onClick={() => onIndexChange(index - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          disabled={index === last}
          onClick={() => onIndexChange(index + 1)}
        >
          Next
        </button>
      </div>
    </section>
  );
}

export function AesAttacks({
  keyBytes,
  keyHex,
  keySize,
  plaintext,
  analysisNote = null,
  onKeySizeChange,
}: AesAttacksProps) {
  const [view, setView] = useState<AesView>("run");
  const [stageIndex, setStageIndex] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [checkByte, setCheckByte] = useState(0);
  const attack = useAttack();
  const { preload, start, reset } = attack;
  // The input the current run started on. Stepping the player, hovering and the Encrypt or Decrypt
  // toggle do not change it, so they never cancel a run.
  const [runInput, setRunInput] = useState<string | null>(null);

  // Creates the worker before Run is pressed (D-22). The page calls it from an effect, never in render.
  useEffect(() => {
    preload();
  }, [preload]);

  // The attack makes its own plaintexts and never reads the page plaintext, so only the key and the key
  // size are the input of a run. A block change or an Encrypt/Decrypt switch leaves a run and its
  // result as they are. "Why the sums balance" reads the plaintext itself and recalculates.
  const inputKey = `${keyHex.toLowerCase()}|${keySize}`;
  // A result belongs to the input it was run on. For any other input the runner shows idle, even in
  // the render before the effect below clears the hook, so an old key's result never reads as new.
  const state: AttackState = runInput === inputKey ? attack.state : IDLE_ATTACK;

  // Any change of key or key size drops a finished or cancelled result, so a result is never shown for
  // an old key (CR-02). A run in progress is cancelled and says so. The state changes are
  // made during render, when the input differs from the one last seen; the worker is terminated in an
  // effect, because it is an outside system. The next Run gets a fresh worker from preload.
  const [seenInput, setSeenInput] = useState(inputKey);
  if (seenInput !== inputKey) {
    setSeenInput(inputKey);
    setStageIndex(0);
    if (attack.state.status === "running") setNotice(INPUT_CHANGED);
  }
  const hookStatus = attack.state.status;
  useEffect(() => {
    if (runInput !== null && runInput !== inputKey && hookStatus !== "idle") {
      reset();
      preload();
    }
  }, [runInput, inputKey, hookStatus, reset, preload]);

  const keyValid = keyBytes.length === 16 && /^[0-9a-fA-F]{32}$/.test(keyHex);
  const sizeIsAes128 = keySize === 128;
  const runnable = keyValid && sizeIsAes128;
  // The key size is named first: a 192 or 256 bit key is a size the demo does not run, whatever its length.
  const disabledReason = !sizeIsAes128
    ? DISABLED_SIZE
    : !keyValid
      ? DISABLED_KEY
      : null;
  const running = state.status === "running";
  // The time of the finished run on this input, shown in the demo table too. Cleared with the result.
  const measuredMs =
    state.status === "done" && isSquareResult(state.result)
      ? state.result.elapsedMs
      : null;

  function runAttack() {
    setNotice(null);
    setStageIndex(0);
    setRunInput(inputKey);
    start(ATTACK_NAME, {
      keyHex,
      seed: Date.now() % MAX_SEED,
    });
  }

  function renderOutcome(current: AttackState) {
    if (current.status === "cancelled") {
      const progress = current.progress;
      const snapshot =
        progress !== null && isSquareSnapshot(progress.snapshot)
          ? progress.snapshot
          : null;
      return (
        <>
          <p className="attack-runner__status">{cancelledLine(snapshot)}</p>
          {snapshot !== null && (
            <CandidateGrid
              label="Values still possible for each byte of round key 4, last progress"
              counts={snapshot.candidates}
            />
          )}
        </>
      );
    }
    if (current.status !== "done") return null;
    if (!isSquareResult(current.result)) {
      return (
        <p className="attack-runner__status attack-runner__danger" role="alert">
          The attack stopped: the result had an unexpected shape. Run it again.
        </p>
      );
    }
    const result = current.result;
    const matched =
      result.error === undefined &&
      result.cipherKey !== "" &&
      result.cipherKey.toLowerCase() === keyHex.toLowerCase();
    const stages = result.stages;
    const checks = Array.isArray(result.setOneChecks)
      ? result.setOneChecks
      : [];
    return (
      <div className="aes-attacks__outcome">
        <p>{`The attack used ${result.chosenPlaintexts} chosen plaintexts and took ${timeLabel(result.elapsedMs)} in this browser.`}</p>
        {stages.length > 0 && (
          <StageStepper
            stages={stages}
            index={Math.min(stageIndex, stages.length - 1)}
            onIndexChange={setStageIndex}
            checks={checks}
            checkByte={checkByte}
            roundKey4={result.roundKey4}
            onCheckByteChange={setCheckByte}
          />
        )}
        {result.error !== undefined ? (
          <p>{`No key recovered: ${result.error}. ${NOT_MATCHED_COPY}`}</p>
        ) : (
          <div className="aes-attacks__key">
            <p className="aes-attacks__key-label">Round key 4</p>
            <p>
              <code
                className={
                  matched
                    ? "role-cell role-cell--recovered"
                    : "role-cell role-cell--state"
                }
              >
                {result.roundKey4}
              </code>
            </p>
            <p className="aes-attacks__key-label">Cipher key</p>
            <p>
              <code
                className={
                  matched
                    ? "role-cell role-cell--recovered"
                    : "role-cell role-cell--state"
                }
              >
                <RoleMarker kind={matched ? "star" : "hollow-square"} />
                {result.cipherKey}
              </code>
            </p>
            <p>{matched ? MATCHED_COPY : NOT_MATCHED_COPY}</p>
          </div>
        )}
      </div>
    );
  }

  const liveSnapshot =
    state.progress !== null && isSquareSnapshot(state.progress.snapshot)
      ? state.progress.snapshot
      : null;
  const liveCounts =
    running && liveSnapshot !== null
      ? liveSnapshot.candidates
      : new Array<number>(BYTES).fill(FULL_SET);

  const modes: AttackMode[] = [
    {
      id: MODE_ID,
      label: "Square attack, 4 rounds",
      controls: <p className="aes-attacks__note">{RUNNER_NOTE}</p>,
    },
  ];

  const runner = (
    <AttackRunner
      title="Run the attack on the 4-round cut"
      copy={RUNNER_COPY}
      modes={modes}
      selectedMode={MODE_ID}
      onModeChange={() => {}}
      runnable={runnable}
      disabledReason={disabledReason}
      state={state}
      notice={notice}
      progressUnit="units of work"
      onRun={runAttack}
      onCancel={attack.cancel}
      renderResult={renderOutcome}
      footer={
        <>
          {running && (
            <CandidateGrid
              label="Values still possible for each byte of round key 4"
              counts={liveCounts}
            />
          )}
          {!sizeIsAes128 && (
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => onKeySizeChange(128)}
            >
              Switch to AES-128
            </button>
          )}
        </>
      }
    />
  );

  return (
    <section className="aes-attacks" aria-labelledby="aes-attacks-heading">
      <h2 id="aes-attacks-heading" className="heading">
        How it breaks
      </h2>
      <AttackMap rows={AES_ATTACK_MAP} />
      <p className="attack-map__legend">
        Simulated means the page runs a model, not a measurement.
      </p>
      <p className="aes-attacks__link">
        Most real AES failures come from how blocks are chained, which the{" "}
        <Link to="/ciphers/ecb">ECB page</Link> will cover.
      </p>

      <div className="aes-attacks__view">
        <ToggleGroup
          aria-label="View"
          className="attack-toggle"
          value={[view]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "run" || next === "sums") setView(next);
          }}
        >
          <Toggle value="run" className="attack-toggle__item">
            Run the attack
          </Toggle>
          <Toggle value="sums" className="attack-toggle__item">
            Why the sums balance
          </Toggle>
        </ToggleGroup>
      </div>

      <div className="aes-attacks__body">
        <div className="aes-attacks__main">
          {view === "run" ? (
            runner
          ) : (
            <SumsView
              keyBytes={keyBytes}
              plaintext={plaintext}
              analysisNote={analysisNote}
            />
          )}
        </div>
        <DemoBox measuredMs={measuredMs} />
      </div>

      <SideChannel
        keyBytes={keyBytes}
        plaintext={plaintext}
        analysisNote={analysisNote}
      />
    </section>
  );
}
