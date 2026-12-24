// The AES page: the Overview, the input panel, the cipher player (round strip, Show each byte, operations,
// picture, transport and the dependency card), the key schedule, the flip one bit panel, and the last two
// sections: What it leaks (the counter sample, plan 14) and How it breaks (the attacks, plan 19). The
// page passes values only; it computes no leak sample and runs no attack itself.
import {
  Fragment,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  NR_BY_KEY_SIZE,
  decryptStates,
  type AesKeySize,
} from "../../engine/aes";
import { findEntry } from "../../catalogue/catalogue";
import { Player, type StepExplanation } from "../../ui/player/Player";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import type { Step, Trace } from "../../trace/types";
import { AES_DEFAULT_EXAMPLE } from "./examples";
import { AES_DECRYPT_LISTING, AES_ENCRYPT_LISTING } from "./listing";
import { AES_KEY_ROWS } from "./keyRows";
import { AES_MANIFEST } from "./manifest";
import {
  baseOperationId,
  hexByte,
  lastValidBlockSentence,
  type AesDirection,
} from "./copy";
import { workedFormulaFor, type FormulaValues } from "./formula";
import {
  counterFor,
  explainStep,
  headerFor,
  namesFor,
  outputOf,
  roundOfId,
} from "./playerText";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
  type AesGranularity,
} from "./trace";
import { AFTER_PANE, BEFORE_PANE } from "./links";
import { AesInputPanel, type AesSourceLine } from "./ui/AesInputPanel";
import {
  changeKeySize,
  checkKey,
  checkPlaintext,
  displayBytes,
  exampleById,
  stateForExample,
  type AesFieldState,
  type AesMode,
  type LastValidKey,
} from "./ui/aesInputState";
import type { SharePayloadV1 } from "../../share/codec";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { CopyLink } from "../../share/CopyLink";
import { PlayerStepBridge } from "../../share/PlayerStepBridge";
import { readLink, sectionInHash } from "../../share/readLink";
import { attackMapAnchorIds } from "../../ui/attacks/AttackMap";
import { AES_ATTACK_MAP } from "./attack-map";
import { resolveStep } from "../../share/resolveStep";
import {
  SHARE_PARAM,
  readShareParam,
  useFragmentState,
  writeFragmentParams,
} from "../../share/useFragmentState";
import { useAddressLink } from "../../share/useAddressLink";
import {
  applyAesPayload,
  buildAesPayload,
  granularityOf,
  hexOf,
  type AesApplyResult,
  type AesShareState,
} from "./share";
import { AesAttacks } from "./ui/AesAttacks";
import { Avalanche } from "./ui/Avalanche";
import { DECRYPT_ANALYSIS_NOTE } from "./ui/analysisNote";
import { ByteSelectionProvider } from "./ui/byteSelection";
import {
  CipherVisuals,
  CipherWorked,
  type GranularityResume,
} from "./ui/CipherVisuals";
import { columnOf, rowOf } from "./ui/example";
import { FiniteFieldNote } from "./ui/FiniteFieldNote";
import { KeySchedule, type KeyJumpRequest } from "./ui/KeySchedule";
import { RoundStructureNote } from "./ui/RoundStructureNote";
import { WhatItLeaks } from "./ui/WhatItLeaks";
import "./ui/aes.css";
import "./ui/page.css";

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor (UI spec, Anchors).
// sectionInView below still reads SECTION_IDS only, so the section navigation tracks sections alone.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(AES_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view. It is the section
// navigation's margin with room to spare, so the section the learner is reading is the one copied.
const SECTION_IN_VIEW_PX = 160;

// The example notes end with this claim. The input panel adds it again when the output matches, so the
// page passes the source alone and the claim is never shown twice or shown when it does not hold.
const MATCH_CLAIM = " Matches the published result.";

// The AES tracer has no tape panes, so the player shows no tape window (UI spec, Cipher player).
const NO_TAPES: readonly string[] = [];
const OUTPUT_PANE_ID = "after";
const ASOF = findEntry("aes")?.asOf ?? "";

// Parses an even-length hex string of the published example. Anything else is a programming error.
function hexToBytes(hex: string): Uint8Array {
  if (!/^(?:[0-9a-fA-F]{2})*$/.test(hex)) {
    throw new RangeError(`not an even-length hex string: ${hex}`);
  }
  return Uint8Array.from(hex.match(/../g) ?? [], (pair) =>
    Number.parseInt(pair, 16),
  );
}

