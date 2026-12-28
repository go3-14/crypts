// The Playfair page (/ciphers/playfair). The frame is the shared affine frame: the input panel with the keyword
// field in its slot, the section navigation, then the four sections in order (Overview, How it works, What it
// leaks, How it breaks). The route draws the header and the page body, so this page draws neither. Nothing here
// touches window, storage or a Worker during render: the address is read after mount, and the worker and the
// quadgram table are made in effects.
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
  playfairDecrypt,
  playfairEncrypt,
  playfairPrepare,
  playfairSquare,
} from "../../engine/playfair";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { ReplaceDialog } from "../../ui/input/ReplaceDialog";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import {
  AttackMap,
  DemoAnchor,
  attackMapAnchorIds,
} from "../../ui/attacks/AttackMap";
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
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
import type { SharePayloadV1 } from "../../share/codec";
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
import {
  PLAYFAIR_EXAMPLE,
  PLAYFAIR_EXAMPLES,
  PLAYFAIR_KEYWORD,
  PLAYFAIR_WORKING_TEXT,
  type PlayfairExample,
} from "./examples";
import { PLAYFAIR_ENCRYPT_LINES } from "./listing";
import { PLAYFAIR_MANIFEST } from "./manifest";
import { PLAYFAIR_ATTACK_MAP } from "./attack-map";
import { buildPlayfairTrace } from "./trace";
import { PLAYFAIR_PRACTICE, PLAYFAIR_PRACTICE_SOURCE } from "./practice";
import {
  applyPlayfairPayload,
  buildPlayfairPayload,
  PLAYFAIR_SHARE_TEXT_LIMIT,
} from "./share";
import {
  PlayfairSquare,
  PlayfairConventions,
  playfairOutput,
} from "./ui/PlayfairSquare";
import { PlayfairKeyArea, isKeywordValid } from "./ui/PlayfairKeyArea";
import { PlayfairLeak } from "./leak/PlayfairLeak";
import { SquareSearchPanel } from "./ui/breaks/SquareSearchPanel";

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const TAPE_PANE_IDS: readonly string[] = ["in", "out"];
const OUTPUT_PANE_ID = "out";
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and the live demo anchor.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(PLAYFAIR_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;
const LEAK_SUMMARY =
  "Playfair changes single letters into letter pairs. Counting the pairs of the ciphertext, as they are read from the start, shows which pairs occur and which never do. Two rules shape the counts: a pair never has two equal letters, and a pair and its reverse encrypt to a pair and its reverse.";
const BREAKS_INTRO =
  "The search tries squares. It scores each guess by English quadgrams, which are groups of four letters in the text that the guess would decrypt the ciphertext to, and it keeps the best. The text length and the budget decide whether it finds the message.";
const GIVE_UP_LABEL = "Give up and show the practice key";
const GIVE_UP_COPY = {
  title: "Show the practice key?",
  body: "The key will be shown, so this text is no longer a puzzle.",
  confirmLabel: "Show the key",
  cancelLabel: "Keep trying",
};
const SOURCE_NOTE_PRACTICE = `${PLAYFAIR_PRACTICE_SOURCE.title}, chapter 43, Project Gutenberg eBook 1342. The keyword is not shown.`;
const SOURCE_NOTE_INPUT =
  "The break reads the ciphertext of the input above. Its length sets the band in the reliability note.";
const CHARACTERS_NOTE_COPY =
  "Only letters are encrypted. Other characters are removed.";

function playfairEntry(): CatalogueEntry {
  const entry = findEntry("playfair");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for playfair");
  }
  return entry;
}
const ENTRY: CatalogueEntry = playfairEntry();
const ASOF = ENTRY.asOf;

