import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { railDecrypt, railEncrypt } from "../../engine/railfence";
import { lettersOf } from "../../engine/vigenere";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { ReplaceDialog } from "../../ui/input/ReplaceDialog";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { AttackMap, attackMapAnchorIds } from "../../ui/attacks/AttackMap";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
import { CopyLink } from "../../share/CopyLink";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { readLink, sectionInHash } from "../../share/readLink";
import { useAddressLink } from "../../share/useAddressLink";
import { readShareParam, useFragmentState } from "../../share/useFragmentState";
import "../../ui/algorithm/sections.css";
import "./page.css";
import {
  RAIL_EXAMPLE,
  RAIL_EXAMPLES,
  RAIL_WORKED_SOURCE_LINE,
  type RailExample,
} from "./examples";
import { RAIL_LISTING_LINES } from "./listing";
import { RAIL_MANIFEST } from "./manifest";
import { RAIL_FENCE_ATTACK_MAP } from "./attack-map";
import {
  RAIL_PRACTICE,
  RAIL_PRACTICE_SOURCE_LINE,
  railPracticeDefaultView,
} from "./practice";
import { buildRailTrace } from "./trace";
import { RailKeyArea, isRailValue } from "./ui/RailKeyArea";
import { RailZigzag } from "./ui/RailZigzag";
import { RailBreaks } from "./ui/breaks/RailBreaks";
import { RailLeak } from "./leak/RailLeak";
import {
  applyRailPayload,
  buildRailPayload,
  RAIL_SHARE_TEXT_LIMIT,
} from "./share";
import type { SharePayloadV1 } from "../../share/codec";

// The rail fence page. The frame is the affine frame: the input panel with the rail count in its key area,
// section navigation, then the four sections in order (Overview, How it works, What it leaks, How it breaks).
// The route draws the algorithm header and the page body, so this page draws neither. It is safe to render in
// Node at build time: nothing here touches window or a Worker during render. The share restore runs in an
// effect, after the page has mounted.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(RAIL_FENCE_ATTACK_MAP),
];

const SUMMARY_LEAK =
  "Rail fence moves letters but does not change them. The letter counts are the same before and after, so a letter chart shows nothing about the rails.";
const INTRO_BREAK =
  "Set a rail count and read what comes out. Then rank the counts in the candidate set.";
const DECRYPT_NOTE = "Decrypted text";
const EMPTY_COPY = "Enter some letters to see the zigzag.";
const DECRYPT_EMPTY_COPY = "Enter some letters to decrypt.";
const GIVE_UP_COPY = {
  button: "Give up and show the practice key",
  title: "Show the practice key?",
  body: "The key will be shown, so this text is no longer a puzzle.",
  confirm: "Show the key",
  cancel: "Keep trying",
};

const ENTRY: CatalogueEntry | undefined = findEntry("rail-fence");
const ASOF = ENTRY?.asOf ?? "";
const EXAMPLE_OPTIONS = RAIL_EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));
// The page shows no tape. The zigzag and its read-off show the letters and their places, and a tape that
// lined plaintext above ciphertext would suggest each letter turns into the one below it.
const NO_TAPES: readonly string[] = [];
const OUTPUT_PANE_ID = "out";

