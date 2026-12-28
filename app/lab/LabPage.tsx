import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { Select } from "@base-ui/react/select";
import { ANALYSIS_CHAR_LIMIT } from "../engine/limits";
import { ANALYSIS_EXAMPLE } from "../algorithms/vigenere/examples";
import { parseLabHandoff } from "../share/routerState";
import { ReplaceDialog } from "../ui/input/ReplaceDialog";
import { labModel } from "./model";
import { LabSectionNav } from "./LabSectionNav";
import { IdentifyPanel } from "./identify/IdentifyPanel";
import {
  DEFAULT_LAB_VIEWS,
  LAB_SECTION_IDS,
  applyLabViewLink,
  sectionIdOf,
  type LabViewLink,
  type LabViews,
} from "./viewLinks";
import { LetterSection } from "./sections/LetterSection";
import { DigramSection } from "./sections/DigramSection";
import { useNarrow } from "./sections/TextAlternatives";
import { MeasureSection, KeyLengthSection } from "./sections/MeasureSection";
import { RepeatSection } from "./sections/RepeatSection";
import { HeatmapSection } from "./sections/HeatmapSection";
import { AutocorrelationSection } from "./sections/AutocorrelationSection";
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

const EMPTY_SECTION_COPY = "Paste text to see this measure.";

// Groups the digits of a count in threes, for the limit copy: 4000 reads as 4,000.
// The section id in the address, or null when the address holds a malformed percent escape (C-12). A broken link
// is ignored, as an unknown id is, so the lab still opens and nothing throws in the effect.
function safeFragmentId(hash: string): string | null {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
}

