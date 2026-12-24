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
import {
  encryptAffine,
  isValidMultiplier,
  mappingLines,
  type AffineKey,
} from "../../engine/affine";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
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
import {
  AttackMap,
  DemoAnchor,
  attackMapAnchorIds,
} from "../../ui/attacks/AttackMap";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import { AFFINE_ATTACK_MAP } from "./attack-map";
import { AFFINE_PRACTICE, PRACTICE_SOURCE } from "./practice";
import { AffineLeakCharts } from "./leak/AffineLeak";
import { affineReliability, affineReliabilityCopy } from "./reliability";
import {
  applyAffinePayload,
  buildAffinePayload,
  AFFINE_SHARE_TEXT_LIMIT,
} from "./share";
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

// The affine page. The frame is the Caesar frame: input panel with the key area in its slot, section
// navigation, then the four sections in order (Overview, How it works, What it leaks, How it breaks).
// The route draws the algorithm header and the page body around every page, so this page draws neither. The page is safe to render in Node at build time, so nothing here touches window or a Worker
// during render. The break parts (the leak charts, the attack rows, the practice text) arrive in later
// plans; this page holds the key area, the mapping picture, the step player and the break controls.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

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
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor (UI spec,
// Anchors). The section navigation still uses SECTIONS only, so it tracks sections alone.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(AFFINE_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view. It is the section
// navigation's margin with room to spare, so the section the learner is reading is the one copied.
const SECTION_IN_VIEW_PX = 160;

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

// The step id prefix of this page's trace: "enc" or "dec" (trace.ts).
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
  // The whole ciphertext for Open in the lab, not the 4,000 character break limit: the output in Encrypt mode,
  // the typed text in Decrypt mode, which needs no key. In Encrypt mode an invalid multiplier makes no ciphertext.
  const labCiphertext = useMemo(() => {
    if (mode === "decrypt") return text;
    if (aNum === null || bNum === null || !isValidMultiplier(aNum)) return null;
    return encryptAffine(text, aNum, bNum);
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

  // The page returns to its example. Used when a link that cannot be used arrives after the page has loaded.
  const resetToExample = () => {
    setMode("encrypt");
    setText(AFFINE_EXAMPLE.plaintext);
    setA(AFFINE_EXAMPLE.a);
    setB(AFFINE_EXAMPLE.b);
    setExampleId(AFFINE_EXAMPLE.id);
    setBreakSource("practice");
    setJumpTo(null);
    setPlayerNonce((nonce) => nonce + 1);
  };

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the
  // example and says why. A link that arrives after the page has loaded replaces the learner's edits.
  // The break always returns to the practice ciphertext, because the break state is never in a link.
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
    const applied = applyAffinePayload(read.payload);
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
    // A key that is not valid makes no trace, so there is no step to move to. The page then opens at the
    // start, with the picture and the reason, as it shows the learner's own invalid key.
    const lookup = isValidMultiplier(state.a)
      ? resolveStep(
          buildAffineTrace({
            mode: state.mode,
            text: state.text,
            a: state.a,
            b: state.b,
          }),
          state.stepId,
        )
      : null;
    setMode(state.mode);
    setText(state.text);
    setA(state.a);
    setB(state.b);
    setBreakSource("practice");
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

  // A change to the text, a, b, mode or example also clears the banner for a link.
  function learnerChanged() {
    dropLink();
    setBanner(null);
  }

  function changeText(next: string) {
    learnerChanged();
    setText(next);
  }

  function changeA(next: number | null) {
    learnerChanged();
    setA(next);
  }

  function changeB(next: number | null) {
    learnerChanged();
    setB(next);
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

  // A key from the two-pair solve is copied into the key area. The page then no longer matches a link in the
  // address, so the address drops it, as any other change by the learner does.
  const useKey = (key: AffineKey) => {
    learnerChanged();
    setA(key.a);
    setB(key.b);
  };

  // The payload for Copy link. The section comes from the layout at the time it is read. The break state is
  // not part of the payload, so a ranking, a check and a reveal never reach the link. A key that is not
  // a whole number from 0 to 25 has no payload, so the button stays disabled with the reason.
  const buildShare = (): SharePayloadV1 | null =>
    aNum === null || bNum === null
      ? null
      : buildAffinePayload({
          mode,
          stepId: stepRef.current || defaultStepId(mode),
          text,
          a: aNum,
          b: bNum,
          sectionId: sectionInView(),
        });
  const shareBlockedReason =
    text.length > AFFINE_SHARE_TEXT_LIMIT
      ? fillCopy(COPY_LINK_COPY.overShareLimit, {
          limit: AFFINE_SHARE_TEXT_LIMIT,
        })
      : COPY_LINK_COPY.blocked;

  const loadExample = (next: AffineExample) => {
    learnerChanged();
    setExampleId(next.id);
    setText(next.plaintext);
    setA(next.a);
    setB(next.b);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
  };

  const rowCaption = (
    <p className="affine-caption">
      Each letter x in the top row joins a x + b (mod 26) in the bottom row.
    </p>
  );
  const picture = mapping !== null && (
    <MappingPicture
      targets={pictureTargets}
      colliding={colliding}
      summary={pictureSummary}
      caption={
        <>
          {rowCaption}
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
    <div className="affine-page">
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
          <AffineKeyArea a={a} b={b} onAChange={changeA} onBChange={changeB} />
        }
        actions={
          <>
            <OpenInLab
              ciphertext={labCiphertext}
              page={CIPHER_PAGES.affine.name}
              unavailableReason={OPEN_IN_LAB_COPY.noKey}
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!addressHandled}
              blockedReason={shareBlockedReason}
              blockedTooLong={text.length > AFFINE_SHARE_TEXT_LIMIT}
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
        {banner === null ? null : (
          <BadLinkBanner
            key={banner.serial}
            kind={banner.kind}
            target={banner.target}
          />
        )}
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
              <>
                <PlayerStepBridge
                  step={step}
                  jumpTo={jumpTo}
                  onJumped={onJumped}
                  onStep={onStep}
                />
                <MappingPicture
                  targets={pictureTargets}
                  colliding={colliding}
                  current={plainIndexOf(step, mode)}
                  summary={pictureSummary}
                  caption={rowCaption}
                />
              </>
            )}
          />
        )}
        {mapping !== null && (
          <Collapsible.Root className="note affine-mapping-text">
            <Collapsible.Trigger className="note__trigger">
              Mapping as text
            </Collapsible.Trigger>
            <Collapsible.Panel className="note__body" keepMounted>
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
