// The Enigma page (/ciphers/enigma). The frame is the rail fence frame: the input panel with the key area in its
// slot, section navigation, then the four sections (Overview, How it works, What it leaks, How it breaks). The route
// draws the algorithm header and the page body, so this page draws neither. It is safe to render in Node at build
// time: nothing here touches window, storage or a Worker during render. The share restore runs in an effect.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  enigmaEncrypt,
  enigmaLetters,
  enigmaPressKey,
  type EnigmaPress,
  type EnigmaSettings,
  type EnigmaStage,
  type RotorName,
} from "../../engine/enigma";
import { findEntry, type CatalogueEntry } from "../../catalogue/catalogue";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { InputPanel, type InputMode } from "../../ui/input/InputPanel";
import { ReplaceDialog } from "../../ui/input/ReplaceDialog";
import { Player } from "../../ui/player/Player";
import { StatusBadge } from "../../ui/StatusBadge";
import { AttackMap, attackMapAnchorIds } from "../../ui/attacks/AttackMap";
import {
  BreakSource,
  type BreakSourceValue,
} from "../../ui/attacks/BreakSource";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
import { CopyLink } from "../../share/CopyLink";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { useAddressLink } from "../../share/useAddressLink";
import { readLink, sectionInHash } from "../../share/readLink";
import { readShareParam, useFragmentState } from "../../share/useFragmentState";
import type { SharePayloadV1 } from "../../share/codec";
import "../../ui/algorithm/sections.css";
import "./page.css";
import { ENIGMA_EXAMPLES, type EnigmaExample } from "./examples";
import { ENIGMA_LINES } from "./listing";
import { ENIGMA_MANIFEST } from "./manifest";
import { ENIGMA_ATTACK_MAP } from "./attack-map";
import { ENIGMA_PRACTICE, ENIGMA_PRACTICE_HIDDEN_SETTINGS } from "./practice";
import { aboutChecksText, PUBLISHED_WORKED_MESSAGE } from "./checks";
import { buildEnigmaTrace, limitMessageOf } from "./trace";
import {
  buildEnigmaPayload,
  applyEnigmaPayload,
  ENIGMA_SHARE_TEXT_LIMIT,
} from "./share";
import { formatEnigmaKeyForm } from "./keyForm";
import {
  buildPageSettings,
  fieldsOf,
  type PageSettingsErrors,
  type PageSettingsFields,
} from "./settings";
import { EnigmaKeyArea } from "./ui/EnigmaKeyArea";
import { MoreSettings } from "./ui/EnigmaSettings";
import { LetterButtons } from "./ui/EnigmaLetters";
import { SignalPath } from "./ui/SignalPath";
import { RotorWindows } from "./ui/RotorWindows";
import { DoubleStepExample, type DoubleStepJump } from "./ui/DoubleStepExample";
import { FivePresses } from "./leak/FivePresses";
import { CribPanel } from "./ui/breaks/CribPanel";
import { StagedSearchPanel } from "./ui/breaks/StagedSearchPanel";

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(ENIGMA_ATTACK_MAP),
];

const SUMMARY_LEAK =
  "No letter maps to itself. The reflector never wires a letter to itself, so the path never returns the letter it started from. The same letter pressed again usually gives a different output, because the rotors have moved. An output can repeat.";
const INTRO_BREAK =
  "Two attacks. Crib dragging is done by hand first, and then the search runs. The search assumes the rings are AAA and handles up to 4 plugboard pairs.";
const PRACTICE_SOURCE_LINE =
  "Pride and Prejudice, chapter 35, Project Gutenberg eBook 1342. The settings are not shown.";
// The line under the key fields while they hold an invalid value. The output keeps the last valid key, and says so.
export const KEY_INVALID_LINK =
  "Fix the key first. No link is made with this key.";
const GIVE_UP_COPY = {
  button: "Give up and show the practice key",
  title: "Show the practice key?",
  body: "The key will be shown, so this text is no longer a puzzle.",
  confirm: "Show the key",
  cancel: "Keep trying",
};
const EXAMPLE_OPTIONS = ENIGMA_EXAMPLES.map((example) => ({
  id: example.id,
  label: example.label,
}));
// The stages of one press, in the order the letter passes them. Used to draw the path before any letter is pressed.
const STAGE_ORDER: readonly EnigmaStage[] = [
  "plugboard-in",
  "right-forward",
  "middle-forward",
  "left-forward",
  "reflector",
  "left-back",
  "middle-back",
  "right-back",
  "plugboard-out",
];
// The tape shows the letters only: the signal path is drawn as the picture above it, not as a tape.
const TAPE_PANE_IDS = ["in", "out"];
const OUTPUT_PANE_ID = "out";

