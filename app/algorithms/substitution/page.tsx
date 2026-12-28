import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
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
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { Player } from "../../ui/player/Player";
import { LetterBars } from "../../ui/analysis/LetterBars";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import type { Step } from "../../trace/types";
import { MappingPicture } from "../affine/ui/MappingPicture";
import {
  AttackMap,
  attackMapAnchorIds,
  DemoAnchor,
} from "../../ui/attacks/AttackMap";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { CopyLink } from "../../share/CopyLink";
import { COPY_LINK_COPY, fillCopy } from "../../share/copyLinkCopy";
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
import { PlayerStepBridge } from "../../share/PlayerStepBridge";
import { readLink, sectionInHash } from "../../share/readLink";
import { resolveStep } from "../../share/resolveStep";
import type { SharePayloadV1 } from "../../share/codec";
import { useAddressLink } from "../../share/useAddressLink";
import {
  readShareParam,
  SHARE_PARAM,
  useFragmentState,
  writeFragmentParams,
} from "../../share/useFragmentState";
import {
  applySubstitutionPayload,
  buildSubstitutionPayload,
  SUBSTITUTION_SHARE_TEXT_LIMIT,
} from "./share";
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
import { SubstitutionReplay } from "./ui/SubstitutionReplay";
import { ResultsPanel } from "./ui/ResultsPanel";
import { SearchRunner } from "./ui/SearchRunner";
import { SUBSTITUTION_ATTACK_MAP } from "./attack-map";
import { useSearchRun } from "./ui/useSearchRun";
import { SUBSTITUTION_MANIFEST } from "./manifest";
import { buildSubstitutionTrace } from "./trace";
import {
  SubstitutionKeyArea,
  substitutionKeyErrorText,
} from "./ui/SubstitutionKeyArea";
import "../../ui/algorithm/sections.css";
import { withPowers } from "../../ui/withPowers";
import "./page.css";

