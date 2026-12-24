import { useId, useMemo, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { ANALYSIS_CHAR_LIMIT, PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  encryptAffine,
  isValidMultiplier,
  mappingLines,
  type AffineKey,
} from "../../engine/affine";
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
import type { Step } from "../../trace/types";
import {
  AFFINE_EXAMPLE,
  AFFINE_EXAMPLES,
  type AffineExample,
} from "./examples";
import { affineLines } from "./listing";
import { AFFINE_MANIFEST } from "./manifest";
import { buildAffineTrace } from "./trace";
import { AffineKeyArea, isInRange } from "./ui/AffineKeyArea";
import { KeySearch } from "./ui/KeySearch";
import { SolvePanel } from "./ui/SolvePanel";
import { letterValues } from "./attacks/bruteForce";
import { MappingPicture } from "./ui/MappingPicture";
import { AttackMap, DemoAnchor } from "../../ui/attacks/AttackMap";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import { AFFINE_ATTACK_MAP } from "./attack-map";
import { AFFINE_PRACTICE, PRACTICE_SOURCE } from "./practice";
import { AffineLeakCharts } from "./leak/AffineLeak";
import { affineReliability, affineReliabilityCopy } from "./reliability";
import "../../ui/algorithm/sections.css";
import "./page.css";

// The affine page. The frame is the Caesar frame: header, input panel with the key area in its slot,
// section navigation, then the four sections in order (Overview, How it works, What it leaks, How it
// breaks). The page is safe to render in Node at build time, so nothing here touches window or a Worker
// during render. The break parts (the leak charts, the attack rows, the practice text) arrive in later
// plans; this page holds the key area, the mapping picture, the step player and the break controls.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const SUBTITLE =
  "Each letter x becomes a x + b, mod 26. The multiplier a must have no common factor with 26.";
const TAPE_PANE_IDS: readonly string[] = ["in", "key-a", "key-b", "out"];
const OUTPUT_PANE_ID = "out";
const EXAMPLE_OPTIONS = AFFINE_EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));
const LETTERS: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);