// What the trace is built from. The key and the block are the last valid values: a typed value that
// does not check is never used, and the results keep the last valid pair until the input is valid.
interface Session {
  mode: AesMode;
  input: AesFieldState;
  block: Uint8Array;
  // The filler bytes at the end of the block, from the last valid typed plaintext (D-08). Zero for a block that
  // came from a ciphertext or a decryption, whose bytes are not padding.
  filler: number;
  key: LastValidKey;
}

const INITIAL_SESSION: Session = {
  mode: "encrypt",
  input: stateForExample(
    AES_DEFAULT_EXAMPLE,
    { plaintextFormat: "hex", keyFormat: "hex" },
    "encrypt",
  ),
  block: hexToBytes(AES_DEFAULT_EXAMPLE.plaintextHex),
  filler: 0,
  key: {
    keySize: AES_DEFAULT_EXAMPLE.keySize,
    keyBytes: hexToBytes(AES_DEFAULT_EXAMPLE.keyHex),
  },
};

// The section in view, for a link: the last section whose top has reached the margin. Read from the
// layout only when Copy link is pressed or shown, never during server rendering.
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
    if (id !== null && id !== SECTION_IDS[0] && HASH_IDS.includes(id))
      return id;
  }
  return null;
}

// The input fields a restored link shows. The key is shown as hex, whatever format it was in, and the
// key is the last valid key, so the results follow the restored pair.
function fieldsFromShare(
  state: AesShareState,
  keyBytes: Uint8Array,
): AesFieldState {
  return {
    plaintextFormat: state.inputFormat,
    plaintextText: state.inputText,
    keyFormat: "hex",
    keyText: displayBytes(keyBytes, "hex").text,
    keySize: state.keySize,
    exampleId: null,
    lastValid: { keySize: state.keySize, keyBytes },
  };
}

// The banner state the page shows above How it works.
// The trace of one session at one granularity. Encrypt and decrypt build the same kind of trace (D-06).
function traceOf(
  mode: AesMode,
  key: Uint8Array,
  block: Uint8Array,
  granularity: AesGranularity,
): Trace {
  const input = { key, block, granularity };
  return mode === "decrypt"
    ? buildAesDecryptTrace(input)
    : buildAesEncryptTrace(input);
}

// The numbers of one grid pane of a step. A pending cell stays null. A missing pane gives no values.
function numbersOf(step: Step, paneId: string): (number | null)[] {
  const pane = step.panes.find((candidate) => candidate.id === paneId);
  if (pane === undefined || pane.kind !== "grid") {
    return [];
  }
  return pane.cells.map((cell) => (typeof cell === "number" ? cell : null));
}

// The worked formula of a step, from the engine's own values. The byte is byte 0 at operation level,
// and the byte or column of the step in byte mode. A line is shown only when the engine agrees with the
// step's output (formula.ts). The start has no formula, and a step with a pending byte it needs has none.
// The worked formula for the example byte the learner selected (or the step's byte). The matrix row and
// the column come from that byte, so the worked step and the picture explain one byte.
function formulaOf(
  step: Step,
  direction: AesDirection,
  example: number,
): Step["formula"] {
  const id = step.line.id;
  const base = baseOperationId(id);
  if (base === "load") {
    return undefined;
  }
  const isMix = base === "mix" || base === "inv-mix";
  const isArk = base === "ark" || base === "ark0";
  const before = numbersOf(step, BEFORE_PANE);
  const after = numbersOf(step, AFTER_PANE);
  const target = example;
  const round = roundOfId(step.id) ?? 0;
  const keyCells = isArk ? numbersOf(step, "key") : [];
  const input = before[target];
  const output = after[target];
  const key = isArk ? (keyCells[16 * round + target] ?? null) : null;
  const firstOfColumn = 4 * columnOf(target);
  const column = isMix ? before.slice(firstOfColumn, firstOfColumn + 4) : null;
  const complete =
    typeof input === "number" &&
    typeof output === "number" &&
    (!isArk || typeof key === "number") &&
    (column === null || column.every((cell) => typeof cell === "number"));
  if (!complete) {
    return undefined;
  }
  const values: FormulaValues = {
    input,
    key,
    output,
    row: rowOf(target),
    ...(column === null ? {} : { column: column as number[] }),
  };
  const result = workedFormulaFor(id, values, direction);
  if (result === null) {
    return undefined;
  }
  return result.worked === null
    ? { general: result.general }
    : { general: result.general, worked: result.worked };
}

