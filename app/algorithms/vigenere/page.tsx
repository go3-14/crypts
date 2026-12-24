import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { NumberField } from "@base-ui/react/number-field";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { ANALYSIS_CHAR_LIMIT } from "../../engine/limits";
import {
  checkKey,
  decrypt,
  encrypt,
  lettersOf,
  type KeyCheck,
} from "../../engine/vigenere";
import { keyToString, reduceKey } from "../../analysis/columns";
import {
  meanIocByLength,
  suggestedLength,
  topLength,
} from "../../analysis/candidates";
import { repeatedSequences } from "../../analysis/kasiski";
import type { CiphertextOnlyResult } from "./attacks/ciphertextOnly";
import {
  knownPlaintext,
  type KnownPlaintextResult,
} from "./attacks/knownPlaintext";
import type { BruteForceResult } from "./attacks/bruteForce";
import type { AttackRun } from "../../attacks/types";
import { useAttack } from "../../workers/useAttack";
import { buildVigenereTrace } from "./trace";
import { vigenereLines } from "./listing";
import {
  ANALYSIS_EXAMPLE,
  EXAMPLES,
  SHORT_EXAMPLE,
  type Example,
  type ExampleSource,
} from "./examples";
import { VIGENERE_ATTACK_MAP, VIGENERE_RELIABILITY_LIMITS } from "./attack-map";
import { bruteTimeCopy, formatKeyCount } from "./bruteTime";
import { keyErrorMessage, textLimitMessage } from "./inputRules";
import {
  applyVigenerePayload,
  buildVigenerePayload,
  VIGENERE_SHARE_TEXT_LIMIT,
  type VigenereApplyResult,
} from "./share";
import type { SharePayloadV1 } from "../../share/codec";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CopyLink } from "../../share/CopyLink";
import { OPEN_IN_LAB_COPY, OpenInLab } from "../../share/OpenInLab";
import { CIPHER_PAGES } from "../../share/cipherPages";
import { COPY_LINK_COPY, fillCopy } from "../../share/copyLinkCopy";
import { PlayerStepBridge } from "../../share/PlayerStepBridge";
import { readLink, sectionInHash } from "../../share/readLink";
import { resolveStep } from "../../share/resolveStep";
import {
  SHARE_PARAM,
  readShareParam,
  useFragmentState,
  writeFragmentParams,
} from "../../share/useFragmentState";
import { useAddressLink } from "../../share/useAddressLink";
import { VIGENERE_MANIFEST } from "./manifest";
import { readLetter, TabulaRecta } from "./views/TabulaRecta";
import { ShiftView } from "./views/ShiftView";
import { LeakSection } from "../../ui/analysis/LeakSection";
import { Player } from "../../ui/player/Player";
import {
  InputPanel,
  type ExampleOption,
  type InputMode,
} from "../../ui/input/InputPanel";
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import {
  demoAnchor,
  AttackMap,
  DemoAnchor,
  attackMapAnchorIds,
} from "../../ui/attacks/AttackMap";
import { AttackRunner, type AttackMode } from "../../ui/attacks/AttackRunner";
import {
  RankedTable,
  type RankedCandidate,
  type RankedTableCopy,
} from "../../ui/attacks/RankedTable";
import { ReliabilityHint } from "./ui/ReliabilityHint";
import { KnownPlaintextView } from "./ui/KnownPlaintextView";
import { StatusBadge } from "../../ui/StatusBadge";
import { ROLE_TEX_COLOURS } from "../../ui/Tex";
import { Tex } from "../../ui/Tex";
import { findEntry } from "../../catalogue/catalogue";
import type { Step } from "../../trace/types";
import "./page.css";

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor (UI spec, Anchors).
// The section navigation still uses SECTIONS only.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(VIGENERE_ATTACK_MAP),
];

// The banner state the page shows above How it works.
// The step id prefix of this page's trace: "enc" or "dec" (trace.ts).
function defaultStepId(mode: InputMode): string {
  return mode === "decrypt" ? "dec/start" : "enc/start";
}

// The section a link scrolls to. The first section is the top of the page, so it is not scrolled to.
function scrollTargetOf(...candidates: (string | null)[]): string | null {
  for (const id of candidates) {
    if (id !== null && id !== SECTION_IDS[0] && HASH_IDS.includes(id))
      return id;
  }
  return null;
}

