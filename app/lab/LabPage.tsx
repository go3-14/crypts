import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { Select } from "@base-ui/react/select";
import { ANALYSIS_EXAMPLE } from "../algorithms/vigenere/examples";
import { parseLabHandoff } from "../share/routerState";
import { labLetters } from "./model";
import "../ui/algorithm/algorithm.css";
import "../ui/algorithm/sections.css";
import "../ui/input/input.css";

type ExampleId = "cipher" | "plain";

// The example options in UI-SPEC order. The default is the Vigenere ciphertext (decision D-17).
const EXAMPLES: readonly { id: ExampleId; label: string }[] = [
  { id: "cipher", label: "Vigenère ciphertext, analysis example (default)" },
  { id: "plain", label: "Plain English, the same passage" },
];

const EXAMPLE_TEXT: Record<ExampleId, string> = {
  cipher: ANALYSIS_EXAMPLE.ciphertext,
  plain: ANALYSIS_EXAMPLE.plaintext,
};

const EXAMPLE_SOURCE: Record<ExampleId, string> = {
  cipher:
    "Source: the same passage as the Vigenère analysis example, encrypted with the key CIPHER. Pride and Prejudice, Project Gutenberg eBook 1342, opening passage, public domain in the United States.",
  plain:
    "Source: Pride and Prejudice, Project Gutenberg eBook 1342, opening passage. Public domain in the United States.",
};

// The measures in section order. Each id is an anchor for the sticky section nav. The bodies are
// filled by the section components in the next plan.
const SECTIONS: readonly { id: string; heading: string }[] = [
  { id: "letters", heading: "Letter frequencies" },
  { id: "digrams", heading: "Digram heatmap" },
  { id: "common-pairs", heading: "Most common digrams and trigrams" },
  { id: "index-entropy", heading: "Index of coincidence and entropy" },
  { id: "repeats", heading: "Repeated sequences" },
  { id: "autocorrelation", heading: "Autocorrelation" },
  { id: "key-length", heading: "Index of coincidence by key length" },
];

export default function LabPage() {
  const location = useLocation();
  // The router state is read once, from the first render. Router state is untrusted, so it goes through
  // parseLabHandoff before any use, and an invalid value loads the working example.
  const carried = useRef<unknown>(location.state);

  const [exampleId, setExampleId] = useState<ExampleId>("cipher");
  const [text, setText] = useState<string>(EXAMPLE_TEXT.cipher);

  useEffect(() => {
    const handoff = parseLabHandoff(carried.current);
    if (handoff.ok) {
      setText(handoff.text);
    }
  }, []);

  const characterCount = Array.from(text).length;
  const letterCount = labLetters(text).length;
  const sourceNote =
    text === EXAMPLE_TEXT[exampleId] ? EXAMPLE_SOURCE[exampleId] : null;

  return (
    <div className="lab-body">
      <section className="input-panel lab-input" aria-label="Input">
        <div className="input-panel__row">
          <div className="input-panel__example">
            <Select.Root
              items={EXAMPLES.map((example) => ({
                value: example.id,
                label: example.label,
              }))}
              value={exampleId}
              onValueChange={(value) => {
                if (value === "cipher" || value === "plain") {
                  setExampleId(value);
                  setText(EXAMPLE_TEXT[value]);
                }
              }}
            >
              <Select.Label className="field-label">Example</Select.Label>
              <Select.Trigger className="select-trigger" aria-label="Example">
                <span className="select-trigger__value">
                  <Select.Value />
                </span>
                <svg
                  className="select-trigger__chevron"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    d="M7 10l5 5 5-5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Select.Trigger>
              <Select.Portal>
                <Select.Positioner className="select-positioner" sideOffset={4}>
                  <Select.Popup className="select-popup">
                    {EXAMPLES.map((example) => (
                      <Select.Item
                        key={example.id}
                        value={example.id}
                        className="select-item"
                      >
                        <Select.ItemText>{example.label}</Select.ItemText>
                      </Select.Item>
                    ))}
                  </Select.Popup>
                </Select.Positioner>
              </Select.Portal>
            </Select.Root>
          </div>
        </div>

        <div className="input-field input-field--text">
          <label htmlFor="lab-text" className="field-label">
            Text to analyse
          </label>
          <textarea
            id="lab-text"
            className="mono text-field lab-text-field"
            rows={6}
            spellCheck={false}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          <p className="label-muted" data-testid="text-count">
            {characterCount} characters. Letters analysed: {letterCount}. Only A
            to Z are counted, in either case.
          </p>
          {sourceNote !== null ? (
            <p
              className="label-muted input-source"
              data-testid="example-source"
            >
              {sourceNote}
            </p>
          ) : null}
          {text === "" ? (
            <div className="input-empty" data-testid="input-empty">
              <h3 className="heading">Nothing to analyse yet</h3>
              <p>
                Paste text above. Letters A to Z are counted, in either case.
                Spaces, digits, punctuation and accented letters are not
                counted.
              </p>
            </div>
          ) : null}
        </div>
      </section>

      {SECTIONS.map((section) => (
        <section
          key={section.id}
          id={section.id}
          className="page-section lab-section"
          aria-labelledby={`${section.id}-heading`}
        >
          <h2 id={`${section.id}-heading`} className="heading">
            {section.heading}
          </h2>
          <p className="label-muted" data-testid="lab-section-body">
            {text === ""
              ? "Paste text to see this measure."
              : "Measures for this section are not built yet."}
          </p>
        </section>
      ))}
    </div>
  );
}