function groupDigits(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

// One measure section: its anchor id, its heading and its body. The body is the measure, or the
// empty copy when the text box is empty.
function LabSection({
  id,
  heading,
  children,
}: {
  id: string;
  heading: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="page-section lab-section"
      aria-labelledby={`${id}-heading`}
    >
      <h2 id={`${id}-heading`} className="heading">
        {heading}
      </h2>
      {children}
    </section>
  );
}

export default function LabPage() {
  const location = useLocation();
  // The router state is read once, from the first render. Router state is untrusted, so it goes through
  // parseLabHandoff before any use, and an invalid value loads the working example.
  const carried = useRef<unknown>(location.state);
  const navigate = useNavigate();
  // The browser keeps the handed-over text in this history entry, so a reload brings it back. Text the learner
  // has cleared or replaced must not come back, so the entry drops it.
  function forgetHandoff() {
    if (location.state === null) return;
    void navigate(
      { pathname: ".", search: location.search, hash: location.hash },
      { replace: true, state: null, preventScrollReset: true },
    );
  }

  const narrow = useNarrow();
  // The views of the lab sections are page state, not the address (UI-SPEC, Reason links and view state). A reason
  // link sets one here and scrolls to its section, so a copied link to a section opens the default views.
  const [views, setViews] = useState<LabViews>(DEFAULT_LAB_VIEWS);
  function openLabView(link: LabViewLink) {
    setViews((current) => applyLabViewLink(current, link));
    document
      .getElementById(sectionIdOf(link))
      ?.scrollIntoView({ block: "start" });
  }
  // After hydration only: a section id in the address scrolls to its section. The address is read here, in an
  // effect, never during render, and an unknown fragment is ignored.
  useEffect(() => {
    const id = safeFragmentId(window.location.hash);
    if (id !== null && (LAB_SECTION_IDS as readonly string[]).includes(id)) {
      document.getElementById(id)?.scrollIntoView({ block: "start" });
    }
  }, []);
  const [exampleId, setExampleId] = useState<ExampleId | null>("cipher");
  const [text, setText] = useState<string>(EXAMPLE_TEXT.cipher);
  const [clearOpen, setClearOpen] = useState(false);
  // An example picked from the select waits here until the learner confirms the replacement.
  const [pendingExample, setPendingExample] = useState<ExampleId | null>(null);
  // The text a page handed over with its name (UI-SPEC C47). The label names the page while the box still holds it.
  const [fromPage, setFromPage] = useState<{
    text: string;
    page: string;
  } | null>(null);

  useEffect(() => {
    const handoff = parseLabHandoff(carried.current);
    if (handoff.ok) {
      setText(handoff.text);
      // The text is not one of the examples, so the select names none until the learner picks one.
      setExampleId(null);
      if (handoff.page !== undefined) {
        setFromPage({ text: handoff.text, page: handoff.page });
      }
    }
  }, []);

  // The box keeps the whole text. Over the limit the measures read only the first 4,000 characters,
  // counted by code point so no character is split, and the copy says so (UI-SPEC C46).
  const characters = Array.from(text);
  const characterCount = characters.length;
  const overLimit = characterCount > ANALYSIS_CHAR_LIMIT;
  const analysed = overLimit
    ? characters.slice(0, ANALYSIS_CHAR_LIMIT).join("")
    : text;
  const model = useMemo(() => labModel(analysed), [analysed]);
  const sourceNote =
    exampleId !== null && text === EXAMPLE_TEXT[exampleId]
      ? EXAMPLE_SOURCE[exampleId]
      : null;

  function chooseExample(id: ExampleId) {
    if (EXAMPLE_TEXT[id] === text) {
      setExampleId(id);
      return;
    }
    setPendingExample(id);
  }

  // The body of a section: the empty copy for an empty box, otherwise the measure itself.
  const body = (measure: ReactNode) =>
    text === "" ? (
      <p className="label-muted" data-testid="lab-section-body">
        {EMPTY_SECTION_COPY}
      </p>
    ) : (
      measure
    );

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
                  <Select.Value placeholder="Choose an example" />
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
          {fromPage !== null && fromPage.text === text ? (
            <label htmlFor="lab-text" className="field-label role-cipher-text">
              <svg
                className="input-marker"
                viewBox="0 0 12 12"
                width="12"
                height="12"
                aria-hidden="true"
                focusable="false"
              >
                <polygon points="6,1 11,11 1,11" fill="currentColor" />
              </svg>
              {`Ciphertext from the ${fromPage.page} page`}
            </label>
          ) : (
            <label htmlFor="lab-text" className="field-label">
              Text to analyse
            </label>
          )}
          <textarea
            id="lab-text"
            className="mono text-field"
            rows={narrow ? 4 : 6}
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
              analyses the first {groupDigits(ANALYSIS_CHAR_LIMIT)} characters,
              so the figures below use only those. Paste a shorter part to
              analyse the rest.
            </p>
          ) : (
            <p className="label-muted" data-testid="text-count">
              {characterCount} characters. Letters analysed: {model.letterCount}
              . Only A to Z are counted, in either case.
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

      <IdentifyPanel text={text} onOpenView={openLabView} />

      <LabSection id="letters" heading="Letter frequencies">
        {body(
          <LetterSection
            model={model}
            view={views.letters}
            onViewChange={(order) =>
              setViews((current) => ({ ...current, letters: order }))
            }
          />,
        )}
      </LabSection>

      <LabSection id="digrams" heading="Digram heatmap">
        {body(
          <HeatmapSection
            model={model}
            view={views.pairs}
            onViewChange={(pairs) =>
              setViews((current) => ({ ...current, pairs }))
            }
          />,
        )}
      </LabSection>

      <LabSection id="common-pairs" heading="Most common digrams and trigrams">
        {body(
          <DigramSection
            model={model}
            view={views.trigrams}
            onViewChange={(trigrams) =>
              setViews((current) => ({ ...current, trigrams }))
            }
          />,
        )}
      </LabSection>

      <LabSection id="index-entropy" heading="Index of coincidence and entropy">
        {body(<MeasureSection model={model} />)}
      </LabSection>

      <LabSection id="repeats" heading="Repeated sequences">
        {body(<RepeatSection model={model} />)}
      </LabSection>

      <LabSection id="autocorrelation" heading="Autocorrelation">
        {body(<AutocorrelationSection model={model} />)}
      </LabSection>

      <LabSection id="key-length" heading="Index of coincidence by key length">
        {body(<KeyLengthSection model={model} />)}
      </LabSection>

      <ReplaceDialog
        open={clearOpen}
        title={CLEAR_COPY.title}
        body={CLEAR_COPY.body}
        confirmLabel={CLEAR_COPY.confirmLabel}
        cancelLabel={CLEAR_COPY.cancelLabel}
        onConfirm={() => {
          setText("");
          forgetHandoff();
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
            forgetHandoff();
          }
          setPendingExample(null);
        }}
        onCancel={() => setPendingExample(null)}
      />
    </div>
  );
}