// The working example's ciphertext and square. The leak picture always reads the working example.
const WORKING_CIPHERTEXT = playfairEncrypt(
  PLAYFAIR_WORKING_TEXT,
  PLAYFAIR_KEYWORD,
);
const WORKING_SQUARE = playfairSquare(PLAYFAIR_KEYWORD);

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: PlayfairExample): string {
  const { source } = example;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

// The step id of a pair step, "enc/pN", as the trace names them. Null for the start step.
function pairIndexOf(stepId: string): number | null {
  const match = /^enc\/p(\d+)$/.exec(stepId);
  if (match === null) return null;
  return Number(match[1]) - 1;
}

// The section in view, for a link: the last section whose top has reached the margin. Read from the layout only
// when Copy link is pressed, never during server rendering.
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

// The keyword a link or the page uses, with spaces dropped, as the engine drops them.
function keywordOfLink(keyword: string): string {
  return keyword.replace(/ /g, "");
}

// The decrypt of a typed ciphertext, or the reason it cannot be read (an odd number of letters).
function decryptText(
  text: string,
  keyword: string,
): { ok: true; text: string } | { ok: false; reason: string } {
  try {
    return { ok: true, text: playfairDecrypt(text, keyword) };
  } catch {
    return {
      ok: false,
      reason: "Ciphertext needs an even number of letters.",
    };
  }
}

export default function PlayfairPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(PLAYFAIR_EXAMPLE.plaintext);
  const [keywordRaw, setKeywordRaw] = useState(PLAYFAIR_EXAMPLE.keyword);
  // The last valid keyword. The output keeps it while the field holds an invalid keyword.
  const [lastValidKeyword, setLastValidKeyword] = useState(
    PLAYFAIR_EXAMPLE.keyword,
  );
  const [exampleId, setExampleId] = useState(PLAYFAIR_EXAMPLE.id);
  const [pendingExampleId, setPendingExampleId] = useState(PLAYFAIR_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // Changing the example, the mode or resetting it remounts the player, so it starts again at step 0.
  const [playerNonce, setPlayerNonce] = useState(0);
  // The break. The source is the practice ciphertext or the ciphertext of the input. The give-up is kept with the
  // break it was confirmed for, so a changed break shows no key.
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");
  const [givenUpFor, setGivenUpFor] = useState<string | null>(null);
  const [giveUpOpen, setGiveUpOpen] = useState(false);
  // Share link. The fragment is read after mount, and a restored link replaces the input once.
  const { ready, setValue: setFragment } = useFragmentState();
  const [banner, setBanner] = useState<BannerState | null>(null);
  // The step the player moves to after a restored link, until the player has moved.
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
    PLAYFAIR_EXAMPLES.find((item) => item.id === exampleId) ?? PLAYFAIR_EXAMPLE;
  const keywordOk = isKeywordValid(keywordRaw);
  const keyword = keywordOk ? keywordRaw : lastValidKeyword;
  const differsFromExample =
    text !== example.plaintext ||
    keywordRaw !== example.keyword ||
    mode !== "encrypt";

  const square = useMemo(() => playfairSquare(keyword), [keyword]);
  const limitedText = useMemo(
    () => Array.from(text).slice(0, PLAYER_CHAR_LIMIT).join(""),
    [text],
  );
  const characterCount = Array.from(text).length;
  // Only Encrypt has a step player to limit. Decrypt reads the whole text, so it shows no limit note (B-14).
  const limitMessage =
    mode === "encrypt" && characterCount > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} characters are shown in the step player.`
      : null;
  const textHasOther = /[^A-Za-z]/.test(text);
  // The digrams of the shown text, and the output pair of each, for the picture.
  const digrams = useMemo(() => playfairPrepare(limitedText), [limitedText]);
  const outputs = useMemo(
    () => digrams.map((pair) => playfairOutput(square, pair)),
    [digrams, square],
  );

  // The trace of the Encrypt steps. The memo keys on the text and the keyword, so the player keeps its place on a
  // repaint.
  const trace = useMemo(
    () => (mode === "encrypt" ? buildPlayfairTrace({ text, keyword }) : null),
    [mode, text, keyword],
  );
  const decrypted = useMemo(
    () => (mode === "decrypt" ? decryptText(text, keyword) : null),
    [mode, text, keyword],
  );
  // The output the lab receives: the encryption of the text, or the typed ciphertext in Decrypt mode.
  const labCiphertext = useMemo(
    () => (mode === "decrypt" ? text : playfairEncrypt(text, keyword)),
    [mode, text, keyword],
  );
  // The ciphertext the break works on. The practice ciphertext is the hidden one; the input break uses the
  // ciphertext of the input.
  const breakCiphertext =
    breakSource === "practice" ? PLAYFAIR_PRACTICE.ciphertext : labCiphertext;
  const breakKey = `${breakSource}:${breakCiphertext}`;
  const givenUp = givenUpFor === breakKey;
  const practiceKeyword =
    breakSource === "practice" ? PLAYFAIR_PRACTICE.hiddenKeyword : null;
  const analysedLetters = Array.from(limitedText).filter((ch) =>
    /[A-Za-z]/.test(ch),
  ).length;

  // The page returns to its example. Used when a link that cannot be used arrives after the page has loaded.
  const resetToExample = () => {
    setMode("encrypt");
    setText(PLAYFAIR_EXAMPLE.plaintext);
    setKeywordRaw(PLAYFAIR_EXAMPLE.keyword);
    setLastValidKeyword(PLAYFAIR_EXAMPLE.keyword);
    setExampleId(PLAYFAIR_EXAMPLE.id);
    setBreakSource("practice");
    setJumpTo(null);
    setPlayerNonce((nonce) => nonce + 1);
  };

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the example and
  // says why. A link that arrives after the page has loaded replaces the learner's edits. A link never restores
  // the break: the source, the practice keyword, any check, reveal or result stay out of it.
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
    const applied = applyPlayfairPayload(read.payload);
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
    const linkKeyword = keywordOfLink(state.keyword);
    // A keyword the page cannot use gets no trace, so the page opens at the start with the explanation.
    const lookup =
      state.mode === "encrypt" && isKeywordValid(linkKeyword)
        ? resolveStep(
            buildPlayfairTrace({ text: state.text, keyword: linkKeyword }),
            state.stepId,
          )
        : null;
    setMode(state.mode);
    setText(state.text);
    setKeywordRaw(linkKeyword);
    if (isKeywordValid(linkKeyword)) setLastValidKeyword(linkKeyword);
    setBreakSource("practice");
    setPlayerNonce((nonce) => nonce + 1);
    setJumpTo(lookup === null ? null : lookup.index);
    stepRef.current =
      lookup === null
        ? state.mode === "decrypt"
          ? "dec/start"
          : "enc/start"
        : lookup.id;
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

  // The learner has changed what the page shows. A link in the address no longer describes it, so the address drops
  // s1 and a reload shows the page as it is now.
  const dropLink = useCallback(() => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }, [setFragment, noteOwnWrite]);

  // A change to the text, the keyword, the mode or the example also clears the banner for a link.
  function learnerChanged() {
    dropLink();
    setBanner(null);
  }

  function changeText(next: string) {
    learnerChanged();
    setText(next);
  }

  function changeKeyword(next: string) {
    learnerChanged();
    setKeywordRaw(next);
    if (isKeywordValid(next)) setLastValidKeyword(next);
  }

  function changeMode(next: InputMode) {
    if (next === mode) return;
    learnerChanged();
    setMode(next);
    setPlayerNonce((nonce) => nonce + 1);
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

  // The payload for Copy link. The break state is not part of the payload. A keyword that is not letters has no
  // payload, so the button stays disabled with the reason.
  const buildShare = (): SharePayloadV1 | null =>
    keywordOk
      ? buildPlayfairPayload({
          mode,
          stepId:
            stepRef.current || (mode === "decrypt" ? "dec/start" : "enc/start"),
          text,
          keyword: keywordRaw,
          sectionId: sectionInView(),
        })
      : null;
  const shareBlockedReason =
    text.length > PLAYFAIR_SHARE_TEXT_LIMIT
      ? fillCopy(COPY_LINK_COPY.overShareLimit, {
          limit: PLAYFAIR_SHARE_TEXT_LIMIT,
        })
      : COPY_LINK_COPY.blocked;

  function loadExample(next: PlayfairExample) {
    learnerChanged();
    setExampleId(next.id);
    setText(next.plaintext);
    setKeywordRaw(next.keyword);
    setLastValidKeyword(next.keyword);
    setMode("encrypt");
    setBreakSource("practice");
    setPlayerNonce((nonce) => nonce + 1);
  }

  const pendingExample =
    PLAYFAIR_EXAMPLES.find((item) => item.id === pendingExampleId) ?? example;

  return (
    <div className="playfair-page">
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
        examples={PLAYFAIR_EXAMPLES.map((item) => ({
          id: item.id,
          label: item.label,
        }))}
        selectedExampleId={exampleId}
        exampleSourceNote={sourceLine(example)}
        onSelectExample={(id) => {
          const next = PLAYFAIR_EXAMPLES.find((item) => item.id === id);
          if (next === undefined) return;
          setPendingExampleId(next.id);
          if (differsFromExample) {
            setResetOpen(true);
          } else {
            loadExample(next);
          }
        }}
        differsFromExample={differsFromExample}
        onConfirmReset={() => loadExample(pendingExample)}
        resetOpen={resetOpen}
        setResetOpen={setResetOpen}
        acceptedUnverified={false}
        keyArea={
          <PlayfairKeyArea value={keywordRaw} onChange={changeKeyword} />
        }
        actions={
          <>
            <OpenInLab
              ciphertext={labCiphertext}
              page={CIPHER_PAGES.playfair.name}
              unavailableReason={OPEN_IN_LAB_COPY.noKey}
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!addressHandled}
              blockedReason={shareBlockedReason}
              blockedTooLong={text.length > PLAYFAIR_SHARE_TEXT_LIMIT}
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
          {PLAYFAIR_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>{PLAYFAIR_MANIFEST.facts.formulaGeneral}</dd>
          <dt>Key</dt>
          <dd>{PLAYFAIR_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{PLAYFAIR_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{PLAYFAIR_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{PLAYFAIR_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={PLAYFAIR_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{PLAYFAIR_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {PLAYFAIR_MANIFEST.notes.map((note) => (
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
        {mode === "encrypt" && trace !== null && (
          <Player
            key={playerNonce}
            trace={trace}
            listing={PLAYFAIR_ENCRYPT_LINES}
            modeLabel="Encrypt"
            keyLength={null}
            tapePaneIds={TAPE_PANE_IDS}
            outputPaneId={OUTPUT_PANE_ID}
            lineSize={16}
            renderViews={(step) => {
              const index = pairIndexOf(step.id);
              const plain = index === null ? undefined : digrams[index];
              const cipher = index === null ? undefined : outputs[index];
              const pair =
                plain === undefined || cipher === undefined
                  ? null
                  : { plain, cipher };
              return (
                <>
                  <PlayerStepBridge
                    step={step}
                    jumpTo={jumpTo}
                    onJumped={onJumped}
                    onStep={onStep}
                  />
                  <PlayfairSquare square={square} pair={pair} />
                  <PlayfairConventions />
                </>
              );
            }}
          />
        )}
        {mode === "decrypt" && (
          <>
            <PlayfairSquare square={square} />
            <PlayfairConventions />
            {decrypted !== null && decrypted.ok ? (
              <p className="playfair-page__output">
                {`Decrypted text: ${decrypted.text}`}
              </p>
            ) : (
              <p className="playfair-page__note">
                {decrypted !== null && !decrypted.ok ? decrypted.reason : ""}
              </p>
            )}
          </>
        )}
        {textHasOther && mode === "encrypt" && (
          <p className="playfair-page__note">{CHARACTERS_NOTE_COPY}</p>
        )}
        {limitMessage !== null && (
          <p className="playfair-page__note">{limitMessage}</p>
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
        <p className="page-section__summary">{LEAK_SUMMARY}</p>
        <PlayfairLeak ciphertext={WORKING_CIPHERTEXT} square={WORKING_SQUARE} />
      </section>

      <section
        id="how-it-breaks"
        className="page-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
        <p className="page-section__summary">{BREAKS_INTRO}</p>
        <AttackMap rows={PLAYFAIR_ATTACK_MAP} />
        <BreakSource
          value={breakSource}
          text={breakCiphertext}
          onChange={setBreakSource}
        />
        {breakSource === "practice" && (
          <p className="playfair-page__source">{SOURCE_NOTE_PRACTICE}</p>
        )}
        {breakSource === "input" && (
          <p className="playfair-page__source">{SOURCE_NOTE_INPUT}</p>
        )}
        <DemoAnchor rowIds={["quadgram-anneal", "pair-scoring"]}>
          <SquareSearchPanel
            key={breakKey}
            ciphertext={breakCiphertext}
            practiceKeyword={practiceKeyword}
          />
        </DemoAnchor>
        {practiceKeyword !== null && (
          <div className="playfair-page__give-up">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setGiveUpOpen(true)}
            >
              {GIVE_UP_LABEL}
            </button>
            {givenUp && (
              <p className="playfair-page__message" role="status">
                {`The practice key is ${practiceKeyword}.`}
              </p>
            )}
          </div>
        )}
        <ReplaceDialog
          open={giveUpOpen}
          title={GIVE_UP_COPY.title}
          body={GIVE_UP_COPY.body}
          confirmLabel={GIVE_UP_COPY.confirmLabel}
          cancelLabel={GIVE_UP_COPY.cancelLabel}
          onConfirm={() => {
            setGivenUpFor(breakKey);
            setGiveUpOpen(false);
          }}
          onCancel={() => setGiveUpOpen(false)}
        />
      </section>
    </div>
  );
}
