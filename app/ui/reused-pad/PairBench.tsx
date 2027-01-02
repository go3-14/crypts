// Two messages to recover: a hidden pair, or the learner's own two. This component holds the messages, and the
// workbench gets their ciphertexts only. Each page says how a pair is encrypted.
import { useId, useMemo, useRef, useState } from "react";
import { PAD_BYTE_LIMIT } from "../../engine/limits";
import { CribWorkbench } from "./CribWorkbench";
import type { HiddenPair } from "../../attacks/reusedPad";
import type { WorkbenchCopy } from "./types";
import "./pair-bench.css";

const DEFAULT_CRIB = " the ";

export interface PairBenchProps {
  pairs: readonly HiddenPair[];
  copy: Omit<WorkbenchCopy, "defaultCrib">;
  // The button that encrypts the learner's own two messages.
  ownLabel: string;
  // The secret of a built-in pair, which must be the same on every render.
  builtInSecret: (index: number) => Uint8Array;
  // A fresh random secret for the learner's pair, whose longer message has this many bytes.
  randomSecret: (length: number) => Uint8Array;
  encrypt: (
    pair: HiddenPair,
    secret: Uint8Array,
  ) => { first: Uint8Array; second: Uint8Array };
  // False when the ciphertexts share no keystream, so filling every byte is not a solution.
  solvable?: boolean;
}

const byteLength = (text: string) => new TextEncoder().encode(text).length;

export function PairBench({
  pairs,
  copy,
  ownLabel,
  builtInSecret,
  randomSecret,
  encrypt,
  solvable = true,
}: PairBenchProps) {
  const id = useId();
  const [index, setIndex] = useState(0);
  const [own, setOwn] = useState<{
    pair: HiddenPair;
    secret: Uint8Array;
  } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [drafts, setDrafts] = useState({ first: "", second: "" });
  const [issue, setIssue] = useState("");
  const [answerShown, setAnswerShown] = useState(false);
  const benchRef = useRef<HTMLDivElement>(null);

  const pair = own?.pair ?? pairs[index % pairs.length];
  const ciphertexts = useMemo(
    () =>
      pair === undefined
        ? null
        : encrypt(pair, own?.secret ?? builtInSecret(index)),
    [pair, own, index, encrypt, builtInSecret],
  );
  if (pair === undefined || ciphertexts === null) return null;

  function useOwn() {
    const lengths = [byteLength(drafts.first), byteLength(drafts.second)];
    if (lengths.includes(0)) {
      setIssue("Type both messages first.");
      return;
    }
    const longest = Math.max(...lengths);
    if (longest > PAD_BYTE_LIMIT) {
      setIssue(
        `A message can have up to ${PAD_BYTE_LIMIT} bytes. The longer one has ${longest}.`,
      );
      return;
    }
    setIssue("");
    setOwn({
      pair: { ...drafts, crib: DEFAULT_CRIB },
      secret: randomSecret(longest),
    });
    setAnswerShown(false);
    benchRef.current?.scrollIntoView({ block: "start" });
  }

  const field = (which: "first" | "second", label: string) => (
    <div className="pair-bench__field">
      <label htmlFor={`${id}-${which}`} className="field-label">
        {label}
      </label>
      <input
        id={`${id}-${which}`}
        className="text-field pair-bench__input mono"
        type="text"
        value={drafts[which]}
        onChange={(event) => {
          setDrafts({ ...drafts, [which]: event.target.value });
          setIssue("");
        }}
        autoComplete="off"
        spellCheck={false}
      />
    </div>
  );

  return (
    <div ref={benchRef} className="pair-bench">
      <CribWorkbench
        first={ciphertexts.first}
        second={ciphertexts.second}
        copy={{ ...copy, defaultCrib: pair.crib }}
        onNewPair={() => {
          setOwn(null);
          setIndex((current) =>
            own === null ? (current + 1) % pairs.length : current,
          );
          setAnswerShown(false);
        }}
        onSolved={solvable ? () => setAnswerShown(true) : undefined}
      />
      <div className="pair-bench__actions">
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          aria-expanded={answerShown}
          onClick={() => setAnswerShown((shown) => !shown)}
        >
          {answerShown ? "Hide the two messages" : "Show the two messages"}
        </button>
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          aria-expanded={formOpen}
          onClick={() => setFormOpen((open) => !open)}
        >
          Use your own messages
        </button>
      </div>
      {answerShown ? (
        <dl className="pair-bench__answer">
          <dt>First message</dt>
          <dd className="mono">{pair.first}</dd>
          <dt>Second message</dt>
          <dd className="mono">{pair.second}</dd>
        </dl>
      ) : null}
      {formOpen ? (
        <div className="pair-bench__own">
          {field("first", "First message")}
          {field("second", "Second message")}
          <div className="pair-bench__actions">
            <button type="button" className="attack-btn" onClick={useOwn}>
              {ownLabel}
            </button>
          </div>
          <p
            className="pair-bench__issue"
            role="status"
            data-testid="own-issue"
          >
            {issue}
          </p>
        </div>
      ) : null}
    </div>
  );
}