const DEFAULT_KEY = "CIPHER";
// The tapes the player shows, in row order: input, key, output.
const TAPE_PANE_IDS: readonly string[] = ["in", "key", "out"];
const OUTPUT_PANE_ID = "out";
// The words the attack runner shows on this page.
const RUNNER_COPY = {
  progressLabel: "Scoring key lengths: 0 of 20",
  resultNoun: "candidates",
  emptyBody:
    "Run the attack to rank candidate keys for this text. Results appear here.",
};
const KEY_SEARCH_LIMIT = 20;
const BRUTE_MAX_LENGTH = 12;
const BRUTE_LIVE_MAX = 5;
const DEBOUNCE_MS = 150;
const PREVIEW_LETTERS = 32;
// One key of a brute force progress snapshot: the best keys so far, highest score first.
type BruteSnapshotEntry = { key: string; score: number };
const NOTICE_CANCELLED =
  "Input changed, so the attack was cancelled. Run it again on the new text.";
const NOTICE_KEY_APPLIED = "Key applied. Run the attack again to compare.";
const ATTACK_KEYS = {
  ciphertextOnly: "ciphertext-only",
  knownPlaintext: "known-plaintext",
  bruteForce: "brute-force",
} as const;

// The live demos share one runner, so a link to one of them also selects its attack.
const DEMO_ATTACK: Readonly<Record<string, string>> = {
  [demoAnchor("column-frequency")]: ATTACK_KEYS.ciphertextOnly,
  [demoAnchor("known-plaintext")]: ATTACK_KEYS.knownPlaintext,
  [demoAnchor("brute-force")]: ATTACK_KEYS.bruteForce,
};

// The example selector needs only an id and a label for each example.
const EXAMPLE_OPTIONS: readonly ExampleOption[] = EXAMPLES.map((item) => ({
  id: item.id,
  label: item.label,
}));

// The source line under the text field, for an example that quotes a public text.
function exampleSourceLine(source: ExampleSource) {
  return (
    <>
      Source: {source.title} by {source.author}, {source.publisher}.{" "}
      {source.note}. {source.licence}. Retrieved {source.retrieved}.{" "}
      {source.url !== null ? (
        <a href={source.url} rel="noreferrer">
          Read the source
        </a>
      ) : null}
    </>
  );
}

// The words the ranked table shows on this page. The table itself is shared.
const RANKED_TABLE_COPY: RankedTableCopy = {
  keyColumn: "Key candidate",
  matchedLabel: "Matches the key you used",
  noMatchText: (closestRank, closestCorrect, keyLength) =>
    `None of these is the key you used. Closest: rank ${closestRank}, with ${closestCorrect} of ${keyLength} letters correct.`,
};

const ATTACK_MODES: readonly AttackMode[] = [
  {
    id: ATTACK_KEYS.ciphertextOnly,
    label: "Ciphertext only",
    controls: null,
  },
  { id: ATTACK_KEYS.knownPlaintext, label: "Known plaintext", controls: null },
  { id: ATTACK_KEYS.bruteForce, label: "Brute force", controls: null },
];

// Runs a generator to its end on the calling thread. The known plaintext match is O(length of the
// known text), so the live coverage label can use it directly.
function runNow<T>(run: AttackRun<T>): T {
  let step = run.next();
  while (!step.done) {
    step = run.next();
  }
  return step.value;
}

// The value after a delay. The first value is returned at once, so pre-rendering has the analysis.
function useDebounced<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

// True when the viewport matches. Starts false, so pre-rendering never reads window.
function useMediaMatch(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, [query]);
  return matches;
}

// The first ANALYSIS_CHAR_LIMIT code points of the text. The analysis never reads more.
function limitText(text: string): string {
  return Array.from(text).slice(0, ANALYSIS_CHAR_LIMIT).join("");
}

// The key letters as numbers 0 to 25.
function keyValues(key: string): number[] {
  return Array.from(key, (ch) => ch.charCodeAt(0) - 65);
}

// The candidate with the most letters equal to the reduced key, for the closest-match note.
function closestOf(
  candidates: readonly RankedCandidate[],
  reducedKey: string,
): { rank: number; correct: number } | null {
  let best: { rank: number; correct: number } | null = null;
  for (const candidate of candidates) {
    let correct = 0;
    for (let i = 0; i < reducedKey.length; i++) {
      if (candidate.key.charAt(i) === reducedKey.charAt(i)) {
        correct += 1;
      }
    }
    if (best === null || correct > best.correct) {
      best = { rank: candidate.rank, correct };
    }
  }
  return best;
}

const ASOF = findEntry("vigenere")?.asOf ?? "";

