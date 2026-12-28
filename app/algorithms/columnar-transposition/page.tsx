// The columnar transposition page. The frame is the Caesar and affine frame: the input panel with the keyword field in
// its key slot, the section navigation, then four sections in order (Overview, How it works, What it leaks, How it
// breaks). The route draws the algorithm header and the page body, so this page draws neither. Nothing here touches
// window, a Worker or the table during render: the table loads in an effect.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import type { ScoreFn } from "../../engine/substitution-search";
import {
  columnarEncrypt,
  columnarOrderFromKeyword,
} from "../../engine/columnar";
import { ANALYSIS_CHAR_LIMIT, PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { lettersOf } from "../../engine/vigenere";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel } from "../../ui/input/InputPanel";
import { ReplaceDialog } from "../../ui/input/ReplaceDialog";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { AttackMap, attackMapAnchorIds } from "../../ui/attacks/AttackMap";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { CopyLink } from "../../share/CopyLink";
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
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
import {
  COLUMNAR_EXAMPLE,
  COLUMNAR_EXAMPLES,
  COLUMNAR_TOO_SHORT_EXAMPLE,
  type ColumnarExample,
} from "./examples";
import { COLUMNAR_LISTING } from "./listing";
import { COLUMNAR_MANIFEST } from "./manifest";
import { buildColumnarTrace } from "./trace";
import { COLUMNAR_ATTACK_MAP } from "./attack-map";
import { COLUMNAR_PRACTICE, COLUMNAR_PRACTICE_KEYWORD } from "./practice";
import {
  applyColumnarPayload,
  buildColumnarPayload,
  COLUMNAR_SHARE_TEXT_LIMIT,
} from "./share";
import { ColumnLeak } from "./leak/ColumnLeak";
import { ColumnBoard } from "./ui/ColumnBoard";
import { ColumnSearchPanel } from "./ui/breaks/ColumnSearchPanel";
import { ColumnarKeyArea, type KeywordProblem } from "./ui/ColumnarKeyArea";
import { loadColumnarScore } from "./ui/quadgramTable";
import type { Step } from "../../trace/types";
import type { InputMode } from "../../ui/input/InputPanel";

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(COLUMNAR_ATTACK_MAP),
];
const SECTION_IN_VIEW_PX = 160;
const DEFAULT_STEP = "enc/start";
const EXAMPLES: readonly ColumnarExample[] = [
  ...COLUMNAR_EXAMPLES,
  COLUMNAR_TOO_SHORT_EXAMPLE,
];
const EXAMPLE_OPTIONS = EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));
function columnarEntry(): CatalogueEntry {
  const entry = findEntry("columnar-transposition");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for columnar-transposition");
  }
  return entry;
}
const ENTRY: CatalogueEntry = columnarEntry();
const FACTS = COLUMNAR_MANIFEST.facts;
const INTRO_BREAK =
  "Move the columns by hand, then search. The search tries each width, and for each width it tries column orders by hill climbing on quadgram or letter pair scores. The search can miss the order when the message is short or the width is not among the ones tried.";
const GIVE_UP_LABEL = "Give up and show the practice key";
const GIVE_UP_DIALOG = {
  title: "Show the practice key?",
  body: "The key will be shown, so this text is no longer a puzzle.",
  confirm: "Show the key",
  cancel: "Keep trying",
};
// The player shows the first 400 letters and the search reads the first 4,000 letters. Both limits count letters,
// because the trace and the analysis cut letters, not characters (B-06, B-11).
const PLAYER_LIMIT_NOTE = `Only the first ${PLAYER_CHAR_LIMIT} letters are shown in the step player.`;
const ANALYSIS_LIMIT_NOTE = `Only the first ${ANALYSIS_CHAR_LIMIT} letters are analysed.`;

// The problem with a keyword as typed. An empty keyword and an invalid one have their own sentences.
export function keywordProblemOf(raw: string): KeywordProblem {
  if (raw.length === 0) return "empty";
  try {
    columnarOrderFromKeyword(raw);
    return null;
  } catch {
    return "invalid";
  }
}

// The section in view for a link: the last section whose top has reached the margin. Read from the layout only
// when a link is copied, never during server rendering.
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

// The source line under the example. It is a sentence, and it names no key.
function exampleSourceLine(example: ColumnarExample): string {
  return example.sourceNote;
}

