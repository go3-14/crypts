import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  hillCheckKey,
  hillDecryptBlocks,
  hillEncryptBlocks,
  type HillKey,
  type HillSize,
} from "../../engine/hill";
import { findEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import { AttackMap, attackMapAnchorIds } from "../../ui/attacks/AttackMap";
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
  HILL_3_EXAMPLE_BLOCK,
  HILL_3_EXAMPLE_KEY,
  HILL_EXAMPLE,
  HILL_WORKING_BLOCK,
  HILL_WORKING_KEY,
  HILL_WORKING_TEXT,
  type HillExample,
} from "./examples";
import { HILL_LISTING_LINES } from "./listing";
import { HILL_MANIFEST } from "./manifest";
import { HILL_ATTACK_MAP } from "./attack-map";
import { buildHillTrace } from "./trace";
import {
  applyHillPayload,
  buildHillPayload,
  HILL_SHARE_TEXT_LIMIT,
} from "./share";
import { ChangeOneLetter } from "./ui/ChangeOneLetter";
import { hillPictureOf } from "./step-picture";
import { DeterminantPanel } from "./ui/DeterminantPanel";
import {
  HillKeyArea,
  HILL_RANGE_COPY,
  isEntryInRange,
  type KeyEntries,
} from "./ui/HillKeyArea";
import { MatrixSteps } from "./ui/MatrixSteps";
import { BruteForceNote } from "./ui/breaks/BruteForceNote";
import { KnownPlaintextPanel } from "./ui/breaks/KnownPlaintextPanel";

// The Hill page. The frame is the affine frame: input panel with the key area in its slot, section navigation,
// then the four sections in order (Overview, How it works, What it leaks, How it breaks). The route draws the
// header and the page body, so this page draws neither. Nothing here touches window or a Worker during render.
// The key is never changed by a refusal: a key with no inverse gets its explanation and no output.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];

const TAPE_PANE_IDS: readonly string[] = ["in", "out"];
const OUTPUT_PANE_ID = "out";
const EXAMPLE_OPTIONS = [{ id: HILL_EXAMPLE.id, label: HILL_EXAMPLE.label }];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and the live demo anchor.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(HILL_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;
const NO_INVERSE_COPY = "No output: the key has no inverse mod 26.";
const LEAK_SUMMARY =
  "Hill has no single letters to count, because each output letter can depend on every letter of its block. Its leak is linear: a key is a matrix, so a few known pairs of blocks give the whole key.";
const BREAKS_INTRO =
  "Known plaintext solves the key when you know its blocks and their ciphertext: two blocks for a 2 by 2 key, three for a 3 by 3 key. There is no search on this page, so no success rate is shown.";
const BLOCK_CHARACTERS_COPY =
  "Only letters are encrypted. Other characters are removed.";

// The catalogue entry is a committed import with the "hill" slug (catalogue.json); the test asserts it is there.
const ENTRY = findEntry("hill");
const ASOF = ENTRY?.asOf ?? "";

// The source line under the text field. It names the book and the public-domain note, and no key.
function sourceLine(example: HillExample): string {
  const { source } = example;
  return `Source: ${source.title} by ${source.author}, ${source.publisher}. ${source.note}. ${source.licence}. Retrieved ${source.retrieved}.`;
}

// The entries of a key as the page holds them.
function entriesOf(key: HillKey): KeyEntries {
  return key.map((row) => row.map((value): number | null => value));
}

// The key the engine checks: a blank entry is -1, which the engine refuses as a bad entry.
function checkFormOf(entries: KeyEntries): HillKey {
  return entries.map((row) => row.map((value) => value ?? -1));
}

// The key the picture draws: a blank entry shows as 0. The frame is marked invalid by the page, so no output shows.
function displayFormOf(entries: KeyEntries): HillKey {
  return entries.map((row) => row.map((value) => value ?? 0));
}

// The block the picture reads: the letters typed, padded with X to the key size, as the engine pads a last block.
function paddedBlock(letters: string, size: HillSize): string {
  return letters.slice(0, size).padEnd(size, "X");
}

const DEFAULT_KEYS: Record<HillSize, KeyEntries> = {
  2: entriesOf(HILL_WORKING_KEY),
  3: entriesOf(HILL_3_EXAMPLE_KEY),
};
// The step id the page starts on for a mode, when a link names no step (trace.ts ids).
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

// The polite region waits before it reads a message, so a screen reader does not announce each keystroke.
// The visible message is always immediate.
function useSettled(value: string, delay: number): string {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), delay);
    return () => window.clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

