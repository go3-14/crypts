// The second-byte bias, with a question before the chart (D-12, D-13). An answer or a skip starts the count.
import { useState } from "react";
import { groupThousands } from "../../../ui/attacks/AttackRunner";
import { topValue, type CountFrame } from "../attacks/secondByte";
import { CountRun, hexByte } from "./CountRun";

const CHOICES = [0x00, 0x01, 0x7f, 0xff];
// A message of zeros, so the ciphertext is the keystream.
const ZEROS = [0, 0];

type Guess = number | "equal" | "skipped";

function replyTo(guess: Guess): string | null {
  if (guess === "skipped") return null;
  if (guess === "equal") {
    return "You said they are all equal. That is how a good cipher behaves, but RC4 favours 00.";
  }
  return guess === 0
    ? "You chose 00, and that is right."
    : `You chose ${hexByte(guess)}. The answer is 00.`;
}

function Result({ frame }: { frame: CountFrame }) {
  const zeros = frame.counts[0] ?? 0;
  const fair = frame.keys / 256;
  const top = topValue(frame.counts);
  return (
    <p className="rc4-text" data-testid="bias-result">
      {`00 came up ${groupThousands(zeros)} times. A fair share is ${groupThousands(fair)}, so that is ${(zeros / fair).toFixed(2)} times as often.`}
      {top === 0
        ? ""
        : " Another value is level with it or ahead by chance. More keys make 00 stand out."}
    </p>
  );
}

export function BiasLab() {
  const [guess, setGuess] = useState<Guess | null>(null);

  if (guess === null) {
    return (
      <fieldset className="rc4-guess">
        <legend>
          Make thousands of random keys and keep the second keystream byte of
          each. Which value comes up most?
        </legend>
        <div className="rc4-guess__choices">
          {CHOICES.map((value) => (
            <button
              key={value}
              type="button"
              className="control-button mono"
              onClick={() => setGuess(value)}
            >
              {hexByte(value)}
            </button>
          ))}
          <button
            type="button"
            className="control-button"
            onClick={() => setGuess("equal")}
          >
            None, they are all equal
          </button>
        </div>
        <button
          type="button"
          className="attack-btn attack-btn--secondary"
          onClick={() => setGuess("skipped")}
        >
          Skip the question
        </button>
      </fieldset>
    );
  }

  const reply = replyTo(guess);
  return (
    <CountRun
      message={ZEROS}
      chartTitle="Second keystream byte over random keys"
      runLabel="Count the second byte"
      againLabel="Count again"
      fillVar="var(--key-graphic)"
      autoStart
      readout={(frame, finished) => (
        <>
          <Result frame={frame} />
          {finished && reply !== null ? (
            <p className="rc4-text" data-testid="guess-reply">
              {reply}
            </p>
          ) : null}
        </>
      )}
    />
  );
}