// The simple substitution page: input panel with the 26 letter key, section navigation, then the four sections
// in order (Overview, How it works, What it leaks, How it breaks). The route draws the header and the page
// body around it, so this page draws neither (see app/routes/cipher.tsx). The page is safe to render in Node
// at build time, so nothing here touches window, localStorage or a Worker during render.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const LETTERS: readonly string[] = Array.from({ length: 26 }, (_, i) =>
  String.fromCharCode(65 + i),
);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor (UI spec,
// Anchors). The section navigation still uses SECTIONS only.
const HASH_IDS: readonly string[] = [
  ...SECTIONS.map((section) => section.id),
  ...attackMapAnchorIds(SUBSTITUTION_ATTACK_MAP),
];
const ATTACK_MAP_NOTE =
  "Brute force over every key is not listed. Trying 26 factorial keys one by one is not feasible. The search below does not need to: it follows the language score instead.";
const MAPPING_CAPTION = "Each plaintext letter joins its cipher letter.";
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
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// Px from the top of the viewport at which a section counts as the one in view. It is the section
// navigation's margin with room to spare, so the section the learner is reading is the one copied.
const SECTION_IN_VIEW_PX = 160;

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

// The step id prefix of this page's trace: "enc" or "dec" (trace.ts).
function defaultStepId(mode: InputMode): string {
  return mode === "decrypt" ? "dec/start" : "enc/start";
}

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: SubstitutionExample): string {
  if (example.sourceCopy !== undefined) return example.sourceCopy;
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

// The plaintext letter index, 0 to 25, that the player's current step works on, or null for a step that is not a
// letter (a pass-through step, or the start). In encrypt the plaintext is the input letter. In decrypt it is the
// output letter, because the output holds the plaintext.
function plainIndexOf(step: Step, mode: InputMode): number | null {
  const read = step.marks.find(
    (mark) => mark.mark === "read" && mark.ref.pane === "in",
  );
  if (read === undefined || typeof read.ref.cell !== "number") return null;
  const pane = step.panes.find(
    (item) => item.id === (mode === "encrypt" ? "in" : "out"),
  );
  if (pane === undefined || pane.kind !== "tape") return null;
  const value = pane.cells[read.ref.cell];
  if (typeof value !== "string" || value.length !== 1) return null;
  const code = value.charCodeAt(0);
  if (code >= 65 && code <= 90) return code - 65;
  if (code >= 97 && code <= 122) return code - 97;
  return null;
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
  // Share link. The fragment is read after mount, and a restored link replaces the input once.
  const { ready, setValue: setFragment } = useFragmentState();
  const [banner, setBanner] = useState<BannerState | null>(null);
  // The step a restored link moves the player to, until the player has moved.
  const [jumpTo, setJumpTo] = useState<number | null>(null);
  // The section a link names, scrolled to once the restored page is shown.
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  const [addressHandled, setAddressHandled] = useState(false);
  // The step the player is on, kept for Copy link without re-rendering the page on each step.
  const stepRef = useRef("");
  // The step a restored link names, and whether the address still carries a link.
  const linkStepRef = useRef<string | null>(null);
  const linkInAddressRef = useRef(false);

  const example =
    EXAMPLES.find((item) => item.id === exampleId) ?? SUBSTITUTION_EXAMPLE;
  const check = useMemo(() => validateKey(keyRaw), [keyRaw]);
  const keyMessage = check.valid ? null : substitutionKeyErrorText(check);
  // The inverse of the last valid key. The results and the inverse key row always use it.
  const inverse = useMemo(() => inverseKey(validKey), [validKey]);
  // The mapping picture and the mapping text follow the last valid key, as the output does.
  const keyTargets = useMemo(
    () => Array.from(validKey, (ch) => ch.charCodeAt(0) - 65),
    [validKey],
  );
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
  // The page returns to its example. Used when a link that cannot be used arrives after the page has loaded.
  const resetToExample = () => {
    setMode("encrypt");
    setText(SUBSTITUTION_EXAMPLE.plaintext);
    setKeyRaw(SUBSTITUTION_EXAMPLE.key);
    setValidKey(SUBSTITUTION_EXAMPLE.key);
    setExampleId(SUBSTITUTION_EXAMPLE.id);
    setBreakSource("practice");
    setBoardState(emptyHandBoard());
    setBoardNonce((nonce) => nonce + 1);
    clearSearch();
    setJumpTo(null);
    setPlayerNonce((nonce) => nonce + 1);
  };

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the
  // example and says why. A link that arrives after the page has loaded replaces the learner's edits.
  // The break always returns to the practice ciphertext, and the hand board starts empty, because the
  // break state is never in a link and a filled board would give the answer away.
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
    const applied = applySubstitutionPayload(read.payload);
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
      buildSubstitutionTrace({
        mode: state.mode,
        text: state.text,
        key: state.key,
      }),
      state.stepId,
    );
    setMode(state.mode);
    setText(state.text);
    setKeyRaw(state.key);
    setValidKey(state.key);
    setBreakSource("practice");
    setBoardState(emptyHandBoard());
    setBoardNonce((nonce) => nonce + 1);
    clearSearch();
    setPlayerNonce((nonce) => nonce + 1);
    setJumpTo(lookup.index);
    stepRef.current = lookup.id;
    linkStepRef.current = lookup.id;
    if (lookup.exact) {
      setBanner(null);
      const target = scrollTargetOf(state.sectionId, addressSection);
      if (target !== null) setScrollTo(target);
    } else {
      setBanner(bannerOf("step-not-found"));
    }
  };
  // Reads the address on load, on hashchange and on router navigation. The page's own dropLink writes are
  // excluded through noteOwnWrite, so dropping s1 never restores anything. Copy link waits until this page
  // has handled the address, so a copy never takes the example's link before a shared link is restored.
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

  // A change to the text, the key or the mode also clears the banner for a link.
  function learnerChanged() {
    dropLink();
    setBanner(null);
  }

  function changeText(next: string) {
    learnerChanged();
    setText(next);
  }

  function changeMode(next: InputMode) {
    if (next === mode) return;
    learnerChanged();
    setMode(next);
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

  // Scrolls to a section or attack anchor a link named, in code, once. The section buttons never write the address.
  useEffect(() => {
    if (scrollTo === null) return;
    setScrollTo(null);
    document.getElementById(scrollTo)?.scrollIntoView({ block: "start" });
  }, [scrollTo]);

  // The payload for Copy link. The section comes from the layout at the time it is read. The break state is
  // not part of the payload, so a guess, a lock, a search result, a check and a reveal never reach the link.
  // A key that is not a rearrangement of A to Z has no payload, so the button stays disabled with the reason.
  const keyValid = check.valid;
  const buildShare = (): SharePayloadV1 | null =>
    keyValid
      ? buildSubstitutionPayload({
          mode,
          stepId: stepRef.current || defaultStepId(mode),
          text,
          key: validKey,
          sectionId: sectionInView(),
        })
      : null;
  const shareBlockedReason =
    text.length > SUBSTITUTION_SHARE_TEXT_LIMIT
      ? fillCopy(COPY_LINK_COPY.overShareLimit, {
          limit: SUBSTITUTION_SHARE_TEXT_LIMIT,
        })
      : COPY_LINK_COPY.blocked;
  // The whole ciphertext for Open in the lab: the output made with the key in the key area in Encrypt mode,
  // and the typed text in Decrypt mode, which needs no key. An invalid key makes no ciphertext in Encrypt mode.
  const labCiphertext = useMemo(() => {
    if (mode === "decrypt") return text;
    return keyValid ? encryptSubstitution(text, validKey) : null;
  }, [mode, text, keyValid, validKey]);
  // The learner's own output is made with validKey, so the results mark the candidate that equals it. The
  // practice source has a hidden key, which the results check and reveal only on the learner's request.
  const keyUsed =
    mode === "encrypt" && breakSource === "input" ? validKey : null;
  const practiceKey = breakSource === "practice" ? PRACTICE_KEY : null;
  const characterCount = Array.from(text).length;
  const analysedCount = asciiLetters(
    Array.from(text).slice(0, PLAYER_CHAR_LIMIT).join(""),
  ).length;
  const limitMessage =
    characterCount > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} characters are shown in the step player.`
      : null;

  // The key area and the search results ("Use this key") both change the key, so both drop the link.
  const onKeyChange = (raw: string) => {
    learnerChanged();
    setKeyRaw(raw);
    const next = validateKey(raw);
    if (next.valid) {
      setValidKey(next.key);
    }
  };

  const loadExample = (next: SubstitutionExample) => {
    learnerChanged();
    setExampleId(next.id);
    setText(next.plaintext);
    setKeyRaw(next.key);
    setValidKey(next.key);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
    setBoardState(emptyHandBoard());
    setBoardNonce((nonce) => nonce + 1);
    clearSearch();
    if (next.breakSource !== undefined) {
      setBreakSource(next.breakSource);
    }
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
      // The key the learner used is scored by the worker for the comparison, so the run carries it.
      ...(keyUsed === null ? {} : { compareKey: keyUsed }),
    });
  };

  return (
    <>
      <div className="substitution-page">
        <InputPanel
          mode={mode}
          onModeChange={changeMode}
          text={text}
          onTextChange={changeText}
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
          actions={
            <>
              <OpenInLab
                ciphertext={labCiphertext}
                page={CIPHER_PAGES.subst.name}
                unavailableReason={OPEN_IN_LAB_COPY.noKey}
              />
              <CopyLink
                buildPayload={buildShare}
                pending={!addressHandled}
                blockedReason={shareBlockedReason}
                blockedTooLong={text.length > SUBSTITUTION_SHARE_TEXT_LIMIT}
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
            {withPowers(SUBSTITUTION_MANIFEST.summary.join(" "))}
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
            <dd>{withPowers(SUBSTITUTION_MANIFEST.facts.keyRule)}</dd>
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
          {banner === null ? null : (
            <BadLinkBanner
              key={banner.serial}
              kind={banner.kind}
              target={banner.target}
            />
          )}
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
            renderViews={(step) => (
              <>
                <PlayerStepBridge
                  step={step}
                  jumpTo={jumpTo}
                  onJumped={onJumped}
                  onStep={onStep}
                />
                <MappingPicture
                  targets={keyTargets}
                  current={plainIndexOf(step, mode)}
                  summary="The mapping for the key in the input panel. Each plaintext letter joins its cipher letter. Mapping as text lists every pair."
                  caption={<p className="label-muted">{MAPPING_CAPTION}</p>}
                />
              </>
            )}
          />
          <Collapsible.Root className="note substitution-mapping-text">
            <Collapsible.Trigger className="note__trigger">
              Mapping as text
            </Collapsible.Trigger>
            <Collapsible.Panel className="note__body" keepMounted>
              <ul className="substitution-mapping-text__list mono">
                {Array.from(validKey, (cipher, index) => (
                  <li key={LETTERS[index]}>
                    {`${LETTERS[index] ?? ""} goes to ${cipher}.`}
                  </li>
                ))}
              </ul>
            </Collapsible.Panel>
          </Collapsible.Root>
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
              <h3 className="leak-part__heading">
                Plaintext letter frequencies
              </h3>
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
              <h3 className="leak-part__heading">
                Ciphertext letter frequencies, same text
              </h3>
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
          <AttackMap rows={SUBSTITUTION_ATTACK_MAP} />
          <p className="label-muted">{ATTACK_MAP_NOTE}</p>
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
              Your ciphertext was made with the key shown in the key area above.
              That is expected, so this break uses a key you can see. Use
              Practice ciphertext to break a text whose key is hidden.
            </p>
          ) : null}
          <h3 className="leak-part__heading">Break it by hand</h3>
          <p>
            Pick a guess for each ciphertext letter. Use the counts and the
            English order as hints. Locked guesses stay when you run the search.
          </p>
          <DemoAnchor rowIds={["frequency"]}>
            <HandBoard
              key={`${playerNonce}-${boardNonce}`}
              ciphertext={breakText}
              state={boardState}
              onStateChange={setBoardState}
              practiceKey={practiceKey}
            />
          </DemoAnchor>
          <DemoAnchor rowIds={["language-score-search"]}>
            <>
              <SearchRunner
                run={search.run}
                letterCount={breakLetters}
                onRun={startSearch}
                onStop={search.stop}
              />
              <ResultsPanel
                key={`${breakSource}:${breakText}`}
                run={search.run}
                breakText={breakText}
                letterCount={breakLetters}
                keyUsed={keyUsed}
                practiceKey={practiceKey}
                onUseKey={onKeyChange}
              />
              {/* The replay follows the results above: it goes when the run is cleared. Its key restarts it from
                  swap 0 for each run. */}
              <SubstitutionReplay key={search.run.jobId} run={search.run} />
            </>
          </DemoAnchor>
        </section>
      </div>
    </>
  );
}
