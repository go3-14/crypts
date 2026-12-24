import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Link } from "react-router";
import { ENGLISH_FREQUENCY_PERCENT } from "../../analysis/english";
import { letterPercentages } from "../../analysis/frequency";
import { lettersOf } from "../../analysis/shiftRanking";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { atbash, mappingLines } from "../../engine/affine";
import { encodeShare, type SharePayloadV1 } from "../../share/codec";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import { LetterBars } from "../../ui/analysis/LetterBars";
import {
  AttackMap,
  DemoAnchor,
  attackMapAnchorIds,
} from "../../ui/attacks/AttackMap";
import type { Step } from "../../trace/types";
import { MappingPicture } from "../affine/ui/MappingPicture";
import { buildAffinePayload } from "../affine/share";
import {
  ATBASH_EXAMPLE,
  ATBASH_EXAMPLES,
  type AtbashExample,
} from "./examples";
import { atbashLines } from "./listing";
import { ATBASH_MANIFEST } from "./manifest";
import { ATBASH_ATTACK_MAP } from "./attack-map";
import { buildAtbashTrace } from "./trace";
import {
  ATBASH_SHARE_TEXT_LIMIT,
  applyAtbashPayload,
  buildAtbashPayload,
} from "./share";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { CopyLink } from "../../share/CopyLink";
import { OpenInLab } from "../../share/OpenInLab";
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

// The Atbash page. The frame is the affine frame: input panel with the key row in its slot, section navigation,
// then the four sections in order (Overview, How it works, What it leaks, How it breaks). The route draws the
// algorithm header and the page body around every page, so this page draws neither. The page is short: one
// picture, one player and a break with no key to search. It is safe to render in Node at build time.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const TAPE_PANE_IDS: readonly string[] = ["in", "key", "out"];
const OUTPUT_PANE_ID = "out";
const EXAMPLE_OPTIONS = ATBASH_EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));

function atbashEntry(): CatalogueEntry {
  const entry = findEntry("atbash");
  if (entry === undefined) {
    throw new Error("The catalogue has no entry for atbash");
  }
  return entry;
}
const ENTRY: CatalogueEntry = atbashEntry();
const ASOF = ENTRY.asOf;

// The mirror: the picture joins each plaintext letter to 25 minus its index. Built from the affine mapping
// with a = 25 and b = 25, so the picture and the engine read one source (MONO-02).
const MIRROR_TARGETS: readonly number[] = mappingLines(25, 25).pairs.map(
  (pair) => pair.cipherIndex,
);
const PICTURE_SUMMARY =
  "The mirror rule. Each plaintext letter is joined to its mirror in the alphabet: A to Z, B to Y, and so on. The mapping is fixed, and there is no key to change.";
const PICTURE_CAPTION =
  "The mirror rule: A is paired with Z, B with Y, and so on. There is no key to change.";

const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor (UI spec, Anchors).
// The section navigation still uses SECTIONS only.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(ATBASH_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;

