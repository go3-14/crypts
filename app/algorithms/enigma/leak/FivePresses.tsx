// The same letter pressed five times, for What it leaks. Every output and every repeat position comes from
// app/algorithms/enigma/facts.json, which the engine wrote (plan 04-20). Nothing here is typed by hand.
import facts from "../facts.json";
import "./FivePresses.css";

export const LIMITS_SENTENCE =
  "This picture shows one message at one setting. It does not show the rotor order or the start position, and it does not show that the cipher is safe.";

const outputs = facts.pressFiveA.split("");

// The two sentences that depend on the outputs, then the repeat sentence. Each is shown only when it is true.
export function fivePressesSentence(): string {
  const parts: string[] = [];
  if (!outputs.includes("A")) parts.push("None of the outputs is A.");
  if (new Set(outputs).size === outputs.length) {
    parts.push("In this run the five outputs differ.");
  }
  const { letter, first, second } = facts.repeatOfA;
  parts.push(
    `A repeat is possible in a longer run: with these settings, pressing A gives ${letter} at press ${first} and again at press ${second}.`,
  );
  return parts.join(" ");
}

export function FivePresses() {
  return (
    <section className="five-presses">
      <h3 className="five-presses__heading">Same letter, five presses</h3>
      <div className="five-presses__grid">
        {outputs.map((_, press) => (
          <span key={`in-${press}`} className="five-presses__input">
            A
          </span>
        ))}
        {outputs.map((output, press) => (
          <span key={`out-${press}`} className="five-presses__output">
            {output}
          </span>
        ))}
      </div>
      <p className="five-presses__sentence">{fivePressesSentence()}</p>
      <p className="five-presses__limits">{LIMITS_SENTENCE}</p>
    </section>
  );
}
