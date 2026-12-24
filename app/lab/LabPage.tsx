import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router";
import { Select } from "@base-ui/react/select";
import { ANALYSIS_CHAR_LIMIT } from "../engine/limits";
import { ANALYSIS_EXAMPLE } from "../algorithms/vigenere/examples";
import { parseLabHandoff } from "../share/routerState";
import { ReplaceDialog } from "../ui/input/ReplaceDialog";
import { labLetters } from "./model";
import { LabSectionNav } from "./LabSectionNav";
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

// Wording of the two confirmations. The clear dialog names what will be removed.
const CLEAR_COPY = {
  title: "Clear this text?",
  body: "The text in the box is removed. It is not saved anywhere, so it cannot be recovered.",
  confirmLabel: "Clear text",
  cancelLabel: "Keep my text",
};

const REPLACE_COPY = {
  title: "Replace input",
  body: "Replace your text with the example? Your current text will be lost.",
  confirmLabel: "Replace input",
  cancelLabel: "Keep my input",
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

// Groups the digits of a count in threes, for the limit copy: 4000 reads as 4,000.
function groupDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export default function LabPage() {
  const location = useLocation();
  // The router state is read once, from the first render. Router state is untrusted, so it goes through
  // parseLabHandoff before any use, and an invalid value loads the working example.
  const carried = useRef<unknown>(location.state);

  const [exampleId, setExampleId] = useState<ExampleId>("cipher");
  const [text, setText] = useState<string>(EXAMPLE_TEXT.cipher);
  const [clearOpen, setClearOpen] = useState(false);
  // An example picked from the select waits here until the learner confirms the replacement.
  const [pendingExample, setPendingExample] = useState<ExampleId | null>(null);

  useEffect(() => {
    const handoff = parseLabHandoff(carried.current);
    if (handoff.ok) {
      setText(handoff.text);
    }
  }, []);

  const characterCount = Array.from(text).length;
  // Over the limit the lab computes nothing from the text. Refused input is never cut silently (C46).
  const overLimit = characterCount > ANALYSIS_CHAR_LIMIT;
  const letterCount = overLimit ? 0 : labLetters(text).length;
  const sourceNote =
    text === EXAMPLE_TEXT[exampleId] ? EXAMPLE_SOURCE[exampleId] : null;

  function chooseExample(id: ExampleId) {
    if (EXAMPLE_TEXT[id] === text) {
      setExampleId(id);
      return;
    }
    setPendingExample(id);
  }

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
                  chooseExample(value);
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
          {text !== "" ? (
            <div className="input-panel__example">
              <button
                type="button"
                className="control-button"
                onClick={() => setClearOpen(true)}
              >
                Clear the text
              </button>
            </div>
          ) : null}
        </div>

        <div className="input-field input-field--text">
          <label htmlFor="lab-text" className="field-label">
            Text to analyse
          </label>
          <textarea
            id="lab-text"
            className="mono text-field"
            rows={6}
            spellCheck={false}
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
          {overLimit ? (
            <p
              className="field-message field-message--danger"
              data-testid="text-limit"
            >
              This text has {groupDigits(characterCount)} characters. The lab
              reads up to {groupDigits(ANALYSIS_CHAR_LIMIT)} characters and
              shows no figures for a longer text. Paste a shorter part to
              analyse it.
            </p>
          ) : (
            <p className="label-muted" data-testid="text-count">
              {characterCount} characters. Letters analysed: {letterCount}. Only
              A to Z are counted, in either case.
            </p>
          )}
          {sourceNote !== null && !overLimit ? (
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

      <LabSectionNav />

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
              : overLimit
                ? "Paste a shorter text to see this measure."
                : "Measures for this section are not built yet."}
          </p>
        </section>
      ))}

      <ReplaceDialog
        open={clearOpen}
        title={CLEAR_COPY.title}
        body={CLEAR_COPY.body}
        confirmLabel={CLEAR_COPY.confirmLabel}
        cancelLabel={CLEAR_COPY.cancelLabel}
        onConfirm={() => {
          setText("");
          setClearOpen(false);
        }}
        onCancel={() => setClearOpen(false)}
      />

      <ReplaceDialog
        open={pendingExample !== null}
        title={REPLACE_COPY.title}
        body={REPLACE_COPY.body}
        confirmLabel={REPLACE_COPY.confirmLabel}
        cancelLabel={REPLACE_COPY.cancelLabel}
        onConfirm={() => {
          if (pendingExample !== null) {
            setExampleId(pendingExample);
            setText(EXAMPLE_TEXT[pendingExample]);
          }
          setPendingExample(null);
        }}
        onCancel={() => setPendingExample(null)}
      />
    </div>
  );
}