const ENTRY: CatalogueEntry | undefined = findEntry("enigma");
const ASOF = ENTRY?.asOf ?? "";

// The letter number and stage a trace step belongs to. "enc/c3/s5" is the fifth stage of the third letter.
// "enc/start" is before any letter (0, 0) and the closing step is after all of them.
export function stepPosition(id: string): {
  letter: number;
  stage: number;
  end: boolean;
} {
  const match = /^enc\/c(\d+)\/s(\d+)$/.exec(id);
  if (match !== null) {
    return { letter: Number(match[1]), stage: Number(match[2]), end: false };
  }
  return { letter: 0, stage: 0, end: id === "enc" };
}

export interface LetterPress {
  letter: string;
  press: EnigmaPress;
  // The window the rotors start from for this press.
  windowBefore: string;
}

// Each press from the window the one before it left, as enigmaEncrypt steps, for the message up to the player limit.
export function pressesOf(
  settings: EnigmaSettings,
  text: string,
): LetterPress[] {
  const letters = Array.from(enigmaLetters(text)).slice(0, PLAYER_CHAR_LIMIT);
  const presses: LetterPress[] = [];
  let window = settings.window;
  for (const letter of letters) {
    const press = enigmaPressKey({ ...settings, window }, letter);
    presses.push({ letter, press, windowBefore: window });
    window = press.windowAfter;
  }
  return presses;
}

// The trace step index of the first stage of each letter, in letter order.
export function letterStarts(trace: {
  length: number;
  at: (i: number) => { id: string };
}): number[] {
  const starts: number[] = [];
  for (let i = 0; i < trace.length; i++) {
    const position = stepPosition(trace.at(i).id);
    if (
      !position.end &&
      position.letter === starts.length + 1 &&
      position.stage === 1
    ) {
      starts.push(i);
    }
  }
  return starts;
}

function sourceLine(example: EnigmaExample): string {
  return `Source: ${example.source}`;
}

function sameSettings(a: EnigmaSettings, b: EnigmaSettings): boolean {
  return formatEnigmaKeyForm(a) === formatEnigmaKeyForm(b);
}

