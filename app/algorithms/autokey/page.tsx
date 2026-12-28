import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { ANALYSIS_CHAR_LIMIT, PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { autokeyEncrypt, checkPrimer } from "../../engine/autokey";
import { lettersOf } from "../../engine/vigenere";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { ReplaceDialog } from "../../ui/input/ReplaceDialog";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import type { Step, Trace } from "../../trace/types";
import {
  AUTOKEY_EXAMPLE,
  AUTOKEY_EXAMPLES,
  type AutokeyExample,
} from "./examples";
import { autokeyLines } from "./listing";
import { AUTOKEY_MANIFEST } from "./manifest";
import { buildAutokeyTrace } from "./trace";
import { buildAutokeyDecryptTrace } from "./decrypt-trace";
import { AUTOKEY_PRACTICE } from "./practice";
import { AUTOKEY_ATTACK_MAP } from "./attack-map";
import { AttackMap, attackMapAnchorIds } from "../../ui/attacks/AttackMap";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import { AutokeyLeak } from "./leak/AutokeyLeak";
import { AutokeyKeyArea } from "./ui/AutokeyKeyArea";
import { KeyStreamPicture } from "./ui/KeyStreamPicture";
import { PrimerClimbPanel } from "./ui/breaks/PrimerClimbPanel";
import { ProbableWordPanel } from "./ui/breaks/ProbableWordPanel";
import { PerChainPanel } from "./ui/breaks/PerChainPanel";
import { applyAutokeyPayload, buildAutokeyPayload } from "./share";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
import { CopyLink } from "../../share/CopyLink";
import { COPY_LINK_COPY, fillCopy } from "../../share/copyLinkCopy";
import { PlayerStepBridge } from "../../share/PlayerStepBridge";
import { readLink, sectionInHash } from "../../share/readLink";
import { resolveStep } from "../../share/resolveStep";
import { useAddressLink } from "../../share/useAddressLink";
import {
  readShareParam,
  SHARE_PARAM,
  useFragmentState,
  writeFragmentParams,
} from "../../share/useFragmentState";
import "../../ui/algorithm/sections.css";
import "./page.css";

// The Autokey page. The frame is the affine frame: input panel with the primer field in its slot, section
// navigation, then the four sections in order (Overview, How it works, What it leaks, How it breaks). The
// route draws the header and the page body, so this page draws neither. The page is safe to render in Node
// at build time, so nothing here touches window or a Worker during render.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

// The key stream picture draws the three rows, so the player draws no tape window (as the rail fence page does).
const NO_TAPES: readonly string[] = [];
const OUTPUT_PANE_ID = "out";
const EXAMPLE_OPTIONS = AUTOKEY_EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(AUTOKEY_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;
// The longest text a link carries. It matches the other pages' link limit.
const AUTOKEY_SHARE_TEXT_LIMIT = 2000;

const ENTRY: CatalogueEntry = autokeyEntry();
const ASOF = ENTRY.asOf;

const PRIMER_EMPTY_COPY =
  "Enter a primer to encrypt. The primer is the start of the key.";
const PRIMER_ERROR_COPY =
  "Enter 1 to 12 letters. Digits and symbols are not part of a primer.";
const PRIMER_HELPER_COPY =
  "1 to 12 letters. After the primer, the plaintext becomes the key.";
const KEY_CASES_MATH =
  "K_i = \\begin{cases} \\text{primer}_i & i \\le k \\\\ P_{i-k} & i > k \\end{cases}";
const PRACTICE_SOURCE_LINE =
  "Pride and Prejudice, chapter 59, Project Gutenberg eBook 1342. The primer is not shown.";
const OWN_CIPHERTEXT_NOTE =
  "Your ciphertext was made with the primer shown in the key area above. That is expected, so this break uses a primer you can see. Use Practice ciphertext to break a text whose primer is hidden.";
const BREAK_INTRO =
  "These attacks work on Autokey, with their limits stated. Each one searches the primer, not the whole key.";
const GIVE_UP_LABEL = "Give up and show the practice key";
const GIVE_UP_TITLE = "Show the practice key?";
const GIVE_UP_BODY =
  "This ends your try at this break. The practice key will be shown. You can run the break again afterwards.";
const GIVE_UP_CONFIRM = "Show the key";
const GIVE_UP_CANCEL = "Keep trying";

function autokeyEntry(): CatalogueEntry {
  const entry = findEntry("autokey");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for autokey");
  }
  return entry;
}

// The source line under the text field. It names the book and the public-domain note, and no primer.
function sourceLine(example: AutokeyExample): string {
  const { source } = example;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

// The message under the primer field, or null when the primer is valid. The last valid primer keeps the
// output, so this message never changes the picture.
function primerMessage(raw: string): string | null {
  const check = checkPrimer(raw);
  if (check.ok) return null;
  return check.reason === "empty" ? PRIMER_EMPTY_COPY : PRIMER_ERROR_COPY;
}

// The trace for the mode: the encrypt trace makes the output from the plaintext, and the decrypt trace
// recovers the plaintext from the ciphertext. Both take a valid primer, so neither throws here.
function traceFor(mode: InputMode, text: string, primer: string): Trace {
  return mode === "decrypt"
    ? buildAutokeyDecryptTrace({ text, primer })
    : buildAutokeyTrace({ text, primer });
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

// The step id prefix of this page's trace: "enc" or "dec" (trace.ts and decrypt-trace.ts).
function defaultStepId(mode: InputMode): string {
  return mode === "decrypt" ? "dec/start" : "enc/start";
}

// The section in view, for a link: the last section whose top has reached the margin. Read from the
// layout only when Copy link is rendered or pressed, never during server rendering.
function sectionInView(): string | null {
  if (typeof document === "undefined") return null;
  let current: string | null = null;
  for (const id of SECTION_IDS) {
    const element = document.getElementById(id);
    if (
      element !== null &&
      element.getBoundingClientRect().top <= SECTION_IN_VIEW_PX
    ) {
      current = id;
    }
  }
  return current;
}

// The section a link scrolls to. The first section is the top of the page, so it is not scrolled to.
function scrollTargetOf(...candidates: (string | null)[]): string | null {
  for (const id of candidates) {
    if (id !== null && id !== SECTION_IDS[0] && HASH_IDS.includes(id)) {
      return id;
    }
  }
  return null;
}

// The ciphertext for the text in the mode: the output made from the plaintext in Encrypt mode, and the
// typed text in Decrypt mode. The primer is always a valid one here.
function ciphertextFor(mode: InputMode, text: string, primer: string): string {
  return mode === "decrypt" ? text : autokeyEncrypt(lettersOf(text), primer);
}

export default function AutokeyPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(AUTOKEY_EXAMPLE.plaintext);
  // The primer as typed, and the last valid primer, which is the one the output is made with.
  const [primerRaw, setPrimerRaw] = useState(AUTOKEY_EXAMPLE.primer);
  const [primer, setPrimer] = useState(AUTOKEY_EXAMPLE.primer);
  const [exampleId, setExampleId] = useState(AUTOKEY_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // Changing the example, the mode or the text remounts the player, so it starts again at step 0.
  const [playerNonce, setPlayerNonce] = useState(0);
  // The ciphertext the break reads. The practice ciphertext is the default on load.
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");
  // The practice primer is shown only after a confirmed give-up. Any change clears it.
  const [revealed, setRevealed] = useState(false);
  const [giveUpOpen, setGiveUpOpen] = useState(false);
  // Share link. The fragment is read after mount, and a restored link replaces the input once.
  const { ready, setValue: setFragment } = useFragmentState();
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [jumpTo, setJumpTo] = useState<number | null>(null);
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  const [addressHandled, setAddressHandled] = useState(false);
  // The step the player is on, kept for Copy link without re-rendering the page on each step.
  const stepRef = useRef("");
  // The step a restored link names, and whether the address still carries a link.
  const linkStepRef = useRef<string | null>(null);
  const linkInAddressRef = useRef(false);

  const example =
    AUTOKEY_EXAMPLES.find((item) => item.id === exampleId) ?? AUTOKEY_EXAMPLE;
  const differsFromExample =
    text !== example.plaintext ||
    primerRaw !== example.primer ||
    mode !== "encrypt";

  // The trace is derived from the inputs and never stored. It is always made with the last valid primer.
  const trace = useMemo(
    () => traceFor(mode, text, primer),
    [mode, text, primer],
  );
  const letterCounts = useMemo(() => {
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

  // The text the break reads. Practice reads the stored practice ciphertext. The input reads the learner's
  // own text: the output made with the primer in Encrypt mode, or the typed ciphertext in Decrypt mode. Only
  // the first 4,000 characters are analysed (the lab limit).
  const limited = useMemo(
    () => Array.from(text).slice(0, ANALYSIS_CHAR_LIMIT).join(""),
    [text],
  );
  const ownText = useMemo(
    () =>
      mode === "decrypt" ? limited : autokeyEncrypt(lettersOf(limited), primer),
    [mode, limited, primer],
  );
  const breakText =
    breakSource === "practice" ? AUTOKEY_PRACTICE.ciphertext : ownText;
  // The hidden primer goes to the check only while the break reads the practice ciphertext. It is never
  // rendered by the panel before a matching check.
  const practicePrimer =
    breakSource === "practice" ? AUTOKEY_PRACTICE.hiddenPrimer : null;
  // Changing the source, the mode, the text or the primer clears every check and result in the breaks.
  const breakKey = [breakSource, mode, primer, text].join("|");

  // The whole ciphertext for Open in the lab. The lab takes the text only, not the primer.
  const labCiphertext = useMemo(
    () => (text === "" ? "" : ciphertextFor(mode, text, primer)),
    [mode, text, primer],
  );

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the
  // example and says why. A link that arrives after the page has loaded replaces the learner's edits.
  // The break always returns to the practice ciphertext, because the break state is never in a link.
  const resetToExample = () => {
    setMode("encrypt");
    setText(AUTOKEY_EXAMPLE.plaintext);
    setPrimerRaw(AUTOKEY_EXAMPLE.primer);
    setPrimer(AUTOKEY_EXAMPLE.primer);
    setExampleId(AUTOKEY_EXAMPLE.id);
    setBreakSource("practice");
    setRevealed(false);
    setJumpTo(null);
    setPlayerNonce((nonce) => nonce + 1);
  };

  const applyAddress = (fromNavigation: boolean) => {
    const read = readLink(readShareParam(window.location.hash));
    linkInAddressRef.current = read.kind !== "none";
    const addressSection = sectionInHash(window.location.hash, HASH_IDS);
    linkStepRef.current = null;
    if (read.kind === "none") {
      const target = scrollTargetOf(addressSection);
      if (target !== null) setScrollTo(target);
      return;
    }
    if (read.kind === "bad") {
      if (fromNavigation) resetToExample();
      setBanner(bannerOf(read.reason));
      return;
    }
    const applied = applyAutokeyPayload(read.payload);
    if (!applied.ok) {
      if (fromNavigation) resetToExample();
      if (applied.reason === "wrong-cipher") {
        const target = CIPHER_PAGES[read.payload.a];
        const href = `${target.route}#${writeFragmentParams(new Map([[SHARE_PARAM, read.fragment]]))}`;
        setBanner(bannerOf("wrong-cipher", { page: target.name, href }));
      } else {
        setBanner(bannerOf("cannot-read"));
      }
      return;
    }
    const { state } = applied;
    const lookup = resolveStep(
      traceFor(state.mode, state.text, state.primer),
      state.stepId,
    );
    setMode(state.mode);
    setText(state.text);
    setPrimerRaw(state.primer);
    setPrimer(state.primer);
    setBreakSource("practice");
    setRevealed(false);
    setPlayerNonce((nonce) => nonce + 1);
    setJumpTo(lookup === null ? null : lookup.index);
    stepRef.current = lookup === null ? defaultStepId(state.mode) : lookup.id;
    linkStepRef.current = lookup === null ? null : lookup.id;
    if (lookup === null || lookup.exact) {
      setBanner(null);
      const target = scrollTargetOf(state.sectionId, addressSection);
      if (target !== null) setScrollTo(target);
    } else {
      setBanner(bannerOf("step-not-found"));
    }
  };
  // Reads the address on load, on hashchange and on router navigation. The page's own dropLink writes are
  // excluded through noteOwnWrite, so dropping s1 never restores anything.
  const { noteOwnWrite } = useAddressLink(ready, (fromNavigation) => {
    applyAddress(fromNavigation);
    setAddressHandled(true);
  });

  // The learner has changed what the page shows. A link in the address no longer describes it, so the
  // address drops s1 and a reload shows the page as it is now.
  const dropLink = useCallback(() => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }, [setFragment, noteOwnWrite]);

  // A change to the text, the primer, the mode or the example also clears the banner for a link, and it
  // clears the reveal and every check and result in the breaks (through the break key).
  function learnerChanged() {
    dropLink();
    setBanner(null);
    setRevealed(false);
  }

  function changeText(next: string) {
    learnerChanged();
    setText(next);
  }

  function changePrimer(raw: string) {
    learnerChanged();
    setPrimerRaw(raw);
    const check = checkPrimer(raw);
    if (check.ok) setPrimer(check.primer);
  }

  function changeMode(next: InputMode) {
    if (next === mode) return;
    learnerChanged();
    setMode(next);
  }

  function changeBreakSource(next: BreakSourceValue) {
    if (next === breakSource) return;
    setRevealed(false);
    setBreakSource(next);
  }

  // The player reports each step. A step other than the one a link named is a change the learner made.
  const onStep = useCallback(
    (stepId: string) => {
      stepRef.current = stepId;
      if (linkStepRef.current !== null && stepId !== linkStepRef.current) {
        dropLink();
      }
    },
    [dropLink],
  );
  const onJumped = useCallback(() => setJumpTo(null), []);

  // Scrolls to a section or attack anchor a link named, in code, once.
  useEffect(() => {
    if (scrollTo === null) return;
    setScrollTo(null);
    document.getElementById(scrollTo)?.scrollIntoView({ block: "start" });
  }, [scrollTo]);

  // The payload for Copy link. The section comes from the layout at the time it is read. The break state is
  // not part of the payload, so a check, a reveal and a result never reach the link.
  const buildShare = () =>
    buildAutokeyPayload({
      mode,
      stepId: stepRef.current || defaultStepId(mode),
      ciphertext: ciphertextFor(mode, text, primer),
      primer,
      sectionId: sectionInView(),
    });
  const shareTooLong = text.length > AUTOKEY_SHARE_TEXT_LIMIT;
  const shareBlockedReason = shareTooLong
    ? fillCopy(COPY_LINK_COPY.overShareLimit, {
        limit: AUTOKEY_SHARE_TEXT_LIMIT,
      })
    : COPY_LINK_COPY.blocked;

  const loadExample = (next: AutokeyExample) => {
    learnerChanged();
    setExampleId(next.id);
    setText(next.plaintext);
    setPrimerRaw(next.primer);
    setPrimer(next.primer);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
  };

  const analysedLetters = Array.from(text)
    .slice(0, PLAYER_CHAR_LIMIT)
    .filter((ch) => /[A-Za-z]/.test(ch)).length;

  return (
    <div className="autokey-page">
      <InputPanel
        mode={mode}
        onModeChange={changeMode}
        text={text}
        onTextChange={changeText}
        keyRaw=""
        onKeyChange={() => {}}
        keyMessage={null}
        keyLetterCount={0}
        analysedLetters={analysedLetters}
        limitMessage={limitMessage}
        examples={EXAMPLE_OPTIONS}
        selectedExampleId={exampleId}
        exampleSourceNote={sourceLine(example)}
        onSelectExample={(id) => {
          const next = AUTOKEY_EXAMPLES.find((item) => item.id === id);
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
          <AutokeyKeyArea
            value={primerRaw}
            onChange={changePrimer}
            message={primerMessage(primerRaw)}
            helper={PRIMER_HELPER_COPY}
          />
        }
        actions={
          <>
            <OpenInLab
              ciphertext={labCiphertext}
              page="Autokey cipher"
              unavailableReason={OPEN_IN_LAB_COPY.noText}
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!addressHandled}
              blockedReason={shareBlockedReason}
              blockedTooLong={shareTooLong}
            />
          </>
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
          {AUTOKEY_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>
            <Tex math={AUTOKEY_MANIFEST.facts.formulaGeneral} displayMode />
            <Tex math={KEY_CASES_MATH} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{AUTOKEY_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{AUTOKEY_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{AUTOKEY_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{AUTOKEY_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={AUTOKEY_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{AUTOKEY_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {AUTOKEY_MANIFEST.notes.map((note) => (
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
        {banner === null ? null : (
          <BadLinkBanner
            key={banner.serial}
            kind={banner.kind}
            target={banner.target}
          />
        )}
        <Player
          key={playerNonce}
          trace={trace}
          listing={autokeyLines()}
          modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
          keyLength={null}
          tapePaneIds={NO_TAPES}
          outputPaneId={OUTPUT_PANE_ID}
          lineSize={16}
          header={(_step, index, lastIndex) => [
            `${mode === "encrypt" ? "Encrypt" : "Decrypt"}, step ${index} of ${lastIndex}`,
            `Letter ${letterCounts[index] ?? 0} of ${totalLetters} in the listing`,
          ]}
          renderViews={(step) => (
            <>
              <PlayerStepBridge
                step={step}
                jumpTo={jumpTo}
                onJumped={onJumped}
                onStep={onStep}
              />
              <KeyStreamPicture step={step} mode={mode} primer={primer} />
            </>
          )}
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
        <AutokeyLeak />
      </section>

      <section
        id="how-it-breaks"
        className="page-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
        <p className="autokey-page__lead">{BREAK_INTRO}</p>
        <AttackMap rows={AUTOKEY_ATTACK_MAP} />
        <BreakSource
          value={breakSource}
          text={breakText}
          onChange={changeBreakSource}
        />
        {breakSource === "practice" && (
          <p className="autokey-break-source">{PRACTICE_SOURCE_LINE}</p>
        )}
        {breakSource === "input" && mode === "encrypt" && (
          <p className="autokey-break-source">{OWN_CIPHERTEXT_NOTE}</p>
        )}
        <div key={breakKey} className="autokey-breaks">
          <PrimerClimbPanel
            ciphertext={breakText}
            practicePrimer={practicePrimer}
          />
          <ProbableWordPanel ciphertext={breakText} />
          <PerChainPanel ciphertext={breakText} />
        </div>
        {breakSource === "practice" && (
          <div className="autokey-giveup">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setGiveUpOpen(true)}
              disabled={revealed}
            >
              {GIVE_UP_LABEL}
            </button>
            {revealed && (
              <output className="autokey-giveup__line">
                {`The practice primer is ${AUTOKEY_PRACTICE.hiddenPrimer}.`}
              </output>
            )}
          </div>
        )}
        <ReplaceDialog
          open={giveUpOpen}
          title={GIVE_UP_TITLE}
          body={GIVE_UP_BODY}
          confirmLabel={GIVE_UP_CONFIRM}
          cancelLabel={GIVE_UP_CANCEL}
          onConfirm={() => {
            setRevealed(true);
            setGiveUpOpen(false);
          }}
          onCancel={() => setGiveUpOpen(false)}
        />
      </section>
    </div>
  );
}