// The worked line with each number in its role colour: plaintext, key and ciphertext. The numbers
// are the same as the trace's worked formula; only their colour changes.
function roleFormula(step: Step): Step["formula"] {
  const reading = readLetter(step);
  if (step.formula === undefined || reading === null) {
    return step.formula;
  }
  const plain = `\\textcolor{${ROLE_TEX_COLOURS.plain}}{${reading.plainValue}}`;
  const key = `\\textcolor{${ROLE_TEX_COLOURS.key}}{${reading.keyValue}}`;
  const cipher = `\\textcolor{${ROLE_TEX_COLOURS.cipher}}{${reading.cipherValue}}`;
  const worked = reading.encrypting
    ? `(${plain} + ${key}) \\bmod 26 = ${cipher}`
    : `(${cipher} - ${key}) \\bmod 26 = ${plain}`;
  return { general: step.formula.general, worked };
}

export default function VigenerePage() {
  const idBase = useId();
  const [mode, setMode] = useState<InputMode>("encrypt");
  const [text, setText] = useState(ANALYSIS_EXAMPLE.plaintext);
  const [keyRaw, setKeyRaw] = useState(DEFAULT_KEY);
  const [exampleId, setExampleId] = useState(ANALYSIS_EXAMPLE.id);
  const [lastValidKey, setLastValidKey] = useState(DEFAULT_KEY);
  const [resetOpen, setResetOpenState] = useState(false);
  // The example the learner picked from the list, waiting for confirmation when input would be lost.
  const [pendingExampleId, setPendingExampleId] = useState<string | null>(null);
  const [attackMode, setAttackMode] = useState<string>(
    ATTACK_KEYS.ciphertextOnly,
  );
  const [runMode, setRunMode] = useState<string | null>(null);
  const [knownText, setKnownText] = useState("THE");
  const [knownStart, setKnownStart] = useState(1);
  // The key length the known-plaintext attack assumes. Null follows the suggested length from the text.
  const [knownKeyLength, setKnownKeyLength] = useState<number | null>(null);
  const [bruteLength, setBruteLength] = useState(1);
  const [attackNotice, setAttackNotice] = useState<string | null>(null);
  const [acceptedUnverified, setAcceptedUnverified] = useState(false);
  const [view, setView] = useState<"tabula" | "shift">("tabula");
  // Share link (SITE-04). The fragment is read after mount; a restored link replaces the input once.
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
  // The step a restored link names, and whether the address still carries a link.
  const linkStepRef = useRef<string | null>(null);
  const linkInAddressRef = useRef(false);
  const [measuredKeysPerSecond, setMeasuredKeysPerSecond] = useState<
    number | null
  >(null);
  const attack = useAttack();
  const runStartRef = useRef(0);
  const narrow = useMediaMatch("(max-width: 639px)");

  const keyCheck: KeyCheck = useMemo(() => checkKey(keyRaw), [keyRaw]);
  // Every visual keeps the last valid key while the typed key is invalid.
  const effectiveKey = keyCheck.ok ? keyCheck.key : lastValidKey;
  const trace = useMemo(
    () => buildVigenereTrace({ mode, text, key: effectiveKey }),
    [mode, text, effectiveKey],
  );
  const listing = useMemo(() => vigenereLines(mode), [mode]);
  // The ciphertext the attacks read: encrypted from the plaintext, or the text itself in decrypt.
  const analysedText = useMemo(
    () =>
      mode === "encrypt"
        ? encrypt(limitText(text), effectiveKey)
        : limitText(text),
    [mode, text, effectiveKey],
  );
  // The whole ciphertext for Open in the lab: the output in Encrypt mode, the typed text in Decrypt mode. An
  // invalid key makes no ciphertext here, so the hand-off is disabled (the visuals keep the last valid key).
  const labCiphertext = useMemo(() => {
    if (mode === "decrypt") return text;
    return keyCheck.ok ? encrypt(text, keyCheck.key) : null;
  }, [mode, text, keyCheck]);
  const letters = useMemo(() => lettersOf(analysedText), [analysedText]);
  const debouncedLetters = useDebounced(letters, DEBOUNCE_MS);
  const repeats = useMemo(
    // Every repeat up to the cap is passed on, so the table's Show all control reaches them.
    () => repeatedSequences(debouncedLetters, { minLength: 3, maxRows: 50 }),
    [debouncedLetters],
  );
  const scores = useMemo(
    () => meanIocByLength(debouncedLetters, KEY_SEARCH_LIMIT),
    [debouncedLetters],
  );
  const suggested = useMemo(() => suggestedLength(scores), [scores]);
  const top = useMemo(() => topLength(scores), [scores]);
  // An attacker does not know the key length: the assumed length is the suggested one unless edited.
  const assumedLength = knownKeyLength ?? suggested ?? 1;

  const example =
    EXAMPLES.find((item) => item.id === exampleId) ?? ANALYSIS_EXAMPLE;
  const exampleText =
    mode === "decrypt" && example.ciphertext !== undefined
      ? example.ciphertext
      : example.plaintext;
  const differsFromExample = text !== exampleText || keyRaw !== example.key;

  // Any change to the text, key, mode, example or attack settings makes a shown result stale. A run in
  // progress is cancelled and keeps its notice. A finished, cancelled or failed result goes back to idle.
  const invalidateRun = useCallback(() => {
    if (attack.state.status === "running") {
      attack.reset();
      setAttackNotice(NOTICE_CANCELLED);
      return;
    }
    if (attack.state.status !== "idle") {
      attack.reset();
    }
    setAttackNotice(null);
  }, [attack]);

  // Opens the link in the address, or reads a plain section id. A payload that does not check keeps the
  // page's example and says why. A link that arrives after the page has loaded replaces the learner's
  // edits, as opening it in a new tab would. A section the link names is scrolled to, unless a banner is
  // shown, in which case the banner is scrolled to first.
  const resetToExample = () => {
    setMode("encrypt");
    setText(ANALYSIS_EXAMPLE.plaintext);
    setKeyRaw(DEFAULT_KEY);
    setExampleId(ANALYSIS_EXAMPLE.id);
    setLastValidKey(DEFAULT_KEY);
    setPendingExampleId(null);
    setAcceptedUnverified(false);
    setJumpTo(null);
    setPlayerNonce((previous) => previous + 1);
  };
  const openTarget = (target: string) => {
    const attackOfDemo = DEMO_ATTACK[target];
    if (attackOfDemo !== undefined) setAttackMode(attackOfDemo);
    setScrollTo(target);
  };
  const applyAddress = (fromNavigation: boolean) => {
    const read = readLink(readShareParam(window.location.hash));
    linkInAddressRef.current = read.kind !== "none";
    const addressSection = sectionInHash(window.location.hash, HASH_IDS);
    if (read.kind === "none") {
      linkStepRef.current = null;
      const target = scrollTargetOf(addressSection);
      if (target !== null) openTarget(target);
      return;
    }
    linkStepRef.current = null;
    if (read.kind === "bad") {
      if (fromNavigation) resetToExample();
      setBanner(bannerOf(read.reason));
      return;
    }
    const applied: VigenereApplyResult = applyVigenerePayload(read.payload);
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
    const { state, key: restoredKey } = applied;
    const lookup = resolveStep(
      buildVigenereTrace({
        mode: state.mode,
        text: state.text,
        key: restoredKey,
      }),
      state.stepId,
    );
    setMode(state.mode);
    setText(state.text);
    setKeyRaw(state.key);
    setLastValidKey(restoredKey);
    setAcceptedUnverified(false);
    setPlayerNonce((previous) => previous + 1);
    setJumpTo(lookup.index);
    stepRef.current = lookup.id;
    linkStepRef.current = lookup.id;
    if (lookup.exact) {
      setBanner(null);
      const target = scrollTargetOf(addressSection);
      if (target !== null) openTarget(target);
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
  // address drops s1, and a reload shows the page as it is now.
  const dropLink = useCallback(() => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }, [setFragment, noteOwnWrite]);

  // A change to the text, key, mode or example also clears the banner for a link.
  function learnerChanged() {
    dropLink();
    setBanner(null);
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

  // Scrolls to a section a link named, in code, once. The section buttons never write the address.
  useEffect(() => {
    if (scrollTo === null) return;
    setScrollTo(null);
    document.getElementById(scrollTo)?.scrollIntoView({ block: "start" });
  }, [scrollTo]);

  // The payload for Copy link. It is null while the key does not check, and a text longer than the
  // schema allows never reaches encodeShare, so the control says why.
  const buildShare = (): SharePayloadV1 | null => {
    if (!keyCheck.ok) return null;
    return buildVigenerePayload({
      mode,
      stepId: stepRef.current || defaultStepId(mode),
      text,
      key: keyRaw,
    });
  };
  const shareBlockedReason =
    text.length > VIGENERE_SHARE_TEXT_LIMIT
      ? fillCopy(COPY_LINK_COPY.overShareLimit, {
          limit: VIGENERE_SHARE_TEXT_LIMIT,
        })
      : COPY_LINK_COPY.blocked;

  // The dialog closes without a pending example, so a later Reset applies the current example.
  function setResetOpen(open: boolean) {
    setResetOpenState(open);
    if (!open) {
      setPendingExampleId(null);
    }
  }

  // Switching mode carries the current output across as the new input. Encrypt then decrypt is then
  // a round trip: the ciphertext of the text becomes the text to decrypt.
  function onModeChange(next: InputMode) {
    if (next === mode) {
      return;
    }
    learnerChanged();
    invalidateRun();
    const output =
      mode === "encrypt"
        ? encrypt(text, effectiveKey)
        : decrypt(text, effectiveKey);
    setText(output);
    setMode(next);
  }

  function onTextChange(next: string) {
    learnerChanged();
    invalidateRun();
    setText(next);
  }

  function onKeyChange(next: string) {
    learnerChanged();
    invalidateRun();
    setKeyRaw(next);
    setAcceptedUnverified(false);
    const check = checkKey(next);
    if (check.ok) {
      setLastValidKey(check.key);
    }
  }

  function applyExample(item: Example) {
    learnerChanged();
    invalidateRun();
    setExampleId(item.id);
    setText(
      mode === "decrypt" && item.ciphertext !== undefined
        ? item.ciphertext
        : item.plaintext,
    );
    setKeyRaw(item.key);
    setLastValidKey(item.key);
    setAcceptedUnverified(false);
  }

  function onConfirmReset() {
    const chosen =
      EXAMPLES.find((item) => item.id === pendingExampleId) ?? example;
    applyExample(chosen);
    setResetOpen(false);
  }

  // Choosing an example uses the same confirmation as Reset when typed input would be lost.
  function requestExample(id: string) {
    const next = EXAMPLES.find((item) => item.id === id);
    if (next === undefined) {
      return;
    }
    if (differsFromExample) {
      setPendingExampleId(id);
      setResetOpenState(true);
    } else {
      applyExample(next);
    }
  }

  // The key with its repeat removed: the key the attack should recover in encrypt mode.
  const reducedKey = keyToString(reduceKey(keyValues(effectiveKey)));

  // Use this key: the candidate becomes the key. It counts as verified only when encrypt mode
  // finds it equal to the key used.
  function useCandidate(candidate: string) {
    learnerChanged();
    invalidateRun();
    const matched = mode === "encrypt" && candidate === reducedKey;
    setKeyRaw(candidate);
    setLastValidKey(candidate);
    setAcceptedUnverified(!matched);
    setAttackNotice(NOTICE_KEY_APPLIED);
  }

  // The warning is about the key's shortest repeating unit: a key repeated past the limit is found.
  const keyTooLong = reducedKey.length > KEY_SEARCH_LIMIT;
  const lengthMessage = textLimitMessage(Array.from(text).length);

  // The attack controls.
  const knownLetters = lettersOf(knownText);
  const knownMax = Math.max(1, letters.length - knownLetters.length + 1);
  let coverage: KnownPlaintextResult | null = null;
  let coverageError: string | null = null;
  if (knownLetters.length > 0 && knownStart >= 1 && knownStart <= knownMax) {
    try {
      coverage = runNow(
        knownPlaintext({
          ciphertext: analysedText,
          known: knownLetters,
          start: knownStart,
          keyLength: assumedLength,
        }),
      );
    } catch (error) {
      coverageError =
        error instanceof Error ? error.message : "Check the known text.";
    }
  }
  // A BigInt, so the count is exact at every length the page offers (26 to the power of 12 is above 2^53).
  const bruteCount = BigInt(26) ** BigInt(bruteLength);
  const bruteLive = bruteLength <= BRUTE_LIVE_MAX;

  const keyOk = keyCheck.ok;
  const hasLetters = letters.length > 0;

  // Why Run is disabled. Every disabled state gives a reason, so the learner knows what to change.
  function disabledReasonFor(): string | null {
    if (!keyOk) {
      return "Fix the key to run the attack.";
    }
    if (!hasLetters) {
      return "Enter at least one letter from A to Z to run the attack.";
    }
    if (attackMode === ATTACK_KEYS.knownPlaintext && coverage === null) {
      return (
        coverageError ?? "Enter a known text that fits in the analysed letters."
      );
    }
    if (attackMode === ATTACK_KEYS.bruteForce && letters.length < 2) {
      return "Enter at least two letters to run brute force.";
    }
    if (attackMode === ATTACK_KEYS.bruteForce && !bruteLive) {
      return `Brute force runs live up to ${BRUTE_LIVE_MAX} letters. The time for longer keys is shown in the controls.`;
    }
    return null;
  }
  const disabledReason = disabledReasonFor();
  const runnable = disabledReason === null;

  function runAttack(id: string) {
    if (!runnable) {
      return;
    }
    setAttackNotice(null);
    setRunMode(id);
    runStartRef.current = performance.now();
    if (id === ATTACK_KEYS.ciphertextOnly) {
      attack.start("vigenere/ciphertext-only", {
        ciphertext: analysedText,
        seed: 1,
      });
    } else if (id === ATTACK_KEYS.knownPlaintext) {
      attack.start("vigenere/known-plaintext", {
        ciphertext: analysedText,
        known: knownLetters,
        start: knownStart,
        keyLength: assumedLength,
      });
    } else {
      attack.start("vigenere/brute-force", {
        ciphertext: analysedText,
        keyLength: bruteLength,
      });
    }
  }

  // A completed brute force run sets this browser's speed, measured from start to done.
  useEffect(() => {
    if (attack.state.status === "done" && runMode === ATTACK_KEYS.bruteForce) {
      const result = attack.state.result as BruteForceResult;
      const seconds = (performance.now() - runStartRef.current) / 1000;
      if (seconds > 0) {
        setMeasuredKeysPerSecond(result.keysTried / seconds);
      }
    }
  }, [attack.state.status, attack.state.result, runMode]);

  const shownResult =
    attack.state.status === "done" || attack.state.status === "cancelled";
  const resultIsCurrent = runMode === attackMode && shownResult;
  const ciphertextResult =
    resultIsCurrent && runMode === ATTACK_KEYS.ciphertextOnly
      ? (attack.state.result as CiphertextOnlyResult | null)
      : null;
  const bruteResult =
    resultIsCurrent && runMode === ATTACK_KEYS.bruteForce
      ? (attack.state.result as BruteForceResult | null)
      : null;
  const knownResult =
    resultIsCurrent && runMode === ATTACK_KEYS.knownPlaintext
      ? (attack.state.result as KnownPlaintextResult | null)
      : null;

  // A cancelled brute force run keeps the best keys from its last progress snapshot, marked partial.
  const bruteSnapshot =
    resultIsCurrent &&
    runMode === ATTACK_KEYS.bruteForce &&
    attack.state.status === "cancelled"
      ? ((attack.state.progress?.snapshot as BruteSnapshotEntry[] | null) ?? [])
      : null;
  const partialCandidates: RankedCandidate[] | null =
    bruteSnapshot === null
      ? null
      : bruteSnapshot.map((entry, index) => ({
          rank: index + 1,
          key: entry.key,
          score: entry.score,
          preview: decrypt(analysedText, entry.key).slice(0, PREVIEW_LETTERS),
        }));

  const candidates: readonly RankedCandidate[] =
    ciphertextResult?.candidates ??
    bruteResult?.candidates ??
    partialCandidates ??
    [];
  const encryptMatch =
    mode === "encrypt"
      ? candidates.find((candidate) => candidate.key === reducedKey)
      : undefined;
  const closest =
    mode === "encrypt" && encryptMatch === undefined
      ? closestOf(candidates, reducedKey)
      : null;

  const resultCount = ciphertextResult
    ? ciphertextResult.candidates.length
    : bruteResult
      ? bruteResult.candidates.length
      : null;

  function renderResult() {
    if (ciphertextResult) {
      return (
        <>
          <ReliabilityHint
            reliability={ciphertextResult.reliability}
            letterCount={ciphertextResult.letterCount}
            limits={VIGENERE_RELIABILITY_LIMITS}
          />
          <RankedTable
            candidates={candidates}
            matchedRank={encryptMatch?.rank ?? null}
            closestRank={closest?.rank ?? null}
            closestCorrect={closest?.correct ?? null}
            keyLength={effectiveKey.length}
            copy={RANKED_TABLE_COPY}
            onUseKey={useCandidate}
          />
        </>
      );
    }
    if (bruteResult) {
      return (
        <RankedTable
          candidates={candidates}
          matchedRank={null}
          closestRank={null}
          closestCorrect={null}
          keyLength={effectiveKey.length}
          copy={RANKED_TABLE_COPY}
          onUseKey={useCandidate}
        />
      );
    }
    if (partialCandidates !== null && partialCandidates.length > 0) {
      return (
        <>
          <p className="attack-runner__partial-note">
            These are the best keys tried before the run stopped. The true key
            may not be among them.
          </p>
          <RankedTable
            candidates={partialCandidates}
            matchedRank={null}
            closestRank={null}
            closestCorrect={null}
            keyLength={effectiveKey.length}
            copy={RANKED_TABLE_COPY}
            onUseKey={useCandidate}
          />
        </>
      );
    }
    if (knownResult) {
      return (
        <KnownPlaintextView
          result={knownResult}
          usedKey={mode === "encrypt" ? reducedKey : null}
        />
      );
    }
    return null;
  }

  // The mode-specific controls, shown inside the runner.
  const modes: readonly AttackMode[] = ATTACK_MODES.map((item) => ({
    ...item,
    controls: controlsFor(item.id),
  }));

  function controlsFor(id: string): ReactNode {
    if (id === ATTACK_KEYS.ciphertextOnly) {
      return (
        <div className="attack-controls">
          <p className="attack-controls__note">
            Searches key lengths 1 to 20, then ranks keys for the most likely
            lengths.
          </p>
          {keyTooLong ? (
            <p className="attack-controls__warn">
              {`This key's shortest repeating unit has ${reducedKey.length} letters. The attack searches lengths up to 20, so it will not find it.`}
            </p>
          ) : null}
        </div>
      );
    }
    if (id === ATTACK_KEYS.knownPlaintext) {
      return (
        <div className="attack-controls">
          <label className="field-label" htmlFor={`${idBase}-known`}>
            Known plaintext
          </label>
          <input
            id={`${idBase}-known`}
            className="known-text-field mono"
            value={knownText}
            placeholder="THE"
            spellCheck={false}
            onChange={(event) => {
              invalidateRun();
              setKnownText(
                event.target.value.toUpperCase().replace(/[^A-Z]/g, ""),
              );
            }}
          />
          <NumberFieldControl
            id={`${idBase}-start`}
            label="Start position"
            value={knownStart}
            min={1}
            max={knownMax}
            onChange={(value) => {
              invalidateRun();
              setKnownStart(value);
            }}
          />
          <NumberFieldControl
            id={`${idBase}-assumed`}
            label="Key length to assume"
            value={assumedLength}
            min={1}
            max={KEY_SEARCH_LIMIT}
            onChange={(value) => {
              invalidateRun();
              setKnownKeyLength(value);
            }}
          />
          <p className="attack-controls__note">
            The attacker does not know the key length. The default is the
            suggested length from the text, and the attack uses the length you
            set here.
          </p>
          <p className="attack-controls__note" aria-live="polite">
            {coverage !== null
              ? coverage.label
              : (coverageError ??
                "Enter a known text that fits in the analysed letters.")}
          </p>
        </div>
      );
    }
    return (
      <div className="attack-controls">
        <NumberFieldControl
          id={`${idBase}-length`}
          label="Key length to try"
          value={bruteLength}
          min={1}
          max={BRUTE_MAX_LENGTH}
          onChange={(value) => {
            invalidateRun();
            setBruteLength(value);
          }}
        />
        <p className="attack-controls__note">
          {`26^${bruteLength} = ${formatKeyCount(bruteCount)} keys`}
        </p>
        {bruteLive ? null : (
          <p className="attack-controls__note">
            {bruteTimeCopy(bruteCount, measuredKeysPerSecond)}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="vigenere-page">
      <InputPanel
        mode={mode}
        onModeChange={onModeChange}
        text={text}
        onTextChange={onTextChange}
        keyRaw={keyRaw}
        onKeyChange={onKeyChange}
        keyMessage={
          keyCheck.ok ? null : keyErrorMessage(keyCheck.error, lastValidKey)
        }
        keyLetterCount={keyCheck.ok ? keyCheck.key.length : lastValidKey.length}
        analysedLetters={lettersOf(limitText(text)).length}
        limitMessage={lengthMessage}
        examples={EXAMPLE_OPTIONS}
        selectedExampleId={exampleId}
        exampleSourceNote={
          example.source.url !== null ? exampleSourceLine(example.source) : null
        }
        onSelectExample={requestExample}
        differsFromExample={differsFromExample}
        onConfirmReset={onConfirmReset}
        resetOpen={resetOpen}
        setResetOpen={setResetOpen}
        acceptedUnverified={acceptedUnverified}
        actions={
          <OpenInLab
            ciphertext={labCiphertext}
            page={CIPHER_PAGES.vig.name}
            unavailableReason={OPEN_IN_LAB_COPY.noKey}
          />
        }
      />
      {lengthMessage !== null ? (
        <p className="vigenere-page__notice">{lengthMessage}</p>
      ) : null}
      <CopyLink
        buildPayload={buildShare}
        pending={!addressHandled}
        blockedReason={shareBlockedReason}
        blockedTooLong={text.length > VIGENERE_SHARE_TEXT_LIMIT}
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
          {VIGENERE_MANIFEST.summary.join(" ")}
        </p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>
            <Tex math={VIGENERE_MANIFEST.facts.formulaGeneral} displayMode />
            <Tex math={VIGENERE_MANIFEST.facts.formulaDecrypt} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{VIGENERE_MANIFEST.facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{VIGENERE_MANIFEST.facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{VIGENERE_MANIFEST.facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{VIGENERE_MANIFEST.facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={VIGENERE_MANIFEST.facts.securityStatus}
              asOf={ASOF}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{VIGENERE_MANIFEST.facts.quantum}</dd>
        </dl>
        <div className="notes">
          {VIGENERE_MANIFEST.notes.map((note) => (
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
        {keyOk ? null : (
          <output className="vigenere-page__banner">
            {`Showing results for the last valid key: ${lastValidKey}`}
          </output>
        )}
        <Player
          key={playerNonce}
          trace={trace}
          listing={listing}
          modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
          keyLength={effectiveKey.length}
          tapePaneIds={TAPE_PANE_IDS}
          outputPaneId={OUTPUT_PANE_ID}
          lineSize={16}
          workedFormula={roleFormula}
          renderViews={(step, _index, letterStep) => (
            <>
              <PlayerStepBridge
                step={step}
                jumpTo={jumpTo}
                onJumped={onJumped}
                onStep={onStep}
              />
              <div className={`views views--${view}`}>
                <div className="views__control">
                  <ToggleGroup
                    aria-label="View"
                    className="control-group"
                    value={[view]}
                    onValueChange={(values) => {
                      const next = values[0];
                      if (next === "tabula" || next === "shift") {
                        setView(next);
                      }
                    }}
                  >
                    <Toggle value="tabula" className="control-group__item">
                      Tabula recta
                    </Toggle>
                    <Toggle value="shift" className="control-group__item">
                      Shift view
                    </Toggle>
                  </ToggleGroup>
                </div>
                <div className="views__tabula">
                  <TabulaRecta step={step} letterStep={letterStep} />
                </div>
                <div className="views__shift">
                  <ShiftView step={step} letterStep={letterStep} />
                </div>
              </div>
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
        <DemoAnchor rowIds={["kasiski", "ioc-by-length"]}>
          <LeakSection
            letters={debouncedLetters}
            repeats={repeats}
            scores={scores}
            suggested={suggested}
            top={top}
            keyLength={suggested ?? 1}
            onUseKey={useCandidate}
            narrow={narrow}
          />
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
        <AttackMap rows={VIGENERE_ATTACK_MAP} />
        <DemoAnchor
          rowIds={["column-frequency", "known-plaintext", "brute-force"]}
        >
          <AttackRunner
            title="Run an attack on this ciphertext"
            copy={RUNNER_COPY}
            modes={modes}
            selectedMode={attackMode}
            onModeChange={(next) => {
              setAttackMode(next);
            }}
            runnable={runnable}
            disabledReason={disabledReason}
            state={attack.state}
            notice={attackNotice}
            progressUnit={
              attackMode === ATTACK_KEYS.bruteForce ? "keys tried" : "steps"
            }
            topResult={candidates[0]?.key ?? null}
            onRun={runAttack}
            onCancel={attack.cancel}
            renderResult={renderResult}
            resultCount={resultCount}
            footer={
              <button
                type="button"
                className="link-button"
                onClick={() => requestExample(SHORT_EXAMPLE.id)}
              >
                Load a too-short example
              </button>
            }
          />
        </DemoAnchor>
      </section>
    </div>
  );
}

// A labelled number field with the page's bounds, for the attack controls.
function NumberFieldControl({
  id,
  label,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="number-field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <NumberField.Root
        id={id}
        value={value}
        min={min}
        max={max}
        onValueChange={(next) => {
          if (next !== null) {
            onChange(Math.min(max, Math.max(min, Math.round(next))));
          }
        }}
      >
        <NumberField.Group className="number-field__group">
          <NumberField.Decrement
            className="number-field__step"
            aria-label={`Less ${label}`}
          >
            −
          </NumberField.Decrement>
          <NumberField.Input className="number-field__input mono" />
          <NumberField.Increment
            className="number-field__step"
            aria-label={`More ${label}`}
          >
            +
          </NumberField.Increment>
        </NumberField.Group>
      </NumberField.Root>
    </div>
  );
}
