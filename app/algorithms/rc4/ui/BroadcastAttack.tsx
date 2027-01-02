// The broadcast attack (D-14): one hidden message under many random keys. The attacker's side gets ciphertexts only.
import { useId, useMemo, useState } from "react";
import { PAD_BYTE_LIMIT } from "../../../engine/limits";
import type { TapePane } from "../../../trace/types";
import { groupThousands } from "../../../ui/attacks/AttackRunner";
import { TapeWindow } from "../../../ui/views/TapeWindow";
import { topValue, type CountFrame } from "../attacks/secondByte";
import { RC4_HIDDEN } from "../examples";
import { CountRun, hexByte } from "./CountRun";

function nameOf(value: number): string {
  if (value === 32) return "a space";
  return value > 32 && value < 127
    ? String.fromCharCode(value)
    : "not a printable ASCII character";
}

function Result({ frame, finished }: { frame: CountFrame; finished: boolean }) {
  const top = topValue(frame.counts);
  const count = groupThousands(frame.keys);
  return (
    <p className="rc4-text" data-testid="broadcast-result">
      {top === null
        ? `After ${count} ciphertexts, two values share the highest count, so there is no answer yet.`
        : `After ${count} ciphertexts, the most common second byte is ${hexByte(top)}, which is ${nameOf(top)}.${finished ? " That is the attack's answer for the second byte of the message." : ""}`}
    </p>
  );
}

const samplePanes = (samples: number[][]): TapePane[] =>
  samples.map((cells, n) => ({
    kind: "tape",
    id: `sample-${n + 1}`,
    label: `Ciphertext ${n + 1}`,
    role: "cipher",
    format: "hex",
    cells,
  }));

export function BroadcastAttack() {
  const id = useId();
  const [index, setIndex] = useState(0);
  const [own, setOwn] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [issue, setIssue] = useState("");
  const message = own ?? RC4_HIDDEN[index % RC4_HIDDEN.length] ?? "";
  const bytes = useMemo(
    () => [...new TextEncoder().encode(message)],
    [message],
  );

  function useOwn() {
    const length = new TextEncoder().encode(draft).length;
    if (length < 2 || length > PAD_BYTE_LIMIT) {
      setIssue(
        `The message needs at least 2 bytes and at most ${PAD_BYTE_LIMIT}. This one has ${length}.`,
      );
      return;
    }
    setIssue("");
    setOwn(draft);
    setShown(false);
  }

  return (
    <section className="rc4-broadcast" aria-labelledby={`${id}-heading`}>
      <h3 id={`${id}-heading`} className="heading">
        Read a byte without the key
      </h3>
      <p className="rc4-text">
        A server sends the same hidden message to many people, each time under a
        new random key. You see only the ciphertexts. Where the keystream byte
        is 00, the ciphertext byte is the message byte, and that happens too
        often at the second byte.
      </p>
      <CountRun
        key={message}
        message={bytes}
        chartTitle="Second byte of the ciphertexts"
        runLabel="Collect ciphertexts"
        againLabel="Collect again"
        fillVar="var(--cipher-graphic)"
        readout={(frame, finished) => (
          <Result frame={frame} finished={finished} />
        )}
        renderSamples={(samples) => (
          <div>
            <p className="rc4-text">
              The start of the first {samples.length} ciphertexts. One
              ciphertext alone tells you nothing.
            </p>
            <TapeWindow panes={samplePanes(samples)} currentCell={null} />
          </div>
        )}
      />
      <div className="rc4-broadcast__actions">
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          aria-expanded={shown}
          onClick={() => setShown(!shown)}
        >
          {shown ? "Hide the message" : "Show the message"}
        </button>
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          onClick={() => {
            if (own === null) setIndex(index + 1);
            setOwn(null);
            setShown(false);
          }}
        >
          New hidden message
        </button>
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          aria-expanded={formOpen}
          onClick={() => setFormOpen(!formOpen)}
        >
          Use your own message
        </button>
      </div>
      {shown ? (
        <p className="rc4-text mono rc4-output" data-testid="hidden-message">
          {message}
        </p>
      ) : null}
      {formOpen ? (
        <div className="rc4-broadcast__own">
          <label htmlFor={`${id}-own`} className="field-label">
            Your message
          </label>
          <input
            id={`${id}-own`}
            className="text-field mono rc4-broadcast__input"
            type="text"
            value={draft}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => {
              setDraft(event.target.value);
              setIssue("");
            }}
          />
          <div>
            <button type="button" className="attack-btn" onClick={useOwn}>
              Use this message
            </button>
          </div>
          <p className="rc4-text" role="status" data-testid="own-issue">
            {issue}
          </p>
        </div>
      ) : null}
    </section>
  );
}