// The working example is a textbook example, so it has no book line. A book passage gives its book.
function sourceLine(example: RailExample): string {
  const { source } = example;
  if (source === null) return RAIL_WORKED_SOURCE_LINE;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

function letterCountOf(text: string): number {
  return lettersOf(text).length;
}

// The working example's ciphertext, computed from the engine so the page cannot drift from it (B-13).
const WORKED_CIPHERTEXT = railEncrypt(
  RAIL_EXAMPLE.plaintext,
  RAIL_EXAMPLE.rails,
);

export default function RailFencePage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(RAIL_EXAMPLE.plaintext);
  // The rail count as typed, and the last valid count, which the output uses (never clamped).
  const [railsField, setRailsField] = useState<number | null>(
    RAIL_EXAMPLE.rails,
  );
  const [rails, setRails] = useState<number>(RAIL_EXAMPLE.rails);
  const [exampleId, setExampleId] = useState(RAIL_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  const [playerNonce, setPlayerNonce] = useState(0);
  const [giveUpOpen, setGiveUpOpen] = useState(false);
  const [givenUp, setGivenUp] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const { ready, setValue: setFragment } = useFragmentState();
  // A link is in the address until the learner changes the page; then it is dropped from the address.
  const linkInAddressRef = useRef(false);
  const [scrollTo, setScrollTo] = useState<string | null>(null);

  const example =
    RAIL_EXAMPLES.find((item) => item.id === exampleId) ?? RAIL_EXAMPLE;
  const differsFromExample =
    text !== example.plaintext || rails !== example.rails || mode !== "encrypt";
  const letters = letterCountOf(text);
  // The trace cuts letters, not characters, so the note counts letters. Decrypt has no step player, so no note (B-07, B-08).
  const limitMessage =
    mode === "encrypt" && letters > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} letters are shown in the step player.`
      : null;
  const trace = useMemo(
    () => (letters > 0 ? buildRailTrace({ text, rails }) : null),
    [text, rails, letters],
  );
  const railsValid = isRailValue(railsField);
  // The ciphertext of the learner's own text, for Open in the lab. Decrypt mode gives the typed text itself.
  const labCiphertext = useMemo(() => {
    if (mode === "decrypt") return text;
    if (letters === 0) return null;
    return railEncrypt(text, rails);
  }, [mode, text, rails, letters]);
  const decrypted = useMemo(
    () => (mode === "decrypt" && letters > 0 ? railDecrypt(text, rails) : null),
    [mode, text, rails, letters],
  );

  const practice = railPracticeDefaultView();

  const learnerChanged = () => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    setFragment(null);
    noteOwnWrite();
  };
  const changeText = (next: string) => {
    learnerChanged();
    setBanner(null);
    setText(next);
  };
  const changeMode = (next: InputMode) => {
    learnerChanged();
    setMode(next);
  };
  const changeRails = (next: number | null) => {
    learnerChanged();
    setRailsField(next);
    if (isRailValue(next)) setRails(next);
  };
  const loadExample = (next: RailExample) => {
    setMode("encrypt");
    setText(next.plaintext);
    setRailsField(next.rails);
    setRails(next.rails);
    setExampleId(next.id);
    setGivenUp(false);
    setBanner(null);
    setPlayerNonce((nonce) => nonce + 1);
  };

  // Restores a shared link when the page loads, and again when the address changes to another link. A link that
  // does not check keeps the example and says why. The break is never restored: a link carries no practice count.
  const applyAddress = () => {
    // An address can name a section or a demo with no link in it, so the target is set before the link is read.
    setScrollTo(sectionInHash(window.location.hash, HASH_IDS));
    const read = readLink(readShareParam(window.location.hash));
    if (read.kind === "none") return;
    if (read.kind === "bad") {
      setBanner(bannerOf(read.reason));
      return;
    }
    const applied = applyRailPayload(read.payload);
    if (!applied.ok) {
      if (applied.reason === "wrong-cipher") {
        const target = CIPHER_PAGES[read.payload.a];
        setBanner(
          bannerOf("wrong-cipher", { page: target.name, href: target.route }),
        );
      } else {
        setBanner(bannerOf("cannot-read"));
      }
      return;
    }
    const { state } = applied;
    linkInAddressRef.current = true;
    setMode(state.mode);
    setText(state.text);
    setRailsField(state.rails);
    setRails(state.rails);
    setGivenUp(false);
    setPlayerNonce((nonce) => nonce + 1);
  };
  const { noteOwnWrite } = useAddressLink(ready, () => applyAddress());

  // Scrolls to a section or attack anchor a link named, in code, once.
  useEffect(() => {
    if (scrollTo === null) return;
    setScrollTo(null);
    document.getElementById(scrollTo)?.scrollIntoView({ block: "start" });
  }, [scrollTo]);

  const shareState = {
    mode,
    stepId: "enc/start",
    text,
    rails,
    sectionId: null,
  };
  const buildShare = (): SharePayloadV1 | null =>
    letters === 0 || text.length > RAIL_SHARE_TEXT_LIMIT
      ? null
      : buildRailPayload(shareState);
  const shareBlocked =
    letters === 0
      ? "Enter some letters to copy a link."
      : text.length > RAIL_SHARE_TEXT_LIMIT
        ? `A link holds at most ${RAIL_SHARE_TEXT_LIMIT} characters. Shorten the text to copy a link.`
        : null;

  return (
    <div className="rail-page">
      <InputPanel
        mode={mode}
        onModeChange={changeMode}
        text={text}
        onTextChange={changeText}
        keyRaw=""
        onKeyChange={() => {}}
        keyMessage={null}
        keyLetterCount={0}
        analysedLetters={letters}
        limitMessage={limitMessage}
        examples={EXAMPLE_OPTIONS}
        selectedExampleId={exampleId}
        exampleSourceNote={sourceLine(example)}
        onSelectExample={(id) => {
          const next = RAIL_EXAMPLES.find((item) => item.id === id);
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
        keyArea={<RailKeyArea value={railsField} onChange={changeRails} />}
        actions={
          <>
            <OpenInLab
              ciphertext={labCiphertext}
              page={CIPHER_PAGES.rail.name}
              unavailableReason={OPEN_IN_LAB_COPY.noKey}
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!ready}
              blockedReason={shareBlocked ?? undefined}
              blockedTooLong={text.length > RAIL_SHARE_TEXT_LIMIT}
            />
          </>
        }
      />

      {banner === null ? null : (
        <BadLinkBanner
          key={banner.serial}
          kind={banner.kind}
          target={banner.target}
        />
      )}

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
          {RAIL_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>{RAIL_MANIFEST.facts.formulaGeneral}</dd>
          <dt>Key</dt>
          <dd>{RAIL_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{RAIL_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{RAIL_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{RAIL_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={RAIL_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{RAIL_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {RAIL_MANIFEST.notes.map((note) => (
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
        <p className="page-section__summary">
          Write the letters down the rails in a zigzag. Read the rails one after
          another.
        </p>
        {mode === "decrypt" ? (
          decrypted === null ? (
            <p className="rail-page__empty" role="status">
              {DECRYPT_EMPTY_COPY}
            </p>
          ) : (
            <p className="rail-page__decrypt">
              {DECRYPT_NOTE}: <span className="mono">{decrypted}</span>
            </p>
          )
        ) : trace === null ? (
          <p className="rail-page__empty" role="status">
            {EMPTY_COPY}
          </p>
        ) : (
          <Player
            key={playerNonce}
            trace={trace}
            listing={RAIL_LISTING_LINES}
            modeLabel="Encrypt"
            keyLength={null}
            tapePaneIds={NO_TAPES}
            outputPaneId={OUTPUT_PANE_ID}
            renderViews={(_step, index) => (
              <RailZigzag trace={trace} index={index} />
            )}
          />
        )}
        <p className="rail-page__working">
          Working example: {RAIL_EXAMPLE.plaintext} with {RAIL_EXAMPLE.rails}{" "}
          rails encrypts to {WORKED_CIPHERTEXT}.
        </p>
      </section>

      <section
        id="what-it-leaks"
        className="page-section"
        aria-labelledby={`${idBase}-leaks`}
      >
        <h2 id={`${idBase}-leaks`} className="heading">
          What it leaks
        </h2>
        <p className="page-section__summary">{SUMMARY_LEAK}</p>
        {letters > 0 && <RailLeak text={text} rails={rails} />}
      </section>

      <section
        id="how-it-breaks"
        className="page-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
        <AttackMap rows={RAIL_FENCE_ATTACK_MAP} />
        <h3 className="heading">Try the rail counts by hand</h3>
        <p className="page-section__summary">{INTRO_BREAK}</p>
        <div className="rail-page__source">
          <p className="field-label">Break this ciphertext</p>
          <p className="mono rail-page__ciphertext">{practice.ciphertext}</p>
          <p className="rail-page__source-line">{RAIL_PRACTICE_SOURCE_LINE}</p>
        </div>
        <RailBreaks
          ciphertext={practice.ciphertext}
          practiceRails={RAIL_PRACTICE.hiddenRails}
        />
        <div className="rail-page__give-up">
          <button
            type="button"
            className="attack-btn attack-btn--secondary"
            onClick={() => setGiveUpOpen(true)}
          >
            {GIVE_UP_COPY.button}
          </button>
        </div>
        {givenUp && (
          <p className="rail-page__revealed" role="status">
            {`The practice key is ${RAIL_PRACTICE.hiddenRails} rails.`}
          </p>
        )}
        <ReplaceDialog
          open={giveUpOpen}
          title={GIVE_UP_COPY.title}
          body={GIVE_UP_COPY.body}
          confirmLabel={GIVE_UP_COPY.confirm}
          cancelLabel={GIVE_UP_COPY.cancel}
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