function affineEntry(): CatalogueEntry {
  const entry = findEntry("affine");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for affine");
  }
  return entry;
}
const ENTRY: CatalogueEntry = affineEntry();
const ASOF = ENTRY.asOf;

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: AffineExample): string {
  const { source } = example;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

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

// The letter of a letter step on the plaintext side: the input when encrypting and the output when
// decrypting. The index is 0 to 25, or null for a step with no letter pair.
function plainIndexOf(step: Step, mode: InputMode): number | null {
  if (step.formula === undefined) return null;
  const write = step.marks.find((mark) => mark.mark === "write");
  if (write === undefined || typeof write.ref.cell !== "number") return null;
  const tapeId = mode === "encrypt" ? "in" : OUTPUT_PANE_ID;
  const pane = step.panes.find((item) => item.id === tapeId);
  if (pane === undefined || pane.kind !== "tape") return null;
  const value = pane.cells[write.ref.cell];
  if (typeof value !== "string" || value.length !== 1) return null;
  const code = value.charCodeAt(0);
  const isUpper = code >= 65 && code <= 90;
  const isLower = code >= 97 && code <= 122;
  if (!isUpper && !isLower) return null;
  return code - (isUpper ? 65 : 97);
}

// Text for the picture's screen reader summary. It names the invertible state in words.
function summaryFor(
  a: number,
  b: number,
  invertible: boolean,
  collisionCount: number,
): string {
  const base = `Mapping for a = ${a} and b = ${b}. Each plaintext letter joins its cipher letter.`;
  if (invertible) {
    return `${base} Every cipher letter has one plaintext letter, so the mapping can be undone.`;
  }
  return `${base} ${collisionCount} cipher letters are reached by two or more plaintext letters, so the mapping cannot be undone and no key is made with it.`;
}

export default function AffinePage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(AFFINE_EXAMPLE.plaintext);
  const [a, setA] = useState<number | null>(AFFINE_EXAMPLE.a);
  const [b, setB] = useState<number | null>(AFFINE_EXAMPLE.b);
  const [exampleId, setExampleId] = useState(AFFINE_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // Changing the example or resetting it remounts the player, so it starts again at step 0.
  const [playerNonce, setPlayerNonce] = useState(0);
  // The ciphertext the break reads. The practice ciphertext is the default on load.
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");

  const example =
    AFFINE_EXAMPLES.find((item) => item.id === exampleId) ?? AFFINE_EXAMPLE;
  const differsFromExample =
    text !== example.plaintext ||
    a !== example.a ||
    b !== example.b ||
    mode !== "encrypt";

  // The picture is drawn for any whole a and b from 0 to 25, including an invalid a (D-04). A value
  // outside 0 to 25 is not drawn, and it is never clamped.
  const aNum = isInRange(a) ? a : null;
  const bNum = isInRange(b) ? b : null;
  const drawable = aNum !== null && bNum !== null;
  const mapping = useMemo(
    () => (aNum !== null && bNum !== null ? mappingLines(aNum, bNum) : null),
    [aNum, bNum],
  );
  // Only a valid key makes output. An invalid or out-of-range key makes none, and nothing switches.
  const keyValid = aNum !== null && bNum !== null && isValidMultiplier(aNum);
  const trace = useMemo(
    () =>
      keyValid && aNum !== null && bNum !== null
        ? buildAffineTrace({ mode, text, a: aNum, b: bNum })
        : null,
    [keyValid, aNum, bNum, mode, text],
  );
  const letterCounts = useMemo(() => {
    if (trace === null) return [];
    const steps: Step[] = [];
    for (let i = 0; i < trace.length; i++) steps.push(trace.at(i));
    return letterCountsOf(steps);
  }, [trace]);
  const totalLetters = letterCounts[letterCounts.length - 1] ?? 0;
  const characterCount = Array.from(text).length;
  const limitMessage =
    characterCount > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} characters are shown in the step player.`
      : null;

  // The text the search decrypts. Encrypt mode breaks the output made with the key in the key area, which
  // is the learner's own ciphertext. Decrypt mode breaks the typed text. Only the first 4,000 characters
  // are analysed (the lab limit). A key that is not valid makes no ciphertext, so there is nothing to break.
  const ownText = useMemo(() => {
    const limited = Array.from(text).slice(0, ANALYSIS_CHAR_LIMIT).join("");
    if (mode === "decrypt") return limited;
    if (aNum === null || bNum === null || !isValidMultiplier(aNum)) return null;
    return encryptAffine(limited, aNum, bNum);
  }, [text, mode, aNum, bNum]);
  // The practice source breaks the stored practice ciphertext, whatever the mode and the key area hold.
  const breakText =
    breakSource === "practice" ? AFFINE_PRACTICE.ciphertext : ownText;
  // The key the break text was made with, when the learner knows it: their own Encrypt output only.
  const matchedKey: AffineKey | null =
    breakSource === "input" &&
    mode === "encrypt" &&
    aNum !== null &&
    bNum !== null &&
    isValidMultiplier(aNum)
      ? { a: aNum, b: bNum }
      : null;
  // The hidden key of the practice ciphertext. Null when the break reads the learner's own text.
  const practiceKey: AffineKey | null =
    breakSource === "practice"
      ? { a: AFFINE_PRACTICE.a, b: AFFINE_PRACTICE.b }
      : null;
  // The reliability note reads the rate for the letters the break works on. An invalid key makes no
  // ciphertext, so the note reads the letters the input would give: the ciphertext has the same count.
  const breakLetterCount = useMemo(
    () =>
      letterValues(
        breakText ?? Array.from(text).slice(0, ANALYSIS_CHAR_LIMIT).join(""),
      ).length,
    [breakText, text],
  );
  const reliabilityCopy = useMemo(
    () => affineReliabilityCopy(affineReliability(breakLetterCount)),
    [breakLetterCount],
  );
  const breakProblem =
    breakText === null
      ? "Fix the key to run the attack."
      : letterValues(breakText).length < 2
        ? "Enter at least two letters to run the attack."
        : null;

  const colliding =
    mapping === null ? [] : mapping.collisions.map((c) => c.cipherIndex);
  const pictureTargets =
    mapping === null ? [] : mapping.pairs.map((pair) => pair.cipherIndex);
  const pictureSummary =
    mapping === null || aNum === null || bNum === null
      ? "No mapping is drawn, because a and b must be whole numbers from 0 to 25."
      : summaryFor(aNum, bNum, mapping.invertible, mapping.collisions.length);

  // A key from the two-pair solve is copied into the key area, and nothing else changes.
  const useKey = (key: AffineKey) => {
    setA(key.a);
    setB(key.b);
  };

  const loadExample = (next: AffineExample) => {
    setExampleId(next.id);
    setText(next.plaintext);
    setA(next.a);
    setB(next.b);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
  };

  const picture = mapping !== null && (
    <MappingPicture
      targets={pictureTargets}
      colliding={colliding}
      summary={pictureSummary}
      caption={
        <>
          <p className="affine-caption">
            Each letter x in the top row joins a x + b (mod 26) in the bottom
            row.
          </p>
          {mapping.collisions.map((collision) => (
            <p key={collision.cipher} className="affine-caption">
              {`${joinLetters(collision.plain)} ${collision.plain.length === 2 ? "both" : "all"} become ${collision.cipher}. A letter cannot be decrypted from a ciphertext letter that two plaintext letters share.`}
            </p>
          ))}
        </>
      }
    />
  );

  return (
    <>
      <AlgorithmHeader entry={ENTRY} subtitle={SUBTITLE} />
      <AlgorithmBody>
        <div className="affine-page">
          <InputPanel
            mode={mode}
            onModeChange={setMode}
            text={text}
            onTextChange={setText}
            keyRaw=""
            onKeyChange={() => {}}
            keyMessage={null}
            keyLetterCount={0}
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
              const next = AFFINE_EXAMPLES.find((item) => item.id === id);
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
            keyArea={
              <AffineKeyArea a={a} b={b} onAChange={setA} onBChange={setB} />
            }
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
              {AFFINE_MANIFEST.summary.join(" ")}
            </p>
            <dl className="facts">
              <dt>Formula</dt>
              <dd>
                <Tex math={AFFINE_MANIFEST.facts.formulaGeneral} displayMode />
                <Tex math={AFFINE_MANIFEST.facts.formulaDecrypt} displayMode />
              </dd>
              <dt>Key</dt>
              <dd>{AFFINE_MANIFEST.facts.keyRule}</dd>
              <dt>Block size</dt>
              <dd>{AFFINE_MANIFEST.facts.blockSize}</dd>
              <dt>Alphabet</dt>
              <dd>{AFFINE_MANIFEST.facts.alphabet}</dd>
              <dt>Input rule</dt>
              <dd>{AFFINE_MANIFEST.facts.inputRule}</dd>
              <dt>Security status</dt>
              <dd>
                <StatusBadge
                  status={AFFINE_MANIFEST.facts.securityStatus}
                  asOf={ASOF}
                />
              </dd>
              <dt>Quantum marker</dt>
              <dd>{AFFINE_MANIFEST.facts.quantum}</dd>
            </dl>
            <div className="notes">
              {AFFINE_MANIFEST.notes.map((note) => (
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
            {trace === null && picture}
            {trace === null && (
              <p className="affine-no-output" role="status">
                {noOutputCopy(aNum, drawable)}
              </p>
            )}
            {trace !== null && (
              <Player
                key={playerNonce}
                trace={trace}
                listing={affineLines(mode)}
                modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
                keyLength={null}
                tapePaneIds={TAPE_PANE_IDS}
                outputPaneId={OUTPUT_PANE_ID}
                lineSize={16}
                header={(step, index, lastIndex) => [
                  `${mode === "encrypt" ? "Encrypt" : "Decrypt"}, step ${index} of ${lastIndex}, letter ${letterCounts[index] ?? 0} of ${totalLetters}`,
                  null,
                ]}
                renderViews={(step) => (
                  <MappingPicture
                    targets={pictureTargets}
                    colliding={colliding}
                    current={plainIndexOf(step, mode)}
                    summary={pictureSummary}
                  />
                )}
              />
            )}
            {mapping !== null && (
              <Collapsible.Root className="note affine-mapping-text">
                <Collapsible.Trigger className="note__trigger">
                  Mapping as text
                </Collapsible.Trigger>
                <Collapsible.Panel className="note__body">
                  <ul className="affine-mapping-text__list">
                    {mapping.pairs.map((pair) => (
                      <li key={pair.plain}>
                        {`${pair.plain} goes to ${LETTERS[pair.cipherIndex] ?? ""}.`}
                      </li>
                    ))}
                  </ul>
                </Collapsible.Panel>
              </Collapsible.Root>
            )}
          </section>

          <section
            id="what-it-leaks"
            className="page-section"
            aria-labelledby={`${idBase}-leaks`}
          >
            <h2 id={`${idBase}-leaks`} className="heading">
              What it leaks
            </h2>
            <DemoAnchor rowIds={["frequency"]}>
              <AffineLeakCharts a={aNum} b={bNum} />
            </DemoAnchor>
          </section>

          <section
            id="how-it-breaks"
            className="page-section"
            aria-labelledby={`${idBase}-breaks`}
          >
            <h2 id={`${idBase}-breaks`} className="heading">
              How it breaks
            </h2>
            <AttackMap rows={AFFINE_ATTACK_MAP} />
            <BreakSource
              value={breakSource}
              text={breakText}
              onChange={setBreakSource}
            />
            {breakSource === "practice" && (
              <p className="affine-break-source">{PRACTICE_SOURCE_LINE}</p>
            )}
            {breakSource === "input" && mode === "encrypt" && (
              <p className="affine-break-source">{OWN_CIPHERTEXT_NOTE}</p>
            )}
            <KeySearch
              key={`${breakSource}:${breakText ?? "no-break-text"}`}
              breakText={breakText}
              breakProblem={breakProblem}
              reliability={reliabilityCopy}
              keyA={aNum}
              keyB={bNum}
              matchedKey={matchedKey}
              practiceKey={practiceKey}
              onUseKey={useKey}
            />
            <DemoAnchor rowIds={["known-plaintext"]}>
              <SolvePanel onUseKey={useKey} />
            </DemoAnchor>
          </section>
        </div>
      </AlgorithmBody>
    </>
  );
}

// The source line under the practice ciphertext. It names the passage and the public-domain note, and no key.
const PRACTICE_SOURCE_LINE = `Source: ${PRACTICE_SOURCE.title}, ${PRACTICE_SOURCE.publisher}, passage ${PRACTICE_SOURCE.note} from the example data. ${PRACTICE_SOURCE.licence}. The key is not shown.`;

// The note under the learner's own ciphertext in Encrypt mode. The key used is visible on the page, and that is
// expected, because the learner's own ciphertext was made with it.
const OWN_CIPHERTEXT_NOTE =
  "Your ciphertext was made with the key shown in the key area above. That is expected, so this break uses a key you can see. Use Practice ciphertext to break a text whose key is hidden.";

// The letters as words: "A and N", or "A, K and R". Used in the collision captions.
function joinLetters(letters: readonly string[]): string {
  if (letters.length <= 2) return letters.join(" and ");
  return `${letters.slice(0, -1).join(", ")} and ${letters[letters.length - 1] ?? ""}`;
}

// The line that replaces the output. It names the reason, and it never makes a ciphertext.
function noOutputCopy(a: number | null, drawable: boolean): string {
  if (!drawable || a === null) {
    return "No output: a and b must be whole numbers from 0 to 25. No ciphertext is made with this key.";
  }
  return `No output: a = ${a} is not valid. The picture shows the mapping, but no ciphertext is made with this key.`;
}