// The link to the affine page with a = 25 and b = 25 (UI-SPEC choice C35). It is built with the affine share codec,
// so the affine page reads it like any share link. The link carries the working example and no learner input, so
// it is the same for every visitor. If the codec ever refused it, the link would open the affine page with its own
// example, which is still a page the learner can reach.
const AFFINE_LINK: string = (() => {
  const built = encodeShare(
    buildAffinePayload({
      mode: "encrypt",
      stepId: "enc/start",
      text: ATBASH_EXAMPLE.plaintext,
      a: 25,
      b: 25,
      sectionId: null,
    }),
  );
  if (!built.ok) return CIPHER_PAGES.affine.route;
  return `${CIPHER_PAGES.affine.route}#${writeFragmentParams(new Map([[SHARE_PARAM, built.fragment]]))}`;
})();

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: AtbashExample): string {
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

// The index, 0 to 25, of the letter a letter step reads on the plaintext side (the input when encrypting, the
// output when decrypting), or null for a step with no letter pair.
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

// The step id prefix of this page's trace: "enc" or "dec" (trace.ts).
function defaultStepId(mode: InputMode): string {
  return mode === "decrypt" ? "dec/start" : "enc/start";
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

// The working example in plaintext and in the ciphertext the mirror makes of it. Computed once, at build time.
const WORKED_PLAINTEXT = lettersOf(ATBASH_EXAMPLE.plaintext);
const WORKED_CIPHERTEXT = lettersOf(atbash(ATBASH_EXAMPLE.plaintext));
const WORKED_PLAIN_PERCENT = letterPercentages(WORKED_PLAINTEXT);
const WORKED_CIPHER_PERCENT = letterPercentages(WORKED_CIPHERTEXT);
// The English line on the ciphertext chart. A cipher letter c comes from plain letter 25 minus c, so its expected
// frequency is the English frequency of that plaintext letter, moved by the mirror.
const ENGLISH_UNDER_MIRROR: readonly number[] = Array.from(
  { length: 26 },
  (_, cipher) => ENGLISH_FREQUENCY_PERCENT[25 - cipher] ?? 0,
);
// The shared y scale of the two frequency charts, in percent.
const Y_MAX = 15;

const LEAK_SUMMARY =
  "Atbash keeps the shape of the letter frequencies, so it leaks what any substitution leaks. A reader who recognises the mirror can read the text without any statistics.";
const LEAK_LIMITS =
  "The frequency shape shows a fixed substitution. It does not show a key, because there is none. A text that looks unfamiliar is not proof that a cipher is strong.";
const BREAK_BODY =
  "There is no key to find, so the break is recognition. Frequency analysis also works, as it does on any fixed substitution. Open in the lab to see the letter statistics of the text.";

export default function AtbashPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(ATBASH_EXAMPLE.plaintext);
  const [exampleId, setExampleId] = useState(ATBASH_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // Changing the example, resetting it or restoring a link remounts the player, so it starts again at its step.
  const [playerNonce, setPlayerNonce] = useState(0);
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
    ATBASH_EXAMPLES.find((item) => item.id === exampleId) ?? ATBASH_EXAMPLE;
  const differsFromExample = text !== example.plaintext || mode !== "encrypt";

  // Atbash has a fixed mapping, so every text makes a trace. The trace is derived from the input, never stored.
  const trace = useMemo(() => buildAtbashTrace({ mode, text }), [mode, text]);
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

  // The page returns to its example. Used when a link that cannot be used arrives after the page has loaded.
  const resetToExample = () => {
    setMode("encrypt");
    setText(ATBASH_EXAMPLE.plaintext);
    setExampleId(ATBASH_EXAMPLE.id);
    setJumpTo(null);
    setPlayerNonce((nonce) => nonce + 1);
  };

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the example and
  // says why. A link that arrives after the page has loaded replaces the learner's edits.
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
    const applied = applyAtbashPayload(read.payload);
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
      buildAtbashTrace({ mode: state.mode, text: state.text }),
      state.stepId,
    );
    setMode(state.mode);
    setText(state.text);
    setExampleId(ATBASH_EXAMPLE.id);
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
  // Reads the address on load, on hashchange and on router navigation. Copy link waits until this page has handled
  // the address, so a copy never takes the example's link before a shared link is restored.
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

  // A change to the text or mode, or to the example, also clears the banner for a link.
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

  // The payload for Copy link. The section comes from the layout at the time it is read. The break state is not
  // part of the payload, because Atbash has none.
  const buildShare = (): SharePayloadV1 =>
    buildAtbashPayload({
      mode,
      stepId: stepRef.current || defaultStepId(mode),
      text,
      sectionId: sectionInView(),
    });
  // The whole ciphertext for Open in the lab: the mirror of the text in Encrypt mode, the typed text in Decrypt mode.
  const labCiphertext = mode === "decrypt" ? text : atbash(text);
  const shareBlockedReason =
    text.length > ATBASH_SHARE_TEXT_LIMIT
      ? fillCopy(COPY_LINK_COPY.overShareLimit, {
          limit: ATBASH_SHARE_TEXT_LIMIT,
        })
      : COPY_LINK_COPY.blocked;

  const loadExample = (next: AtbashExample) => {
    learnerChanged();
    setExampleId(next.id);
    setText(next.plaintext);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
  };

  return (
    <div className="atbash-page">
      <InputPanel
        mode={mode}
        onModeChange={changeMode}
        text={text}
        onTextChange={changeText}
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
          const next = ATBASH_EXAMPLES.find((item) => item.id === id);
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
        keyArea={<p className="atbash-key">No key. The mapping is fixed.</p>}
        actions={
          <>
            <OpenInLab
              ciphertext={labCiphertext}
              page={CIPHER_PAGES.atbash.name}
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!addressHandled}
              blockedReason={shareBlockedReason}
              blockedTooLong={text.length > ATBASH_SHARE_TEXT_LIMIT}
              warning={COPY_LINK_COPY.warningNoKey}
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
          {ATBASH_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>
            <Tex math={ATBASH_MANIFEST.facts.formulaGeneral} displayMode />
            <Tex math={ATBASH_MANIFEST.facts.formulaDecrypt} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{ATBASH_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{ATBASH_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{ATBASH_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{ATBASH_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={ATBASH_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{ATBASH_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {ATBASH_MANIFEST.notes.map((note) => (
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
          listing={atbashLines(mode)}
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
            <>
              <PlayerStepBridge
                step={step}
                jumpTo={jumpTo}
                onJumped={onJumped}
                onStep={onStep}
              />
              <MappingPicture
                targets={MIRROR_TARGETS}
                lineRole="state"
                cipherOrder="reversed"
                current={plainIndexOf(step, mode)}
                summary={PICTURE_SUMMARY}
                caption={<p className="atbash-caption">{PICTURE_CAPTION}</p>}
              />
              <p className="atbash-link">
                <Link to={AFFINE_LINK}>
                  Open the affine page with a = 25 and b = 25.
                </Link>{" "}
                Atbash is the affine cipher with those values, so you can see
                the same mapping with a key.
              </p>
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
        <DemoAnchor rowIds={["frequency"]}>
          <div className="leak-section">
            <p>{LEAK_SUMMARY}</p>
            <div className="atbash-leak__charts">
              <section className="leak-part">
                <h3 className="leak-part__heading">
                  Plaintext letter frequencies
                </h3>
                <LetterBars
                  values={WORKED_PLAIN_PERCENT}
                  reference={ENGLISH_FREQUENCY_PERCENT}
                  role="plain"
                  yMax={Y_MAX}
                  label="Plaintext"
                />
              </section>
              <section className="leak-part">
                <h3 className="leak-part__heading">
                  Ciphertext letter frequencies, same text
                </h3>
                <LetterBars
                  values={WORKED_CIPHER_PERCENT}
                  reference={ENGLISH_UNDER_MIRROR}
                  role="cipher"
                  yMax={Y_MAX}
                  label="Ciphertext"
                />
                <p className="atbash-leak__caption">
                  The dashed line is English letter frequency, moved to the
                  cipher letters by the mirror.
                </p>
              </section>
            </div>
            <p>{LEAK_LIMITS}</p>
          </div>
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
        <AttackMap rows={ATBASH_ATTACK_MAP} />
        <p className="atbash-break">{BREAK_BODY}</p>
        <OpenInLab ciphertext={labCiphertext} page={CIPHER_PAGES.atbash.name} />
      </section>
    </div>
  );
}