export default function EnigmaPage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(ENIGMA_EXAMPLES[0]?.plaintext ?? "");
  const [exampleId, setExampleId] = useState<EnigmaExample["id"]>("working");
  const [fields, setFields] = useState<PageSettingsFields>(() =>
    fieldsOf(ENIGMA_EXAMPLES[0]?.settings ?? ENIGMA_PRACTICE_HIDDEN_SETTINGS),
  );
  // The last settings that checked, which the output uses while a field holds an invalid value.
  const [shown, setShown] = useState<EnigmaSettings>(
    ENIGMA_EXAMPLES[0]?.settings ?? ENIGMA_PRACTICE_HIDDEN_SETTINGS,
  );
  const [resetOpen, setResetOpen] = useState(false);
  const [playerNonce, setPlayerNonce] = useState(0);
  const [breakSource, setBreakSource] = useState<BreakSourceValue>("practice");
  const [giveUpOpen, setGiveUpOpen] = useState(false);
  const [givenUp, setGivenUp] = useState(false);
  const [banner, setBanner] = useState<BannerState | null>(null);
  const { ready, setValue: setFragment } = useFragmentState();
  // A link is in the address until the learner changes the page; then it is dropped from the address.
  const linkInAddressRef = useRef(false);
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  // The action the replace dialog confirms, when a control other than Reset to example opened it.
  const pendingResetRef = useRef<(() => void) | null>(null);

  const built = buildPageSettings(fields);
  const errors: PageSettingsErrors = built.ok ? {} : built.errors;
  const example =
    ENIGMA_EXAMPLES.find((item) => item.id === exampleId) ??
    ENIGMA_EXAMPLES[0]!;
  const differsFromExample =
    text !== example.plaintext ||
    mode !== "encrypt" ||
    !sameSettings(shown, example.settings);
  const letters = enigmaLetters(text).length;
  const limitMessage = limitMessageOf(text);
  const trace = useMemo(
    () => buildEnigmaTrace({ text, settings: shown, mode }),
    [text, shown, mode],
  );
  const starts = useMemo(() => letterStarts(trace), [trace]);
  const presses = useMemo(() => pressesOf(shown, text), [shown, text]);
  // The ciphertext of the learner's text: the output in encrypt mode, the text itself in decrypt mode.
  const ciphertextNow = useMemo(() => {
    if (mode === "decrypt") return text;
    if (letters === 0) return "";
    return enigmaEncrypt(text, shown);
  }, [mode, text, shown, letters]);
  // While a field holds an invalid value the output keeps the last valid key. Copy link and Open in the lab stop
  // then, so the learner never takes a result for a key the fields no longer show.
  const keyInvalid = !built.ok;
  const practiceText = ENIGMA_PRACTICE.ciphertext;
  const breakText = breakSource === "practice" ? practiceText : ciphertextNow;
  const breakKey = `${breakSource}|${breakText}`;

  const learnerChanged = () => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    setFragment(null);
    noteOwnWrite();
  };
  // Records a change to the fields and keeps the output on the last valid settings.
  const update = (next: PageSettingsFields) => {
    learnerChanged();
    setBanner(null);
    setFields(next);
    const result = buildPageSettings(next);
    if (result.ok) setShown(result.settings);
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
  const loadExample = (next: EnigmaExample) => {
    setMode("encrypt");
    setText(next.plaintext);
    setFields(fieldsOf(next.settings));
    setShown(next.settings);
    setExampleId(next.id);
    setGivenUp(false);
    setBanner(null);
    setPlayerNonce((nonce) => nonce + 1);
  };
  const changeBreakSource = (next: BreakSourceValue) => {
    setBreakSource(next);
    setGivenUp(false);
  };
  // The double step example sets rotors I, II and III, window ADU and the message AAA, and starts the player.
  const showDoubleStep = (jump: DoubleStepJump) => {
    learnerChanged();
    setBanner(null);
    setMode(jump.mode);
    setText(jump.message);
    setFields(fieldsOf(jump.settings));
    setShown(jump.settings);
    setPlayerNonce((nonce) => nonce + 1);
  };

  // The action a dialog confirms: the pending one, or the reset to the current example.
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
  // A control that would replace the learner's text or key asks first, when they have changed the example.
  const guardedReplace = (action: () => void) => {
    if (differsFromExample) {
      pendingResetRef.current = action;
      setResetOpen(true);
    } else {
      action();
    }
  };

  // Restores a shared link when the page loads, and again when the address changes to another link (a pasted link,
  // Back and Forward). A link that does not check keeps the example and says why. The break is never restored: a link
  // carries the ciphertext and the settings only.
  const applyAddress = () => {
    // An address can name a section or a demo with no link in it, so the target is set before the link is read.
    setScrollTo(sectionInHash(window.location.hash, HASH_IDS));
    const read = readLink(readShareParam(window.location.hash));
    if (read.kind === "none") return;
    if (read.kind === "bad") {
      setBanner(bannerOf(read.reason));
      return;
    }
    const applied = applyEnigmaPayload(read.payload);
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
    // The link holds the ciphertext, so it opens in decrypt mode: the output is the text it decrypts to.
    setMode("decrypt");
    setText(state.ciphertext);
    setFields(fieldsOf(state.settings));
    setShown(state.settings);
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
    ciphertext: ciphertextNow,
    settings: shown,
    stepId: "enc/start",
    sectionId: null,
  };
  const buildShare = (): SharePayloadV1 | null =>
    keyInvalid ||
    letters === 0 ||
    ciphertextNow.length > ENIGMA_SHARE_TEXT_LIMIT
      ? null
      : buildEnigmaPayload(shareState);
  const shareBlocked = keyInvalid
    ? KEY_INVALID_LINK
    : letters === 0
      ? "Enter some letters to copy a link."
      : ciphertextNow.length > ENIGMA_SHARE_TEXT_LIMIT
        ? `A link holds at most ${ENIGMA_SHARE_TEXT_LIMIT} characters. Shorten the text to copy a link.`
        : null;

  // The picture of the step the player is on: the current letter of the current trace step.
  const renderPicture = (stepId: string) => {
    const position = stepPosition(stepId);
    if (position.letter === 0 && !position.end) {
      return (
        <>
          <SignalPath
            letterIn=""
            letterOut=""
            steps={STAGE_ORDER.map((stage) => ({ stage, letter: "" }))}
            activeIndex={-1}
            position={0}
            total={presses.length}
          />
          <RotorWindows window={shown.window} order={shown.order} />
        </>
      );
    }
    const number = position.end ? presses.length : position.letter;
    const pressed = presses[number - 1];
    if (pressed === undefined) return null;
    const activeIndex = position.end ? -1 : position.stage - 1;
    return (
      <>
        <SignalPath
          letterIn={pressed.letter}
          letterOut={pressed.press.output}
          steps={pressed.press.steps}
          activeIndex={activeIndex}
          position={number}
          total={presses.length}
        />
        <RotorWindows window={pressed.press.windowAfter} order={shown.order} />
      </>
    );
  };

  return (
    <div className="enigma-page">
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
          const next = ENIGMA_EXAMPLES.find((item) => item.id === id);
          if (next === undefined) return;
          guardedReplace(() => loadExample(next));
        }}
        differsFromExample={differsFromExample}
        onConfirmReset={confirmReset}
        resetOpen={resetOpen}
        setResetOpen={setResetDialog}
        acceptedUnverified={false}
        keyArea={
          <>
            <EnigmaKeyArea
              window={fields.window}
              error={errors.window ?? null}
              onChange={(index, letter) => {
                const window = [...fields.window];
                window[index] = letter;
                update({ ...fields, window });
              }}
            />
            <MoreSettings
              rotors={fields.rotors}
              rings={fields.rings}
              plugboard={fields.plugboard}
              errors={{ rotors: errors.rotors, plugboard: errors.plugboard }}
              onRotor={(index, rotor: RotorName) => {
                const rotors = [...fields.rotors];
                rotors[index] = rotor;
                update({ ...fields, rotors });
              }}
              onRing={(index, letter) => {
                const rings = [...fields.rings];
                rings[index] = letter;
                update({ ...fields, rings });
              }}
              onPlugboard={(plugboard) => update({ ...fields, plugboard })}
            />
            {keyInvalid ? (
              <p className="enigma-page__stale label-muted">
                {`The output uses the last valid key, ${formatEnigmaKeyForm(shown)}. Fix the field to update it.`}
              </p>
            ) : null}
          </>
        }
        actions={
          <>
            <OpenInLab
              ciphertext={keyInvalid ? null : ciphertextNow}
              page={CIPHER_PAGES.enigma.name}
              unavailableReason={
                keyInvalid ? OPEN_IN_LAB_COPY.noKey : OPEN_IN_LAB_COPY.noText
              }
            />
            <CopyLink
              buildPayload={buildShare}
              pending={!ready}
              blockedReason={shareBlocked ?? undefined}
              blockedTooLong={ciphertextNow.length > ENIGMA_SHARE_TEXT_LIMIT}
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
          {ENIGMA_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>{ENIGMA_MANIFEST.facts.formulaGeneral}</dd>
          <dt>Key</dt>
          <dd>{ENIGMA_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{ENIGMA_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{ENIGMA_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{ENIGMA_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={ENIGMA_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{ENIGMA_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {ENIGMA_MANIFEST.notes.map((note) => (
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
        <Player
          key={playerNonce}
          trace={trace}
          listing={ENIGMA_LINES}
          modeLabel={mode === "decrypt" ? "Decrypt" : "Encrypt"}
          keyLength={null}
          tapePaneIds={TAPE_PANE_IDS}
          outputPaneId={OUTPUT_PANE_ID}
          renderViews={(step) => (
            <div className="enigma-page__picture">
              {renderPicture(step.id)}
              <LetterButtons starts={starts} />
            </div>
          )}
        />
        <DoubleStepExample
          onShow={(jump) => guardedReplace(() => showDoubleStep(jump))}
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
        <p className="page-section__summary">{SUMMARY_LEAK}</p>
        <FivePresses />
        <div className="notes">
          <Collapsible.Root className="note">
            <Collapsible.Trigger className="note__trigger">
              About the checks
            </Collapsible.Trigger>
            <Collapsible.Panel className="note__body">
              <p>{aboutChecksText(PUBLISHED_WORKED_MESSAGE)}</p>
            </Collapsible.Panel>
          </Collapsible.Root>
        </div>
      </section>

      <section
        id="how-it-breaks"
        className="page-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
        <AttackMap rows={ENIGMA_ATTACK_MAP} />
        <p className="page-section__summary">{INTRO_BREAK}</p>
        <div className="enigma-page__source">
          <BreakSource
            value={breakSource}
            text={breakText}
            onChange={changeBreakSource}
          />
          {breakSource === "practice" ? (
            <p className="enigma-page__source-line">{PRACTICE_SOURCE_LINE}</p>
          ) : null}
        </div>
        <CribPanel key={`crib|${breakKey}`} ciphertext={breakText} />
        <StagedSearchPanel
          key={`staged|${breakKey}`}
          ciphertext={breakText}
          source={breakSource}
          inputPairs={shown.plugPairs.length}
          practice={ENIGMA_PRACTICE_HIDDEN_SETTINGS}
          givenUp={givenUp}
        />
        {breakSource === "practice" ? (
          <div className="enigma-page__give-up">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setGiveUpOpen(true)}
            >
              {GIVE_UP_COPY.button}
            </button>
          </div>
        ) : null}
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