export default function HillPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(HILL_EXAMPLE.text);
  const [size, setSize] = useState<HillSize>(2);
  const [keys, setKeys] = useState<Record<HillSize, KeyEntries>>(DEFAULT_KEYS);
  const [exampleId, setExampleId] = useState(HILL_EXAMPLE.id);
  const [resetOpen, setResetOpen] = useState(false);
  // The action the replace dialog confirms, when a control other than Reset to example opened it.
  const pendingResetRef = useRef<(() => void) | null>(null);
  // Changing the example, the key size or resetting it remounts the player, so it starts again at step 0.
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

  const example = HILL_EXAMPLE;
  const differsFromExample =
    text !== example.text ||
    mode !== "encrypt" ||
    size !== 2 ||
    JSON.stringify(keys) !== JSON.stringify(DEFAULT_KEYS);

  // The key of the current size, checked once per edit. A refusal is a value, so nothing here throws.
  const entries = keys[size];
  const checked = useMemo(() => {
    const form = checkFormOf(keys[size]);
    return { form, check: hillCheckKey(form) };
  }, [keys, size]);
  const keyValid = checked.check.ok;
  const noInverse = !checked.check.ok && checked.check.reason === "no-inverse";
  const rangeInvalid = entries.some((row) =>
    row.some((value) => !isEntryInRange(value)),
  );
  const liveMessage = rangeInvalid
    ? HILL_RANGE_COPY
    : noInverse
      ? NO_INVERSE_COPY
      : "";
  const settledMessage = useSettled(liveMessage, 400);
  const displayForm = useMemo(() => displayFormOf(entries), [entries]);
  // The static picture, for a key with no inverse, reads the first block of the text.
  const firstBlock = paddedBlock(
    Array.from(text)
      .filter((ch) => /[A-Za-z]/.test(ch))
      .join("")
      .toUpperCase(),
    size,
  );
  // Other characters in the text are dropped by the engine and by the picture.
  const textHasOther = /[^A-Za-z]/.test(text);

  // The trace of the Encrypt steps. It is built only for a key the engine accepts, and only in Encrypt mode, since
  // the trace builder makes encrypt steps. The memo keys on the key state, so the player keeps its place on a repaint.
  const trace = useMemo(
    () =>
      checked.check.ok && mode === "encrypt"
        ? buildHillTrace({ text, key: checked.form })
        : null,
    [checked, mode, text],
  );
  const characterCount = Array.from(text).length;
  const limitMessage =
    characterCount > PLAYER_CHAR_LIMIT
      ? `Only the first ${PLAYER_CHAR_LIMIT} characters are shown in the step player.`
      : null;
  // The Encrypt output for Open in the lab is the whole text. In Decrypt mode the typed text is the ciphertext.
  const labCiphertext = useMemo(() => {
    if (mode === "decrypt") return text;
    return checked.check.ok ? hillEncryptBlocks(text, checked.form) : null;
  }, [checked, mode, text]);
  // The decrypted text, for Decrypt mode, with the same character limit as the player.
  const decrypted = useMemo(() => {
    if (mode !== "decrypt" || !checked.check.ok) return null;
    const limited = Array.from(text).slice(0, PLAYER_CHAR_LIMIT).join("");
    return hillDecryptBlocks(limited, checked.form);
  }, [checked, mode, text]);

  // The page returns to its example. Used when a link that cannot be used arrives after the page has loaded.
  const resetToExample = () => {
    setMode("encrypt");
    setText(example.text);
    setSize(2);
    setKeys(DEFAULT_KEYS);
    setExampleId(example.id);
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
    const applied = applyHillPayload(read.payload);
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
    const linkSize: HillSize = state.key.length === 2 ? 2 : 3;
    // A key with no inverse makes no trace, so the page opens at the start with the explanation.
    const lookup =
      state.mode === "encrypt" && hillCheckKey(state.key).ok
        ? resolveStep(
            buildHillTrace({ text: state.text, key: state.key }),
            state.stepId,
          )
        : null;
    setMode(state.mode);
    setText(state.text);
    setSize(linkSize);
    setKeys((previous) => ({
      ...previous,
      [linkSize]: entriesOf(state.key),
    }));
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

  // The learner has changed what the page shows. A link in the address no longer describes it, so the address drops
  // s1 and a reload shows the page as it is now.
  const dropLink = useCallback(() => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }, [setFragment, noteOwnWrite]);

  // A change to the text, a key entry, the size, the mode or the example also clears the banner for a link.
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

  function changeEntry(row: number, column: number, value: number | null) {
    learnerChanged();
    setKeys((previous) => ({
      ...previous,
      [size]: previous[size].map((items, r) =>
        r === row
          ? items.map((item, c) => (c === column ? value : item))
          : items,
      ),
    }));
  }

  function changeSize(next: HillSize) {
    if (next === size) return;
    learnerChanged();
    setSize(next);
    setPlayerNonce((nonce) => nonce + 1);
  }

  // The 3 by 3 example sets the 3 by 3 key and the text ACT, the block UI-SPEC gives. The picture and the steps then
  // show ACT becomes POH.
  function loadThreeByThree() {
    learnerChanged();
    setSize(3);
    setKeys((previous) => ({ ...previous, 3: entriesOf(HILL_3_EXAMPLE_KEY) }));
    setText(HILL_3_EXAMPLE_BLOCK);
    setPlayerNonce((nonce) => nonce + 1);
  }
  // The 3 by 3 button replaces the learner's text and key, so it asks first when they have changed the example
  // (review A-15), as the example select does.
  const guardedReplace = (action: () => void) => {
    if (differsFromExample) {
      pendingResetRef.current = action;
      setResetOpen(true);
    } else {
      action();
    }
  };
  // The action a dialog confirms: the pending one, or the reset to the example.
  const confirmReset = () => {
    const action = pendingResetRef.current ?? (() => loadExample(example));
    pendingResetRef.current = null;
    action();
  };
  // Any dialog close drops a pending action, so a later Reset to example never runs an earlier choice.
  const setResetDialog = (open: boolean) => {
    if (!open) pendingResetRef.current = null;
    setResetOpen(open);
  };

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

  // The payload for Copy link. The break state is not part of the payload. A key that is not accepted has no
  // payload, so the button stays disabled with the reason.
  const buildShare = (): SharePayloadV1 | null =>
    checked.check.ok
      ? buildHillPayload({
          mode,
          stepId: stepRef.current || defaultStepId(mode),
          text,
          key: checked.form,
          sectionId: sectionInView(),
        })
      : null;
  const shareBlockedReason =
    text.length > HILL_SHARE_TEXT_LIMIT
      ? fillCopy(COPY_LINK_COPY.overShareLimit, {
          limit: HILL_SHARE_TEXT_LIMIT,
        })
      : COPY_LINK_COPY.blocked;

  const loadExample = (next: HillExample) => {
    learnerChanged();
    setExampleId(next.id);
    setText(next.text);
    setSize(2);
    setKeys(DEFAULT_KEYS);
    setMode("encrypt");
    setPlayerNonce((nonce) => nonce + 1);
  };

  return (
    <div className="hill-page">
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
          if (id !== example.id) return;
          guardedReplace(() => loadExample(example));
        }}
        differsFromExample={differsFromExample}
        onConfirmReset={confirmReset}
        resetOpen={resetOpen}
        setResetOpen={setResetDialog}
        acceptedUnverified={false}
        keyArea={
          <HillKeyArea
            size={size}
            entries={entries}
            noInverse={noInverse}
            onEntryChange={changeEntry}
          />
        }
        actions={
          <>
            <OpenInLab
              ciphertext={labCiphertext}
              page={CIPHER_PAGES.hill.name}
              unavailableReason={OPEN_IN_LAB_COPY.noKey}
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!addressHandled}
              blockedReason={shareBlockedReason}
              blockedTooLong={text.length > HILL_SHARE_TEXT_LIMIT}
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
          {HILL_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>
            <Tex math={HILL_MANIFEST.facts.formulaGeneral} displayMode />
            <Tex math={HILL_MANIFEST.facts.formulaDecrypt} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{HILL_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{HILL_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{HILL_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{HILL_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={HILL_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{HILL_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {HILL_MANIFEST.notes.map((note) => (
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
        <output className="hill-sr" aria-live="polite">
          {settledMessage}
        </output>
        <ToggleGroup
          aria-label="Key size"
          className="control-group"
          value={[String(size)]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "2") changeSize(2);
            if (next === "3") changeSize(3);
          }}
        >
          <Toggle value="2" className="control-group__item">
            2 by 2
          </Toggle>
          <Toggle value="3" className="control-group__item">
            3 by 3
          </Toggle>
        </ToggleGroup>
        {mode === "encrypt" && trace === null && (
          <MatrixSteps matrix={displayForm} block={firstBlock} invalid />
        )}
        <DeterminantPanel matrix={checked.form} />
        {mode === "decrypt" && decrypted !== null && (
          <p className="hill-page__output">{`Decrypted text: ${decrypted}`}</p>
        )}
        <button
          type="button"
          className="control-button hill-page__load-example"
          onClick={() => guardedReplace(loadThreeByThree)}
        >
          Load the 3 by 3 example
        </button>
        {trace !== null && (
          <Player
            key={playerNonce}
            trace={trace}
            listing={HILL_LISTING_LINES}
            modeLabel="Encrypt"
            keyLength={null}
            tapePaneIds={TAPE_PANE_IDS}
            outputPaneId={OUTPUT_PANE_ID}
            lineSize={16}
            renderViews={(step) => {
              const picture = hillPictureOf(step);
              return (
                <>
                  <PlayerStepBridge
                    step={step}
                    jumpTo={jumpTo}
                    onJumped={onJumped}
                    onStep={onStep}
                  />
                  {picture !== null && (
                    <MatrixSteps
                      matrix={picture.matrix}
                      block={picture.block}
                      filled={picture.filled}
                      activeRow={picture.activeRow}
                    />
                  )}
                </>
              );
            }}
          />
        )}
        {textHasOther && mode === "encrypt" && (
          <p className="hill-page__note">{BLOCK_CHARACTERS_COPY}</p>
        )}
        {limitMessage !== null && (
          <p className="hill-page__note">{limitMessage}</p>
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
        <ChangeOneLetter matrix={HILL_WORKING_KEY} block={HILL_WORKING_BLOCK} />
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
        <AttackMap rows={HILL_ATTACK_MAP} />
        <h3 className="hill-page__subheading">Known-plaintext solve</h3>
        <KnownPlaintextPanel key={size} size={size} text={HILL_WORKING_TEXT} />
        <h3 className="hill-page__subheading">Brute force over 2 by 2 keys</h3>
        <BruteForceNote />
      </section>
    </div>
  );
}
