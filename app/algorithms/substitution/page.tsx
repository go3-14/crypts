import { useEffect, useId, useMemo, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  encryptSubstitution,
  inverseKey,
  SUBSTITUTION_KEY_LENGTH,
  validateKey,
} from "../../engine/substitution";
import { prepareText, type SearchLock } from "../../engine/substitution-search";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import { letterPercentages } from "../../analysis/frequency";
import { ENGLISH_FREQUENCY_PERCENT } from "../../analysis/english";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import {
  AlgorithmBody,
  AlgorithmHeader,
} from "../../ui/algorithm/AlgorithmPage";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { Player } from "../../ui/player/Player";
import { LetterBars } from "../../ui/analysis/LetterBars";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import {
  SUBSTITUTION_EXAMPLE,
  EXAMPLES,
  type SubstitutionExample,
} from "./examples";
import { substitutionLines } from "./listing";
import { emptyHandBoard, type HandBoardState } from "./hand/board";
import {
  PRACTICE_CIPHERTEXT,
  PRACTICE_KEY,
  PRACTICE_SEARCH_SEED,
  PRACTICE_SOURCE,
} from "./practice";
import { HandBoard } from "./ui/HandBoard";
import { SearchRunner } from "./ui/SearchRunner";
import { useSearchRun } from "./ui/useSearchRun";
import { SUBSTITUTION_MANIFEST } from "./manifest";
import { buildSubstitutionTrace } from "./trace";
import {
  SubstitutionKeyArea,
  substitutionKeyErrorText,
} from "./ui/SubstitutionKeyArea";
import "../../ui/algorithm/sections.css";
import "./page.css";

// The simple substitution page: header, input panel with the 26 letter key, section navigation, then the
// four sections in order (Overview, How it works, What it leaks, How it breaks). The key check, the trace,
// the working example, the frequency leak and the hand board are in place. The search and the attack
// rows arrive with later plans. The page is safe to render in Node at build time, so nothing here touches
// window, localStorage or a Worker during render.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const SUBTITLE =
  "Each plaintext letter is replaced by one fixed cipher letter. The key is a rearrangement of the alphabet.";
const TAPE_PANE_IDS: readonly string[] = ["in", "key", "out"];
const OUTPUT_PANE_ID = "out";
const EXAMPLE_OPTIONS = EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));

// The catalogue entry for this page. The entry exists in the catalogue, so a missing one is a build error.
function substitutionEntry(): CatalogueEntry {
  const entry = findEntry("substitution");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for substitution");
  }
  return entry;
}
const ENTRY: CatalogueEntry = substitutionEntry();
const ASOF = ENTRY.asOf;

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: SubstitutionExample): string {
  const { source } = example;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

// The ASCII letters of a text, in capitals. Other characters are dropped, so the counts match the letters
// that the cipher maps.
function asciiLetters(text: string): string {
  return Array.from(text)
    .filter((ch) => /[A-Za-z]/.test(ch))
    .map((ch) => ch.toUpperCase())
    .join("");
}

// The leak charts always use the working example, never the text the learner types (UI-SPEC, Working
// example and practice ciphertext). They are computed once, from pure functions, so they are the same on
// every render and in Node at build time.
const EXAMPLE_PLAIN_PERCENT = letterPercentages(
  asciiLetters(SUBSTITUTION_EXAMPLE.plaintext),
);
const EXAMPLE_CIPHER_PERCENT = letterPercentages(
  asciiLetters(
    encryptSubstitution(
      SUBSTITUTION_EXAMPLE.plaintext,
      SUBSTITUTION_EXAMPLE.key,
    ),
  ),
);
// Both charts share one scale, so their bars can be compared by eye. The scale is the largest bar,
// rounded up to a multiple of 5 percent, and never below the default of 15 percent.
const LEAK_SUMMARY =
  "Substitution keeps the frequency shape of English and keeps common pairs of letters. The charts show the letters, and the lab shows the pairs.";
const LEAK_LIMITS =
  "Letter frequencies do not show the key, and a flat chart would not prove the cipher strong. Pairs of letters leak as well, as the lab's digram heatmap shows.";
const LEAK_Y_MAX = Math.max(
  15,
  Math.ceil(Math.max(...EXAMPLE_PLAIN_PERCENT, ...EXAMPLE_CIPHER_PERCENT) / 5) *
    5,
);

// The source line under the practice ciphertext. It names the book and the passage, and no key.
function practiceSourceLine(): string {
  const { title, author, publisher, note, licence, retrieved } =
    PRACTICE_SOURCE;
  return `Source: ${title} by ${author}, ${publisher}. ${note}. ${licence}. Retrieved ${retrieved}.`;
}

// A seed for a run on the learner's own ciphertext. A fresh seed each run means the restarts differ from one
// press to the next. The practice source always uses PRACTICE_SEARCH_SEED, so its run can be repeated.
function freshSeed(): number {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] ?? 1;
}

