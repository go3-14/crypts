import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { findEntry } from "../../catalogue/catalogue";
import {
  BadLinkBanner,
  bannerOf,
  type BannerState,
} from "../../share/BadLinkBanner";
import { CIPHER_PAGES } from "../../share/cipherPages";
import type { SharePayloadV1 } from "../../share/codec";
import { CopyLink } from "../../share/CopyLink";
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
import { SectionNav, type SectionItem } from "../../ui/algorithm/SectionNav";
import {
  AttackMap,
  DemoAnchor,
  attackMapAnchorIds,
} from "../../ui/attacks/AttackMap";
import { Player } from "../../ui/player/Player";
import { showBytes } from "../../ui/input/byteFields";
import { byteString } from "../../ui/reused-pad/byteText";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import type { Step } from "../../trace/types";
import type { Rc4Size } from "../../engine/rc4";
import { RC4_ATTACK_MAP } from "./attack-map";
import {
  checkInput,
  exampleInput,
  switchSize,
  type Rc4Input,
} from "./inputState";
import { RC4_LISTING } from "./listing";
import { RC4_MANIFEST } from "./manifest";
import { applyRc4Payload, buildRc4Payload } from "./share";
import { buildRc4Trace, sizeOfStepId, switchStepSize } from "./trace";
import { BiasLab } from "./ui/BiasLab";
import { BroadcastAttack } from "./ui/BroadcastAttack";
import { Rc4InputPanel } from "./ui/Rc4InputPanel";
import { SizeControl } from "./ui/SizeControl";
import { StatePermutation } from "./ui/StatePermutation";
import "../../ui/algorithm/sections.css";
import "../../ui/attacks/attacks.css";
import "./page.css";

// The RC4 page. The route draws the header around it. It is safe to render in Node: random bytes are read only when
// the learner acts.

const SECTIONS: readonly SectionItem[] = [
  { id: "overview", label: "Overview" },
  { id: "how-it-works", label: "How it works" },
  { id: "what-it-leaks", label: "What it leaks" },
  { id: "how-it-breaks", label: "How it breaks" },
];
const SECTION_IDS: readonly string[] = SECTIONS.map((section) => section.id);
// The ids the hash reader may scroll to: the sections, then each attack row and live demo anchor.
const HASH_IDS: readonly string[] = [
  ...SECTION_IDS,
  ...attackMapAnchorIds(RC4_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;

const TAPES: readonly string[] = ["in", "stream", "out"];
const KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Step forward"],
  ["Left arrow", "Step back"],
  ["Shift + Right arrow", "Next part"],
  ["Shift + Left arrow", "Previous part"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  ["Escape", "Pause playback"],
  ["?", "Show or hide the keyboard map"],
];

const randomBytes = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));