export default function ColumnarPage() {
  const idBase = useId();
  const keywordId = `${idBase}-keyword`;
  const [text, setText] = useState(COLUMNAR_EXAMPLE.plaintext);
  // The keyword as typed, and the last keyword that is valid. The page encrypts with the valid one, so an invalid
  // keyword keeps the last valid output on screen.
  const [keywordRaw, setKeywordRaw] = useState(COLUMNAR_EXAMPLE.keyword);
  const [keyword, setKeyword] = useState(COLUMNAR_EXAMPLE.keyword);
  const [exampleId, setExampleId] = useState(COLUMNAR_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // A new example or a reset remounts the player, so it starts again at step 0.
  const [playerNonce, setPlayerNonce] = useState(0);
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");
  const [givenUp, setGivenUp] = useState(false);
  const [giveUpOpen, setGiveUpOpen] = useState(false);
  const [scoreFn, setScoreFn] = useState<ScoreFn | null>(null);
  const [jumpTo, setJumpTo] = useState<number | null>(null);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const [addressHandled, setAddressHandled] = useState(false);
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  const { ready, setValue: setFragment } = useFragmentState();
  // The step the player is on, kept for Copy link without re-rendering on every step.
  const stepRef = useRef(DEFAULT_STEP);
  const linkStepRef = useRef<string | null>(null);
  const linkInAddressRef = useRef(false);

  const example =
    EXAMPLES.find((item) => item.id === exampleId) ?? COLUMNAR_EXAMPLE;
  const problem = keywordProblemOf(keywordRaw);
  const differsFromExample =
    text !== example.plaintext || keywordRaw !== example.keyword;

  const trace = useMemo(
    () => buildColumnarTrace(text, keyword),
    [text, keyword],
  );
  const output = useMemo(
    () => columnarEncrypt(lettersOf(text), keyword),
    [text, keyword],
  );
  const letters = lettersOf(text);
  const letterCount = letters.length;
  // The analysed letters are the first ANALYSIS_CHAR_LIMIT letters of the text. The break, the hand board and the
  // search all read this one text, and the count under the input shows its length.
  const analysedLetters = Math.min(letterCount, ANALYSIS_CHAR_LIMIT);
  const analysedOutput = useMemo(
    () => columnarEncrypt(letters.slice(0, ANALYSIS_CHAR_LIMIT), keyword),
    [letters, keyword],
  );
  const limitMessage =
    letterCount > ANALYSIS_CHAR_LIMIT
      ? `${ANALYSIS_LIMIT_NOTE} ${PLAYER_LIMIT_NOTE}`
      : letterCount > PLAYER_CHAR_LIMIT
        ? PLAYER_LIMIT_NOTE
        : null;
  const breakCiphertext =
    breakSource === "practice" ? COLUMNAR_PRACTICE.ciphertext : analysedOutput;

  // The quadgram table loads once, after the page is shown. Until it loads, the hand board has no score line.
  useEffect(() => {
    let cancelled = false;
    loadColumnarScore()
      .then((score) => {
        if (!cancelled) setScoreFn(() => score);
      })
      .catch(() => {
        // The board works without a score. A failed table is retried on the next page load.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (scrollTo === null) return;
    document.getElementById(scrollTo)?.scrollIntoView();
    setScrollTo(null);
  }, [scrollTo]);

  // A learner's edit no longer describes a shared link, so the link is dropped from the address and a reload shows
  // the page as it is now.
  const { noteOwnWrite } = useAddressLink(ready, (fromNavigation) => {
    applyAddress(fromNavigation);
    setAddressHandled(true);
  });
  function dropLink(): void {
    setBanner(null);
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }

  function loadExample(next: ColumnarExample): void {
    setText(next.plaintext);
    setKeywordRaw(next.keyword);
    setKeyword(next.keyword);
    setExampleId(next.id);
    setBreakSource("practice");
    setGivenUp(false);
    setJumpTo(null);
    setPlayerNonce((nonce) => nonce + 1);
    dropLink();
  }

  function resetToExample(): void {
    loadExample(COLUMNAR_EXAMPLE);
  }

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the learner's
  // page and says why. The break always returns to the practice ciphertext, since the break state is never in a link.
  function applyAddress(fromNavigation: boolean): void {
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
    const applied = applyColumnarPayload(read.payload);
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
      buildColumnarTrace(state.text, state.keyword),
      state.stepId,
    );
    setText(state.text);
    setKeywordRaw(state.keyword);
    setKeyword(state.keyword);
    setBreakSource("practice");
    setGivenUp(false);
    setPlayerNonce((nonce) => nonce + 1);
    setJumpTo(lookup === null ? null : lookup.index);
    stepRef.current = lookup === null ? DEFAULT_STEP : lookup.id;
    linkStepRef.current = lookup === null ? null : lookup.id;
    if (lookup === null || lookup.exact) {
      setBanner(null);
      const target = scrollTargetOf(state.sectionId, addressSection);
      if (target !== null) setScrollTo(target);
    } else {
      setBanner(bannerOf("step-not-found"));
    }
  }

  function changeText(next: string): void {
    setText(next);
    dropLink();
  }

  function changeKeyword(next: string): void {
    setKeywordRaw(next);
    if (keywordProblemOf(next) === null) {
      setKeyword(next);
      dropLink();
    }
  }

  // The link is built only from a valid keyword. It carries the text, the keyword, the step and the section, and no
  // break state, so a shared link never contains the practice width or the column order.
  function buildShare() {
    if (problem !== null) return null;
    return buildColumnarPayload({
      stepId: stepRef.current,
      text,
      keyword,
      sectionId: sectionInView(),
    });
  }

  const pendingShare = !addressHandled;
  const blockedTooLong = text.length > COLUMNAR_SHARE_TEXT_LIMIT;
  const blockedReason = problem === null ? undefined : KEYWORD_BLOCK_REASON;

  return (
    <div className="columnar-page">
      <InputPanel
        mode={"encrypt" as InputMode}
        onModeChange={() => {}}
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
        exampleSourceNote={exampleSourceLine(example)}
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
        showDecrypt={false}
        keyArea={
          <ColumnarKeyArea
            id={keywordId}
            value={keywordRaw}
            onChange={changeKeyword}
            problem={problem}
          />
        }
        actions={
          <>
            <OpenInLab
              ciphertext={problem === null ? output : ""}
              page={CIPHER_PAGES.columnar.name}
              unavailableReason={
                problem === null ? undefined : OPEN_IN_LAB_COPY.noKey
              }
            />
            <CopyLink
              buildPayload={buildShare}
              pending={pendingShare}
              blockedReason={blockedReason}
              blockedTooLong={blockedTooLong}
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
          {COLUMNAR_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>{FACTS.formulaGeneral}</dd>
          <dt>Key</dt>
          <dd>{FACTS.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{FACTS.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{FACTS.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{FACTS.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge status={FACTS.securityStatus} asOf={ENTRY.asOf} />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{FACTS.quantum}</dd>
        </dl>
        {COLUMNAR_MANIFEST.notes.map((note) => (
          <Collapsible.Root key={note.title} className="note">
            <Collapsible.Trigger className="note__trigger">
              {note.title}
            </Collapsible.Trigger>
            <Collapsible.Panel className="note__body">
              <p>{note.body}</p>
            </Collapsible.Panel>
          </Collapsible.Root>
        ))}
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
        <p className="columnar-page__lead">
          Write the letters in rows of the keyword&apos;s length. Read the
          columns in the order of the keyword&apos;s letters.
        </p>
        <Player
          key={playerNonce}
          trace={trace}
          listing={COLUMNAR_LISTING}
          modeLabel="Encrypt"
          keyLength={null}
          tapePaneIds={[]}
          outputPaneId="out"
          renderViews={(step: Step) => (
            <>
              <PlayerStepBridge
                step={step}
                jumpTo={jumpTo}
                onJumped={() => setJumpTo(null)}
                onStep={(stepId) => {
                  stepRef.current = stepId;
                  linkStepRef.current = stepId;
                }}
              />
              <ColumnBoard
                mode="grid"
                text={text}
                keyword={keyword}
                step={step}
              />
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
        <ColumnLeak plaintext={text} ciphertext={output} />
      </section>

      <section
        id="how-it-breaks"
        className="page-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
        <p>{INTRO_BREAK}</p>
        <AttackMap rows={COLUMNAR_ATTACK_MAP} />
        <BreakSource
          value={breakSource}
          text={breakCiphertext}
          onChange={(next) => {
            setBreakSource(next);
            setGivenUp(false);
          }}
        />
        {breakSource === "practice" && (
          <p className="columnar-page__source">
            {COLUMNAR_PRACTICE.source.sourceLine}
          </p>
        )}
        <ColumnBoard mode="hand" text={breakCiphertext} scoreFn={scoreFn} />
        <ColumnSearchPanel
          key={`${breakSource}:${breakCiphertext}`}
          ciphertext={breakCiphertext}
          practiceKeyword={
            breakSource === "practice" ? COLUMNAR_PRACTICE_KEYWORD : null
          }
        />
        {breakSource === "practice" && (
          <div className="columnar-page__give-up">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setGiveUpOpen(true)}
            >
              {GIVE_UP_LABEL}
            </button>
            {givenUp && (
              <p className="columnar-page__reveal" role="status">
                {`The practice keyword is ${COLUMNAR_PRACTICE_KEYWORD}, so the width is ${COLUMNAR_PRACTICE_KEYWORD.length}.`}
              </p>
            )}
          </div>
        )}
        <ReplaceDialog
          open={giveUpOpen}
          title={GIVE_UP_DIALOG.title}
          body={GIVE_UP_DIALOG.body}
          confirmLabel={GIVE_UP_DIALOG.confirm}
          cancelLabel={GIVE_UP_DIALOG.cancel}
          onConfirm={() => {
            setGiveUpOpen(false);
            setGivenUp(true);
          }}
          onCancel={() => setGiveUpOpen(false)}
        />
      </section>
    </div>
  );
}

// The reason Copy link gives when the keyword is not valid. It is the keyword field's own sentence.
const KEYWORD_BLOCK_REASON = "Use 2 to 12 letters, and letters only.";