// The locks the search keeps: each row whose guess is locked, as a cipher letter and its plain letter.
// A locked row with no guess has nothing to keep, so it is left out.
function locksOf(board: HandBoardState): SearchLock[] {
  const locks: SearchLock[] = [];
  board.guesses.forEach((guess, index) => {
    if (guess === "" || !board.locked[index]) return;
    locks.push({ cipher: String.fromCharCode(65 + index), plain: guess });
  });
  return locks;
}

export default function SubstitutionPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(SUBSTITUTION_EXAMPLE.plaintext);
  // The key as typed, and the last key that was a valid rearrangement. The output always uses the last
  // valid key. An invalid key is never used for the output and is never repaired.
  const [keyRaw, setKeyRaw] = useState(SUBSTITUTION_EXAMPLE.key);
  const [validKey, setValidKey] = useState(SUBSTITUTION_EXAMPLE.key);
  const [exampleId, setExampleId] = useState(SUBSTITUTION_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // Changing the example or resetting it remounts the player, so it starts again at step 0.
  const [playerNonce, setPlayerNonce] = useState(0);
  // The ciphertext the break reads. The practice ciphertext is the default on load.
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");
  // The hand board's guesses and locks. The page holds them, so the search can read the locked guesses.
  const [boardState, setBoardState] = useState<HandBoardState>(emptyHandBoard);
  // Changing the source or the example remounts the board, which clears its row messages.
  const [boardNonce, setBoardNonce] = useState(0);
  const search = useSearchRun();
  const { clear: clearSearch } = search;

  const example =
    EXAMPLES.find((item) => item.id === exampleId) ?? SUBSTITUTION_EXAMPLE;
  const check = useMemo(() => validateKey(keyRaw), [keyRaw]);
  const keyMessage = check.valid ? null : substitutionKeyErrorText(check);
  // The inverse of the last valid key. The results and the inverse key row always use it.
  const inverse = useMemo(() => inverseKey(validKey), [validKey]);
  const differsFromExample =
    text !== example.plaintext || keyRaw !== example.key || mode !== "encrypt";

  const trace = useMemo(
    () => buildSubstitutionTrace({ mode, text, key: validKey }),
    [mode, text, validKey],
  );
  // The ciphertext the hand board breaks: the output in Encrypt mode, and the typed text in Decrypt mode
  // (UI-SPEC, "Ciphertext from the input"). The board never changes the key, so its guesses cannot change
  // this ciphertext.
  const ownBreakText = useMemo(
    () => (mode === "encrypt" ? encryptSubstitution(text, validKey) : text),
    [mode, text, validKey],
  );
  // The practice source is the stored 400 letter passage, whatever the mode. The board and the search read
  // the same text (D-07).
  const breakText =
    breakSource === "practice" ? PRACTICE_CIPHERTEXT : ownBreakText;
  const breakLetters = useMemo(
    () => prepareText(breakText).totalLetters,
    [breakText],
  );
  const locks = useMemo(() => locksOf(boardState), [boardState]);
  // A finished or running search belongs to the text it read. When that text changes, the run is cleared.
  useEffect(() => {
    clearSearch();
  }, [breakText, clearSearch]);
  const characterCount = Array.from(text).length;
  const analysedCount = asciiLetters(
    Array.from(text).slice(0, PLAYER_CHAR_LIMIT).join(""),
  ).length;
  const limitMessage =
    characterCount > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} characters are shown in the step player.`
      : null;

  const onKeyChange = (raw: string) => {
    setKeyRaw(raw);
    const next = validateKey(raw);
    if (next.valid) {
      setValidKey(next.key);
    }
  };

  const loadExample = (next: SubstitutionExample) => {
    setExampleId(next.id);
    setText(next.plaintext);
    setKeyRaw(next.key);
    setValidKey(next.key);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
    setBoardState(emptyHandBoard());
    setBoardNonce((nonce) => nonce + 1);
    clearSearch();
  };

  // Changing the source clears the guesses, the locks, the check and the search results (UI-SPEC, Working
  // example, and Phase 1 rule CR-02).
  const changeBreakSource = (next: BreakSourceValue) => {
    if (next === breakSource) return;
    setBreakSource(next);
    setBoardState(emptyHandBoard());
    setBoardNonce((nonce) => nonce + 1);
    clearSearch();
  };

  const startSearch = (restarts: number) => {
    search.start({
      text: breakText,
      locks,
      restarts,
      seed: breakSource === "practice" ? PRACTICE_SEARCH_SEED : freshSeed(),
    });
  };

  return (
    <>
      <AlgorithmHeader entry={ENTRY} subtitle={SUBTITLE} />
      <AlgorithmBody>
        <div className="substitution-page">
          <InputPanel
            mode={mode}
            onModeChange={setMode}
            text={text}
            onTextChange={setText}
            keyRaw={keyRaw}
            onKeyChange={onKeyChange}
            keyMessage={keyMessage}
            keyLetterCount={SUBSTITUTION_KEY_LENGTH}
            analysedLetters={analysedCount}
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
            keyArea={
              <SubstitutionKeyArea
                value={keyRaw}
                onChange={onKeyChange}
                invalid={!check.valid}
                inverse={inverse}
              />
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
              {SUBSTITUTION_MANIFEST.summary.join(" ")}
            </p>
            <dl className="facts">
              <dt>Formula</dt>
              <dd>
                <Tex
                  math={SUBSTITUTION_MANIFEST.facts.formulaGeneral}
                  displayMode
                />
                <Tex
                  math={SUBSTITUTION_MANIFEST.facts.formulaDecrypt}
                  displayMode
                />
              </dd>
              <dt>Key</dt>
              <dd>{SUBSTITUTION_MANIFEST.facts.keyRule}</dd>
              <dt>Block size</dt>
              <dd>{SUBSTITUTION_MANIFEST.facts.blockSize}</dd>
              <dt>Alphabet</dt>
              <dd>{SUBSTITUTION_MANIFEST.facts.alphabet}</dd>
              <dt>Input rule</dt>
              <dd>{SUBSTITUTION_MANIFEST.facts.inputRule}</dd>
              <dt>Security status</dt>
              <dd>
                <StatusBadge
                  status={SUBSTITUTION_MANIFEST.facts.securityStatus}
                  asOf={ASOF}
                />
              </dd>
              <dt>Quantum marker</dt>
              <dd>{SUBSTITUTION_MANIFEST.facts.quantum}</dd>
            </dl>
            <div className="notes">
              {SUBSTITUTION_MANIFEST.notes.map((note) => (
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
            {keyMessage !== null ? (
              <output
                className="substitution-banner"
                data-testid="last-valid-banner"
              >
                Showing results for the last valid key: {validKey}.
              </output>
            ) : null}
            <Player
              key={playerNonce}
              trace={trace}
              listing={substitutionLines(mode)}
              modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
              keyLength={null}
              tapePaneIds={TAPE_PANE_IDS}
              outputPaneId={OUTPUT_PANE_ID}
              lineSize={16}
              renderViews={() => null}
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
            <p>{LEAK_SUMMARY}</p>
            <div className="substitution-leak">
              <div>
                <h3 className="leak-part__heading">Plaintext</h3>
                <LetterBars
                  values={EXAMPLE_PLAIN_PERCENT}
                  reference={ENGLISH_FREQUENCY_PERCENT}
                  // oxlint-disable-next-line jsx-a11y/aria-role -- LetterBars role is the data role (plain or cipher), not ARIA.
                  role="plain"
                  yMax={LEAK_Y_MAX}
                  label="Plaintext"
                />
              </div>
              <div>
                <h3 className="leak-part__heading">Ciphertext</h3>
                <LetterBars
                  values={EXAMPLE_CIPHER_PERCENT}
                  reference={ENGLISH_FREQUENCY_PERCENT}
                  // oxlint-disable-next-line jsx-a11y/aria-role -- LetterBars role is the data role (plain or cipher), not ARIA.
                  role="cipher"
                  yMax={LEAK_Y_MAX}
                  label="Ciphertext"
                />
              </div>
            </div>
            <p>
              Each letter count is the same as the plaintext count, moved to the
              cipher letter that stands for it.
            </p>
            <p>{LEAK_LIMITS}</p>
          </section>

          <section
            id="how-it-breaks"
            className="page-section"
            aria-labelledby={`${idBase}-breaks`}
          >
            <h2 id={`${idBase}-breaks`} className="heading">
              How it breaks
            </h2>
            <BreakSource
              value={breakSource}
              text={breakText}
              onChange={changeBreakSource}
            />
            {breakSource === "practice" ? (
              <p className="label-muted">{practiceSourceLine()}</p>
            ) : null}
            {breakSource === "input" && mode === "encrypt" ? (
              <p className="label-muted">
                Your ciphertext was made with the key shown in the key area
                above. That is expected, so this break uses a key you can see.
                Use Practice ciphertext to break a text whose key is hidden.
              </p>
            ) : null}
            <h3 className="leak-part__heading">Break it by hand</h3>
            <p>
              Pick a guess for each ciphertext letter. Use the counts and the
              English order as hints. Locked guesses stay when you run the
              search.
            </p>
            <HandBoard
              key={`${playerNonce}-${boardNonce}`}
              ciphertext={breakText}
              state={boardState}
              onStateChange={setBoardState}
              practiceKey={breakSource === "practice" ? PRACTICE_KEY : null}
            />
            <SearchRunner
              run={search.run}
              letterCount={breakLetters}
              onRun={startSearch}
              onStop={search.stop}
            />
          </section>
        </div>
      </AlgorithmBody>
    </>
  );
}