// Where the step is, for the player's header.
function placeOf(step: Step, size: Rc4Size, outputs: number): string {
  const [, part = ""] = step.id.split("/");
  const at = part.slice(1);
  const place = /^k\d/.test(part)
    ? `key schedule ${at} of ${size}`
    : /^o\d/.test(part)
      ? `output ${size === 16 ? "digit" : "byte"} ${at} of ${outputs}`
      : part === "reset"
        ? "pointers back to 0"
        : "setup";
  return `${size} values, ${place}`;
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

export default function Rc4Page() {
  const idBase = useId();
  const [input, setInput] = useState<Rc4Input>(exampleInput);
  // Resetting or restoring a link remounts the player, so it starts again at its step.
  const [playerNonce, setPlayerNonce] = useState(0);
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

  const { mode, size } = input;
  const check = useMemo(() => checkInput(input), [input]);
  const trace = useMemo(
    () => (check.ok ? buildRc4Trace({ ...check, mode, size }) : null),
    [mode, size, check],
  );

  // Shows the other state size at the same place.
  function showSize(next: Rc4Size) {
    learnerChanged();
    const nextInput = switchSize(input, next);
    const nextCheck = checkInput(nextInput);
    setInput(nextInput);
    if (nextCheck.ok) {
      const id = switchStepSize(stepRef.current, next);
      const nextTrace = buildRc4Trace({ ...nextCheck, mode, size: next });
      setJumpTo(Math.max(0, nextTrace.find(id)));
    }
    setPlayerNonce((nonce) => nonce + 1);
  }

  const resetToExample = () => {
    setInput(exampleInput());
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
    const applied = applyRc4Payload(read.payload);
    const linked = applied.ok ? checkInput(applied.state.input) : null;
    if (!applied.ok || linked === null || !linked.ok) {
      if (fromNavigation) resetToExample();
      if (!applied.ok && applied.reason === "wrong-cipher") {
        const target = CIPHER_PAGES[read.payload.a];
        const href = `${target.route}#${writeFragmentParams(new Map([[SHARE_PARAM, read.fragment]]))}`;
        setBanner(bannerOf("wrong-cipher", { page: target.name, href }));
      } else {
        setBanner(bannerOf("cannot-read"));
      }
      return;
    }
    const { state } = applied;
    const { mode: linkedMode, size: linkedSize } = state.input;
    const lookup = resolveStep(
      buildRc4Trace({ ...linked, mode: linkedMode, size: linkedSize }),
      // A step id of the other size still names a place.
      sizeOfStepId(state.stepId) === linkedSize
        ? state.stepId
        : switchStepSize(state.stepId, linkedSize),
    );
    setInput(state.input);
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
  // Copy link waits until this page has handled the address, so a copy never takes the example's link before a
  // shared link is restored.
  const { noteOwnWrite } = useAddressLink(ready, (fromNavigation) => {
    applyAddress(fromNavigation);
    setAddressHandled(true);
  });

  // The learner has changed what the page shows, so a link in the address no longer describes it.
  const dropLink = useCallback(() => {
    if (!linkInAddressRef.current) return;
    linkInAddressRef.current = false;
    linkStepRef.current = null;
    setFragment(null);
    noteOwnWrite();
  }, [setFragment, noteOwnWrite]);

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

  useEffect(() => {
    if (scrollTo === null) return;
    setScrollTo(null);
    document.getElementById(scrollTo)?.scrollIntoView({ block: "start" });
  }, [scrollTo]);

  const buildShare = (): SharePayloadV1 | null =>
    check.ok
      ? buildRc4Payload({
          input,
          stepId: stepRef.current || `n${size}/start`,
          sectionId: sectionInView(),
        })
      : null;

  const { facts, notes, summary } = RC4_MANIFEST;
  const entry = findEntry(RC4_MANIFEST.slug);

  return (
    <div className="rc4-page">
      <Rc4InputPanel
        input={input}
        check={check}
        random={randomBytes}
        onChange={(next) => {
          learnerChanged();
          setInput(next);
        }}
        onReset={() => {
          learnerChanged();
          resetToExample();
        }}
        actions={
          <CopyLink
            buildPayload={buildShare}
            pending={!addressHandled}
            blockedReason="Fix the input first, then copy the link."
            warning="Anyone with this link can see the message and the key."
          />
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
        <p className="page-section__summary">{summary.join(" ")}</p>
        <dl className="facts">
          <dt>Formula</dt>
          <dd>
            <Tex math={facts.formulaGeneral} displayMode />
            <Tex math={facts.formulaDecrypt} displayMode />
          </dd>
          <dt>Key</dt>
          <dd>{facts.keyRule}</dd>
          <dt>Block size</dt>
          <dd>{facts.blockSize}</dd>
          <dt>Alphabet</dt>
          <dd>{facts.alphabet}</dd>
          <dt>Input rule</dt>
          <dd>{facts.inputRule}</dd>
          <dt>Security status</dt>
          <dd>
            <StatusBadge
              status={facts.securityStatus}
              asOf={entry?.asOf ?? ""}
            />
          </dd>
          <dt>Quantum marker</dt>
          <dd>{facts.quantum}</dd>
        </dl>
        <div className="notes">
          {notes.map((note) => (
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
        {trace === null || !check.ok ? (
          <p className="rc4-text">Fix the input above to see the steps.</p>
        ) : (
          <>
            <SizeControl size={size} onChange={showSize} />
            <Player
              key={playerNonce}
              trace={trace}
              listing={RC4_LISTING}
              modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
              keyLength={null}
              tapePaneIds={TAPES}
              outputPaneId="out"
              shiftBySegment
              keyRows={KEY_ROWS}
              header={(step, index, lastIndex) => [
                `${mode === "encrypt" ? "Encrypt" : "Decrypt"}, step ${index} of ${lastIndex}`,
                placeOf(
                  step,
                  size,
                  size === 16 ? 2 * check.message.length : check.message.length,
                ),
              ]}
              renderViews={(step) => (
                <>
                  <PlayerStepBridge
                    step={step}
                    jumpTo={jumpTo}
                    onJumped={onJumped}
                    onStep={onStep}
                  />
                  <StatePermutation step={step} />
                </>
              )}
            />
            <p className="rc4-text rc4-output" data-testid="output">
              {mode === "encrypt" ? "Ciphertext: " : "Decrypted message: "}
              <span className="mono">
                {mode === "encrypt"
                  ? showBytes(check.output, "hex").text
                  : byteString(check.output)}
              </span>
            </p>
          </>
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
        <p className="rc4-text">
          The ciphertext is as long as the message, so it shows the length. RC4
          has no nonce, so the same key always gives the same keystream.
        </p>
        <h3 className="heading">A value that comes up too often</h3>
        <p className="rc4-text">
          One keystream looks random. Many of them together do not, and the
          second byte shows it best.
        </p>
        <DemoAnchor rowIds={["second-byte-bias"]}>
          <BiasLab />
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
        <p className="rc4-text">
          RC4 is broken by its own design, even when each key is random and used
          once. It must not be used for anything new.
        </p>
        <AttackMap
          rows={RC4_ATTACK_MAP}
          legend="Demo legend: Live means the page runs it with its own messages. Text only means the page explains the attack."
        />
        <DemoAnchor rowIds={["broadcast"]}>
          <BroadcastAttack />
        </DemoAnchor>
      </section>
    </div>
  );
}
