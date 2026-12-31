// What goes wrong when a pad is used twice: the picture demo first, then two messages to recover by hand. This
// component holds the hidden messages. The workbench gets their ciphertexts only.
import { useId, useMemo, useRef, useState } from "react";
import { PAD_BYTE_LIMIT } from "../../../engine/limits";
import { CribWorkbench } from "../../../ui/reused-pad/CribWorkbench";
import { PictureDemo } from "../../../ui/reused-pad/PictureDemo";
import {
  demoPad,
  encryptText,
  HIDDEN_PAIRS,
  type HiddenPair,
} from "../examples";
import type { RandomBytes } from "../inputState";

const DEFAULT_CRIB = " the ";
const PICTURE_COPY = {
  heading: "Two pictures, one pad",
  intro:
    "Two pictures were encrypted with the same pad. Each one looks like noise. Combine them to see what is left when the pad cancels out.",
  explanation:
    "The pad has cancelled out. What is left is one picture XORed with the other, and both shapes can be seen.",
};

const byteLength = (text: string) => new TextEncoder().encode(text).length;

export function ReusedPadDemos({ random }: { random: RandomBytes }) {
  const id = useId();
  const [index, setIndex] = useState(0);
  const [own, setOwn] = useState<{ pair: HiddenPair; pad: Uint8Array } | null>(
    null,
  );
  const [formOpen, setFormOpen] = useState(false);
  const [drafts, setDrafts] = useState({ first: "", second: "" });
  const [issue, setIssue] = useState("");
  const [answerShown, setAnswerShown] = useState(false);
  const benchRef = useRef<HTMLDivElement>(null);

  const builtIn = HIDDEN_PAIRS[index % HIDDEN_PAIRS.length];
  const pair = own?.pair ?? builtIn;
  const ciphertexts = useMemo(() => {
    if (pair === undefined) return null;
    const pad = own?.pad ?? demoPad(index + 1, PAD_BYTE_LIMIT);
    return {
      first: encryptText(pair.first, pad),
      second: encryptText(pair.second, pad),
    };
  }, [pair, own, index]);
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
    setOwn({ pair: { ...drafts, crib: DEFAULT_CRIB }, pad: random(longest) });
    setAnswerShown(false);
    benchRef.current?.scrollIntoView({ block: "start" });
  }

  const field = (which: "first" | "second", label: string) => (
    <div className="otp-own__field">
      <label htmlFor={`${id}-${which}`} className="field-label">
        {label}
      </label>
      <input
        id={`${id}-${which}`}
        className="text-field otp-fits__input mono"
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
    <div className="otp-reuse">
      <PictureDemo copy={PICTURE_COPY} />
      <div ref={benchRef} className="otp-reuse__bench">
        <CribWorkbench
          first={ciphertexts.first}
          second={ciphertexts.second}
          copy={{
            heading: "Two messages, one pad",
            intro:
              "Two hidden messages were encrypted with the same pad. Guess a word that may be in one of them, called a crib, and slide it along. Where it is right, the other message can be read.",
            cribHelp:
              "Start with a common word and the spaces around it. Capital letters and spaces count.",
            firstName: "First message",
            secondName: "Second message",
            defaultCrib: pair.crib,
          }}
          onNewPair={() => {
            setOwn(null);
            setIndex((current) =>
              own === null ? (current + 1) % HIDDEN_PAIRS.length : current,
            );
            setAnswerShown(false);
          }}
          onSolved={() => setAnswerShown(true)}
        />
        <div className="otp-actions">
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
          <dl className="otp-answer">
            <dt>First message</dt>
            <dd className="mono">{pair.first}</dd>
            <dt>Second message</dt>
            <dd className="mono">{pair.second}</dd>
          </dl>
        ) : null}
        {formOpen ? (
          <div className="otp-own">
            {field("first", "First message")}
            {field("second", "Second message")}
            <div className="otp-actions">
              <button type="button" className="attack-btn" onClick={useOwn}>
                Encrypt both with one pad
              </button>
            </div>
            <p className="otp-text" role="status" data-testid="own-issue">
              {issue}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
