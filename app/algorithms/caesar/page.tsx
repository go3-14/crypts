import { useId, useMemo, useState, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import {
  AlgorithmBody,
  AlgorithmHeader,
} from "../../ui/algorithm/AlgorithmPage";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import { AttackMap } from "../../ui/attacks/AttackMap";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import { caesarEncrypt } from "../../engine/monoalphabetic";
import { lettersOf } from "../../analysis/shiftRanking";
import { CAESAR_ATTACK_MAP } from "./attack-map";
import { CAESAR_EXAMPLE, EXAMPLES, type CaesarExample } from "./examples";
import { CAESAR_PRACTICE, PRACTICE_SOURCE } from "./practice";
import { caesarLines } from "./listing";
import { CAESAR_KEY_ROWS } from "./keyRows";
import { CAESAR_MANIFEST } from "./manifest";
import { CaesarFrequencyBreak, CaesarLeakCharts } from "./leak/CaesarLeak";
import { buildCaesarTrace } from "./trace";
import { caesarReliability, caesarReliabilityCopy } from "./reliability";
import { CaesarKeyArea, shiftValueText } from "./ui/CaesarKeyArea";
import { ShiftWheel } from "./ui/ShiftWheel";
import type { Step } from "../../trace/types";
import "../../ui/algorithm/sections.css";
import "./page.css";

// The Caesar page. It is the first page of the Monoalphabetic family, and the frame here is the one
// the later monoalphabetic pages copy: header, input panel, section navigation, then the four
// sections in order (Overview, How it works, What it leaks, How it breaks). The page is safe to
// render in Node at build time, so nothing here touches window, localStorage or a Worker during render.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const SUBTITLE =
  "Shift every letter by the same amount. The key is one of 26 shifts.";
const TAPE_PANE_IDS: readonly string[] = ["in", "key", "out"];
const OUTPUT_PANE_ID = "out";
const EXAMPLE_OPTIONS = EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));
// The catalogue entry for this page. The entry exists in the catalogue, so a missing one is a build error.
function caesarEntry(): CatalogueEntry {
  const entry = findEntry("caesar");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for caesar");
  }
  return entry;
}
const ENTRY: CatalogueEntry = caesarEntry();
const ASOF = ENTRY.asOf;

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: CaesarExample): string {
  const { source } = example;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

// The source line under the practice ciphertext. It names the passage and the public-domain note, and no key.
const PRACTICE_SOURCE_LINE = `Source: ${PRACTICE_SOURCE.title} by ${PRACTICE_SOURCE.author}, ${PRACTICE_SOURCE.publisher}. ${PRACTICE_SOURCE.note}. ${PRACTICE_SOURCE.licence}. Retrieved ${PRACTICE_SOURCE.retrieved}.`;

// Letters before and including each step, so the header can count the letter being shown.
function letterCountsOf(steps: readonly Step[]): number[] {
  const counts: number[] = [];
  let running = 0;
  for (const step of steps) {
    if (step.formula !== undefined) running += 1;
    counts.push(running);
  }
  return counts;
}

// The readout under the tape. On a letter step it names the pair the player is on. Elsewhere it shows
// the wheel's reference pair, which is the same sentence the Slider reads.
function readoutFor(
  shift: number,
  pair: { input: string; output: string } | null,
): string {
  if (pair === null) return shiftValueText(shift);
  const letter = String.fromCharCode(65 + shift);
  return `Shift ${shift} (${letter}). ${pair.input} becomes ${pair.output}.`;
}

export default function CaesarPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(CAESAR_EXAMPLE.plaintext);
  const [shift, setShift] = useState(CAESAR_EXAMPLE.shift);
  const [exampleId, setExampleId] = useState(CAESAR_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // Changing the example or resetting it remounts the player, so it starts again at step 0.
  const [playerNonce, setPlayerNonce] = useState(0);
  // The ciphertext the break reads. The practice ciphertext is the default on load.
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");
  // Changing the source remounts the break, which clears the learner's pick, the ranking and any reveal.
  const [breakNonce, setBreakNonce] = useState(0);

  const example =
    EXAMPLES.find((item) => item.id === exampleId) ?? CAESAR_EXAMPLE;
  const differsFromExample =
    text !== example.plaintext || shift !== example.shift || mode !== "encrypt";

  const trace = useMemo(
    () => buildCaesarTrace({ mode, text, shift }),
    [mode, text, shift],
  );
  const letterCounts = useMemo(() => {
    const steps: Step[] = [];
    for (let i = 0; i < trace.length; i++) steps.push(trace.at(i));
    return letterCountsOf(steps);
  }, [trace]);
  const totalLetters = letterCounts[letterCounts.length - 1] ?? 0;
  // The text the break works on. The practice source is the seeded practice ciphertext, whatever the mode.
  // Otherwise, encrypt mode breaks the output made with the wheel's shift, which is the learner's own
  // ciphertext, and decrypt mode breaks the typed text.
  const ownCiphertext = useMemo(
    () => (mode === "encrypt" ? caesarEncrypt(text, shift) : text),
    [mode, text, shift],
  );
  const breakText =
    breakSource === "practice" ? CAESAR_PRACTICE.ciphertext : ownCiphertext;
  // The shift the break text was made with, when the learner knows it: their own encrypt output only.
  const matchedShift =
    breakSource === "input" && mode === "encrypt" ? shift : null;
  // The hidden practice shift, held for the ranking to reveal. Null when the break reads the learner's text.
  const practiceKey = breakSource === "practice" ? CAESAR_PRACTICE.key : null;
  // The reliability note reads the rate for the letters the break works on, as the rate is per letter count.
  const breakLetterCount = useMemo(
    () => lettersOf(breakText).length,
    [breakText],
  );
  const reliabilityCopy = useMemo(
    () => caesarReliabilityCopy(caesarReliability(breakLetterCount)),
    [breakLetterCount],
  );
  const changeBreakSource = (next: BreakSourceValue) => {
    if (next === breakSource) return;
    setBreakSource(next);
    setBreakNonce((nonce) => nonce + 1);
  };
  const characterCount = Array.from(text).length;
  const limitMessage =
    characterCount > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} characters are shown in the step player.`
      : null;

  const loadExample = (next: CaesarExample) => {
    setExampleId(next.id);
    setText(next.plaintext);
    setShift(next.shift);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
  };

  return (
    <>
      <AlgorithmHeader entry={ENTRY} subtitle={SUBTITLE} />
      <AlgorithmBody>
        <div className="caesar-page">
          <InputPanel
            mode={mode}
            onModeChange={setMode}
            text={text}
            onTextChange={setText}
            keyRaw={String(shift)}
            onKeyChange={() => {}}
            keyMessage={null}
            keyLetterCount={1}
            analysedLetters={
              Array.from(text)
                .slice(0, PLAYER_CHAR_LIMIT)
                .filter((ch) => /[A-Za-z]/.test(ch)).length
            }
            limitMessage={limitMessage}
            examples={EXAMPLE_OPTIONS}
            selectedExampleId={exampleId}
            exampleSourceNote={sourceLine(example)}
            onSelectExample={(id) => {
              const next = EXAMPLES.find((item) => item.id === id);
              if (next === undefined) return;
              if (differsFromExample) {
                setResetOpen(true);
              } else {
                loadExample(next);
              }
            }}
            differsFromExample={differsFromExample}
            onConfirmReset={() => loadExample(example)}
            resetOpen={resetOpen}
            setResetOpen={setResetOpen}
            acceptedUnverified={false}
            keyArea={<CaesarKeyArea shift={shift} onShiftChange={setShift} />}
          />

          <SectionNav sections={SECTIONS} />

          <section
            id="overview"
            className="page-section"
            aria-labelledby={`${idBase}-overview`}
          >
            <h2 id={`${idBase}-overview`} className="heading">
              Overview
            </h2>
            <p className="page-section__summary">
              {CAESAR_MANIFEST.summary.join(" ")}
            </p>
            <dl className="facts">
              <dt>Formula</dt>
              <dd>
                <Tex math={CAESAR_MANIFEST.facts.formulaGeneral} displayMode />
                <Tex math={CAESAR_MANIFEST.facts.formulaDecrypt} displayMode />
              </dd>
              <dt>Key</dt>
              <dd>{CAESAR_MANIFEST.facts.keyRule}</dd>
              <dt>Block size</dt>
              <dd>{CAESAR_MANIFEST.facts.blockSize}</dd>
              <dt>Alphabet</dt>
              <dd>{CAESAR_MANIFEST.facts.alphabet}</dd>
              <dt>Input rule</dt>
              <dd>{CAESAR_MANIFEST.facts.inputRule}</dd>
              <dt>Security status</dt>
              <dd>
                <StatusBadge
                  status={CAESAR_MANIFEST.facts.securityStatus}
                  asOf={ASOF}
                />
              </dd>
              <dt>Quantum marker</dt>
              <dd>{CAESAR_MANIFEST.facts.quantum}</dd>
            </dl>
            <div className="notes">
              {CAESAR_MANIFEST.notes.map((note) => (
                <Collapsible.Root key={note.title} className="note">
                  <Collapsible.Trigger className="note__trigger">
                    {note.title}
                  </Collapsible.Trigger>
                  <Collapsible.Panel className="note__body">
                    <p>{note.body}</p>
                  </Collapsible.Panel>
                </Collapsible.Root>
              ))}
            </div>
          </section>

          <section
            id="how-it-works"
            className="page-section"
            aria-labelledby={`${idBase}-how`}
          >
            <h2 id={`${idBase}-how`} className="heading">
              How it works
            </h2>
            <Player
              key={playerNonce}
              trace={trace}
              listing={caesarLines(mode)}
              modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
              keyLength={null}
              tapePaneIds={TAPE_PANE_IDS}
              outputPaneId={OUTPUT_PANE_ID}
              lineSize={16}
              keyRows={CAESAR_KEY_ROWS}
              header={(step, index, lastIndex) => [
                `${mode === "encrypt" ? "Encrypt" : "Decrypt"}, step ${index} of ${lastIndex}, letter ${letterCounts[index] ?? 0} of ${totalLetters}`,
                null,
              ]}
              renderViews={(step) => {
                const pair = pairOf(step);
                return (
                  <div className="caesar-step-wheel">
                    <ShiftWheel
                      shift={shift}
                      current={plainPosition(pair, mode)}
                    />
                    <ShiftReadout shift={shift} pair={pair} />
                  </div>
                );
              }}
            />
          </section>

          <section
            id="what-it-leaks"
            className="page-section"
            aria-labelledby={`${idBase}-leaks`}
          >
            <h2 id={`${idBase}-leaks`} className="heading">
              What it leaks
            </h2>
            <CaesarLeakCharts />
          </section>

          <section
            id="how-it-breaks"
            className="page-section"
            aria-labelledby={`${idBase}-breaks`}
          >
            <h2 id={`${idBase}-breaks`} className="heading">
              How it breaks
            </h2>
            <AttackMap rows={CAESAR_ATTACK_MAP} />
            <BreakSource value={breakSource} onChange={changeBreakSource} />
            <CaesarFrequencyBreak
              key={breakNonce}
              breakText={breakText}
              matchedShift={matchedShift}
              practiceKey={practiceKey}
              practiceSourceLine={
                practiceKey === null ? null : PRACTICE_SOURCE_LINE
              }
              reliability={reliabilityCopy}
            />
          </section>
        </div>
      </AlgorithmBody>
    </>
  );
}

// The position of the plaintext letter of a pair. The plaintext letter is the input when encrypting and
// the output when decrypting.
function plainPosition(
  pair: { input: string; output: string } | null,
  mode: InputMode,
): number | null {
  if (pair === null) return null;
  const letter = mode === "encrypt" ? pair.input : pair.output;
  return (letter.charCodeAt(0) & 31) - 1;
}

// The readout beside the tape. It is a plain paragraph, so the pair the player is on is also text.
function ShiftReadout({
  shift,
  pair,
}: {
  shift: number;
  pair: { input: string; output: string } | null;
}): ReactNode {
  return (
    <p className="caesar-readout" data-testid="shift-readout">
      {readoutFor(shift, pair)}
    </p>
  );
}

// The text of one cell of a tape pane, or null when the pane or the cell is not a string.
function tapeCell(step: Step, paneId: string, cell: number): string | null {
  const pane = step.panes.find((item) => item.id === paneId);
  if (pane === undefined || pane.kind !== "tape") return null;
  const value = pane.cells[cell];
  return typeof value === "string" ? value : null;
}

// The letter pair of a letter step: the input letter and the output letter of its write mark. A step
// with no formula (the start step, or a passed-through character) has no letter pair.
function pairOf(step: Step): { input: string; output: string } | null {
  if (step.formula === undefined) return null;
  const write = step.marks.find((mark) => mark.mark === "write");
  if (write === undefined || typeof write.ref.cell !== "number") return null;
  const input = tapeCell(step, "in", write.ref.cell);
  const output = tapeCell(step, OUTPUT_PANE_ID, write.ref.cell);
  if (input === null || output === null) return null;
  return { input, output };
}