// Writes the power of two in a sentence as a superscript, so 2^64 reads as 2 to the 64 (the manifest
// keeps plain text, and this only changes how the page shows it).
function withPowers(text: string): ReactNode {
  return text.split(/(2\^\d+)/).map((part, index) => {
    const match = /^2\^(\d+)$/.exec(part);
    if (match?.[1] === undefined) {
      return <Fragment key={index}>{part}</Fragment>;
    }
    return (
      <Fragment key={index}>
        2<sup>{match[1]}</sup>
      </Fragment>
    );
  });
}

// The AES page. The trace is derived from the session with useMemo, and the page keeps no copy of it.
export default function AesPage() {
  const idBase = useId();
  const [session, setSession] = useState<Session>(INITIAL_SESSION);
  // Show each byte (plan 25): one step per operation, or one per byte or column. Both traces are built
  // from the session, so the toggle can show both lengths and the player moves to the counterpart step.
  const [granularity, setGranularity] = useState<AesGranularity>("operation");
  // Set by the toggle, and cleared once the new player has moved to the counterpart step.
  const [resume, setResume] = useState<GranularityResume | null>(null);
  // The AddRoundKey link asks the key schedule for a round. The nonce makes each click a new request.
  const [keyJump, setKeyJump] = useState<KeyJumpRequest | null>(null);
  // Share link (SITE-04). The fragment is read after mount; a restored link replaces the session once.
  const { ready, setValue: setFragment } = useFragmentState();
  const [banner, setBanner] = useState<BannerState | null>(null);
  // Bumped on each restore, so the player mounts on the restored trace.
  const [playerNonce, setPlayerNonce] = useState(0);
  // The step a restored link moves the player to, until the player has moved.
  const [jumpTo, setJumpTo] = useState<number | null>(null);
  // The section a link names, scrolled to once the restored page is shown.
  const [scrollTo, setScrollTo] = useState<string | null>(null);
  // The step the player is on, kept for Copy link without re-rendering the page on each step.
  const stepRef = useRef("");
  // The step a restored link names, and whether the address still carries that link.
  const linkStepRef = useRef<string | null>(null);
  const linkInAddressRef = useRef(false);
  const { mode, block, key, filler } = session;
  const direction: AesDirection = mode;
  const nr = NR_BY_KEY_SIZE[key.keySize];
  // The key as hex, and the key bytes rebuilt from that hex. A key that is typed again with the same value
  // keeps the same bytes object, so the leak sample is not recomputed and the attacks see no new input.
  const keyHex = useMemo(
    () => Array.from(key.keyBytes, hexByte).join(""),
    [key.keyBytes],
  );
  const sectionKeyBytes = useMemo(() => hexToBytes(keyHex), [keyHex]);
  const operationTrace = useMemo(
    () => traceOf(mode, key.keyBytes, block, "operation"),
    [mode, key, block],
  );
  const byteTrace = useMemo(
    () => traceOf(mode, key.keyBytes, block, "byte"),
    [mode, key, block],
  );
  const trace = granularity === "byte" ? byteTrace : operationTrace;
  // The plaintext the views below the player analyse (C-1, W-1). They always work on the encryption of
  // the plaintext. In Encrypt that is the padded input block. In Decrypt the input is a ciphertext, and
  // the plaintext is the decryption the player shows, so Decrypt and Encrypt give the same views for the
  // same plaintext, and switching mode does not change them.
  const plaintext = useMemo(
    () =>
      mode === "encrypt" ? block : decryptStates(key.keyBytes, block).output,
    [mode, key, block],
  );
  // The one short line the views show in Decrypt, so the learner knows they are not for the decryption above.
  const analysisNote = mode === "decrypt" ? DECRYPT_ANALYSIS_NOTE : null;

  // Opens the link in the address, or reads a plain section id. A link that does not check keeps the
  // example and says why. A link that arrives after the page has loaded replaces the learner's edits,
  // as opening it in a new tab would. A section named by the link is scrolled to, unless a banner is
  // shown, in which case the banner is scrolled to first.
  const resetToExample = () => {
    setSession(INITIAL_SESSION);
    setGranularity("operation");
    setResume(null);
    setJumpTo(null);
    setPlayerNonce((previous) => previous + 1);
  };
  const applyAddress = (fromNavigation: boolean) => {
    const read = readLink(readShareParam(window.location.hash));
    linkInAddressRef.current = read.kind !== "none";
    const addressSection = sectionInHash(window.location.hash, HASH_IDS);
    if (read.kind === "none") {
      linkStepRef.current = null;
      const target = scrollTargetOf(addressSection);
      if (target !== null) setScrollTo(target);
      return;
    }
    linkStepRef.current = null;
    if (read.kind === "bad") {
      if (fromNavigation) resetToExample();
      setBanner(bannerOf(read.reason));
      return;
    }
    const applied: AesApplyResult = applyAesPayload(read.payload);
    if (!applied.ok) {
      if (fromNavigation) resetToExample();
      if (applied.reason === "wrong-cipher") {
        // The page the link belongs to, from the shared map, so the banner names it for any cipher.
        const target = CIPHER_PAGES[read.payload.a];
        const href = `${target.route}#${writeFragmentParams(new Map([[SHARE_PARAM, read.fragment]]))}`;
        setBanner(bannerOf("wrong-cipher", { page: target.name, href }));
      } else {
        setBanner(bannerOf("cannot-read"));
      }
      return;
    }
    const { state, block, keyBytes } = applied;
    const granularity = granularityOf(state.stepId);
    const lookup = resolveStep(
      traceOf(state.mode, keyBytes, block, granularity),
      state.stepId,
    );
    const shared = checkPlaintext(
      state.inputText,
      state.inputFormat,
      state.mode,
    );
    setSession({
      mode: state.mode,
      input: fieldsFromShare(state, keyBytes),
      block,
      filler: shared.ok ? shared.filler : 0,
      key: { keySize: state.keySize, keyBytes },
    });
    setGranularity(granularity);
    setResume(null);
    setPlayerNonce((previous) => previous + 1);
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
  // Reads the address on load, on hashchange, and on router navigation. The page's own dropLink writes
  // are excluded through noteOwnWrite, so dropping s1 never restores anything.
  // Copy link waits until this page has handled the address, so a copy never takes the example's link
  // before a shared link is restored. Pending stays true until the first address check has run.
  const [addressHandled, setAddressHandled] = useState(false);
  const { noteOwnWrite } = useAddressLink(ready, (fromNavigation) => {
    applyAddress(fromNavigation);
    setAddressHandled(true);
  });

  // The learner has changed what the page shows. A link in the address no longer describes it, so the
  // address drops s1 and a reload shows the page as it is now, not the old link.
  const dropLink = useCallback(() => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }, [setFragment, noteOwnWrite]);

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

  // Scrolls to a section a link named, in code, once. The section buttons never write the address.
  useEffect(() => {
    if (scrollTo === null) return;
    setScrollTo(null);
    document.getElementById(scrollTo)?.scrollIntoView({ block: "start" });
  }, [scrollTo]);

  // The payload for Copy link. It is null while the typed plaintext or key does not check; the control
  // then says why. The section comes from the layout at the time of the press.
  const buildShare = (): SharePayloadV1 | null => {
    const plain = checkPlaintext(
      session.input.plaintextText,
      session.input.plaintextFormat,
      mode,
    );
    const typedKey = checkKey(
      session.input.keyText,
      session.input.keyFormat,
      session.input.keySize,
    );
    if (!plain.ok || !typedKey.ok) return null;
    return buildAesPayload({
      mode,
      stepId: stepRef.current || `${mode === "decrypt" ? "dec" : "enc"}/start`,
      inputText: session.input.plaintextText,
      inputFormat: session.input.plaintextFormat,
      keySize: session.input.keySize,
      keyHex: hexOf(typedKey.bytes),
      sectionId: sectionInView(),
    });
  };

  // A typed value updates the input. The block changes only when the plaintext checks, and the key
  // changes only when it is valid, so a failed check keeps the last valid value.
  const onInputChange = (next: AesFieldState) => {
    dropLink();
    setBanner(null);
    setSession((previous) => {
      const check = checkPlaintext(
        next.plaintextText,
        next.plaintextFormat,
        previous.mode,
      );
      return {
        mode: previous.mode,
        input: next,
        block: check.ok ? check.block : previous.block,
        filler: check.ok ? check.filler : previous.filler,
        key: next.lastValid ?? previous.key,
      };
    });
  };

  // Changing mode. A field that checks in the mode the learner leaves carries its output across as the new
  // input (the WR-08 rule), so the valid value is not lost. A field that does not check is kept as typed,
  // with its error, and the results keep the last valid block (W-4). The block changes only when the typed
  // text checks in the new mode, which is then the input the player uses.
  const onModeChange = (next: AesMode) => {
    if (next === mode) {
      return;
    }
    dropLink();
    setBanner(null);
    const typedNow = checkPlaintext(
      session.input.plaintextText,
      session.input.plaintextFormat,
      mode,
    );
    const typedNext = checkPlaintext(
      session.input.plaintextText,
      session.input.plaintextFormat,
      next,
    );
    const output = outputOf(operationTrace);
    setSession((previous) => {
      if (typedNow.ok && output !== null) {
        const shown = displayBytes(
          Uint8Array.from(output),
          previous.input.plaintextFormat,
        );
        return {
          mode: next,
          input: {
            ...previous.input,
            plaintextText: shown.text,
            plaintextFormat: shown.format,
          },
          block: Uint8Array.from(output),
          filler: 0,
          key: previous.key,
        };
      }
      return {
        ...previous,
        mode: next,
        block: typedNext.ok ? typedNext.block : previous.block,
        filler: typedNext.ok ? typedNext.filler : previous.filler,
      };
    });
  };

  // The input panel loads an example through onChange, which already carries it. Nothing else
  // follows from choosing one, so the page has nothing to do here.
  const onExampleChange = () => undefined;

  // The toggle changes the trace and remounts the player. The step it was on is kept for the new player
  // to move to (plan 25: place-keeping).
  const onGranularityChange = useCallback(
    (next: AesGranularity, fromStepId: string) => {
      setGranularity(next);
      setResume({ stepId: fromStepId });
    },
    [],
  );
  const onResumed = useCallback(() => setResume(null), []);
  const onOpenKeySchedule = useCallback((round: number) => {
    setKeyJump((previous) => ({
      round,
      nonce: (previous?.nonce ?? 0) + 1,
    }));
  }, []);
  // The How it breaks switch to AES-128 follows the same key size rule as the input panel (changeKeySize).
  const onAttackKeySize = (size: AesKeySize) => {
    onInputChange(changeKeySize(session.input, size, mode).state);
  };

  const example = exampleById(session.input.exampleId);
  const plaintextCheck = checkPlaintext(
    session.input.plaintextText,
    session.input.plaintextFormat,
    mode,
  );
  const output = outputOf(operationTrace);
  const sourceLine: AesSourceLine | null =
    example === undefined
      ? null
      : {
          text: example.source.note.replace(MATCH_CLAIM, ""),
          matches:
            output !== null &&
            output.map(hexByte).join("") ===
              (mode === "encrypt"
                ? example.ciphertextHex
                : example.plaintextHex),
        };

  const header = (step: Step, index: number, lastIndex: number) =>
    [
      headerFor(direction, step, nr),
      counterFor(index, lastIndex, step.id),
    ] as const;

  // The finite field note is shown only where the field arithmetic is the operation (MixColumns and
  // InvMixColumns), and the round-level pair only on the last round's AddRoundKey. The field note is
  // always in the Overview.
  const explain = (step: Step): StepExplanation => {
    const sentences = explainStep(direction, step, nr);
    const base = baseOperationId(step.line.id);
    const isMix = base === "mix" || base === "inv-mix";
    const round = sentences.round;
    if (round === null && !isMix) {
      return { happens: sentences.happens, purpose: sentences.purpose };
    }
    return {
      happens: sentences.happens,
      purpose: sentences.purpose,
      extra: (
        <>
          {round !== null ? (
            <section className="aes-round-pair" aria-label="This round">
              <p>{round.happens}</p>
              <p>{round.purpose}</p>
            </section>
          ) : null}
          {isMix ? <FiniteFieldNote /> : null}
        </>
      ),
    };
  };

  const listing =
    mode === "decrypt" ? AES_DECRYPT_LISTING : AES_ENCRYPT_LISTING;
  // A name is shown only where the pseudocode line does not already say it (the SubBytes line names
  // SubBytes, so the label would repeat the line and wrap). The AddRoundKey and Start lines get one.
  const names = Object.fromEntries(
    Object.entries(namesFor(direction, listing)).filter(
      ([id, name]) =>
        !(listing.find((line) => line.id === id)?.code ?? "").includes(name),
    ),
  );

  const renderViews = (step: Step, index: number): ReactNode => (
    <>
      <PlayerStepBridge
        step={step}
        jumpTo={jumpTo}
        onJumped={onJumped}
        onStep={onStep}
      />
      <CipherVisuals
        trace={trace}
        step={step}
        index={index}
        direction={direction}
        nr={nr}
        granularity={granularity}
        operationSteps={operationTrace.length}
        byteSteps={byteTrace.length}
        onGranularityChange={onGranularityChange}
        resume={resume}
        onResumed={onResumed}
        onOpenKeySchedule={onOpenKeySchedule}
        // Decrypt reads a ciphertext, which is never padded, so it has no filler (the Encrypt input is padded).
        filler={mode === "encrypt" ? filler : 0}
      />
    </>
  );

  return (
    <div className="aes-page">
      <SectionNav sections={SECTIONS} />

      <section
        id="overview"
        className="page-section aes-section"
        aria-labelledby={`${idBase}-overview`}
      >
        <h2 id={`${idBase}-overview`} className="heading">
          Overview
        </h2>
        <p className="aes-section__summary">{AES_MANIFEST.summary.join(" ")}</p>
        <dl className="aes-facts">
          <dt>Formula</dt>
          <dd className="aes-facts__formula">
            <Tex math={AES_MANIFEST.facts.formulaGeneral} displayMode />
            <Tex math={AES_MANIFEST.facts.formulaDecrypt} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{AES_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{AES_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{AES_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{AES_MANIFEST.facts.inputRule}</dd>
          {AES_MANIFEST.notes.map((note) => (
            <Fragment key={note.title}>
              <dt>{note.title}</dt>
              <dd>{note.body}</dd>
            </Fragment>
          ))}
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={AES_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{withPowers(AES_MANIFEST.facts.quantum)}</dd>
        </dl>
        <div className="aes-notes">
          <RoundStructureNote nr={nr} />
          <FiniteFieldNote />
        </div>
      </section>

      <section
        id="how-it-works"
        className="page-section aes-section"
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
        <ToggleGroup
          aria-label="Mode"
          className="control-group aes-mode"
          value={[mode]}
          onValueChange={(values) => {
            const next = values[0];
            if (next === "encrypt" || next === "decrypt") {
              onModeChange(next);
            }
          }}
        >
          <Toggle value="encrypt" className="control-group__item">
            Encrypt
          </Toggle>
          <Toggle value="decrypt" className="control-group__item">
            Decrypt
          </Toggle>
        </ToggleGroup>
        <AesInputPanel
          state={session.input}
          mode={mode}
          onChange={onInputChange}
          onExampleChange={onExampleChange}
          sourceLine={sourceLine}
        />
        {plaintextCheck.ok ? null : (
          <p className="aes-stale-note" data-testid="aes-stale-block">
            {lastValidBlockSentence(direction, displayBytes(block, "hex").text)}
          </p>
        )}
        <CopyLink buildPayload={buildShare} pending={!addressHandled} />
        <ByteSelectionProvider>
          <Player
            key={`${mode}-${key.keySize}-${granularity}-${playerNonce}`}
            trace={trace}
            shiftBySegment
            listing={listing}
            names={names}
            modeLabel={mode === "decrypt" ? "Decrypt" : "Encrypt"}
            keyLength={null}
            tapePaneIds={NO_TAPES}
            outputPaneId={OUTPUT_PANE_ID}
            header={header}
            explain={explain}
            keyRows={AES_KEY_ROWS}
            showHappens={false}
            renderWorked={(step) => (
              <CipherWorked
                step={step}
                formulaFor={(current, example) =>
                  formulaOf(current, direction, example)
                }
              />
            )}
            renderViews={renderViews}
          />
        </ByteSelectionProvider>
        <h3 className="heading">Key schedule</h3>
        <KeySchedule
          keyBytes={key.keyBytes}
          keySize={key.keySize}
          direction={direction}
          jumpRequest={keyJump}
        />
        <Avalanche
          cipherKey={key.keyBytes}
          plaintext={plaintext}
          keySize={key.keySize}
          analysisNote={analysisNote}
        />
      </section>

      <section id="what-it-leaks" className="page-section aes-section">
        <WhatItLeaks keyBytes={sectionKeyBytes} keySize={key.keySize} />
      </section>

      <section id="how-it-breaks" className="page-section aes-section">
        <AesAttacks
          keyBytes={sectionKeyBytes}
          keyHex={keyHex}
          keySize={key.keySize}
          plaintext={plaintext}
          analysisNote={analysisNote}
          onKeySizeChange={onAttackKeySize}
        />
      </section>
    </div>
  );
}
