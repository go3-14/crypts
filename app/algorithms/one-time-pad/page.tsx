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
import { plural } from "../../ui/input/byteIssue";
import { Player } from "../../ui/player/Player";
import { BitFlipper } from "../../ui/reused-pad/BitFlipper";
import { byteString } from "../../ui/reused-pad/byteText";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import { applyPad } from "../../engine/onetimepad";
import { OTP_ATTACK_MAP } from "./attack-map";
import { demoPad, encryptText, FLIP_DEMO } from "./examples";
import {
  checkInput,
  exampleInput,
  showBytes,
  type OtpInput,
  type OtpMode,
} from "./inputState";
import { otpLines } from "./listing";
import { OTP_MANIFEST } from "./manifest";
import { applyOtpPayload, buildOtpPayload } from "./share";
import { buildOtpTrace } from "./trace";
import { AnyMessageFits } from "./ui/AnyMessageFits";
import { OtpInputPanel } from "./ui/OtpInputPanel";
import { ReusedPadDemos } from "./ui/ReusedPadDemos";
import { XorBits } from "./ui/XorBits";
import "../../ui/algorithm/sections.css";
import "../../ui/attacks/attacks.css";
import "./page.css";

// The one-time pad page. It is the first page to use the reused-pad tool (app/ui/reused-pad). The route draws the
// header around it. It is safe to render in Node: random bytes are read only when the learner acts.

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
  ...attackMapAnchorIds(OTP_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;

const TAPE_PANE_IDS: readonly string[] = ["in", "pad", "out"];
const KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Step forward one byte"],
  ["Left arrow", "Step back one byte"],
  ["Shift + Right arrow", "Step forward 16 bytes"],
  ["Shift + Left arrow", "Step back 16 bytes"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  ["Escape", "Pause playback"],
  ["?", "Show or hide the keyboard map"],
];

const FLIP_PAD = demoPad(100, FLIP_DEMO.message.length);
const FLIP_CIPHERTEXT = encryptText(FLIP_DEMO.message, FLIP_PAD);
const decryptFlipped = (ciphertext: Uint8Array) =>
  applyPad(ciphertext, FLIP_PAD);
const FLIP_COPY = {
  heading: "Change a message you cannot read",
  intro:
    "You are between the sender and the receiver, and you do not have the pad. You know that the message starts with PAY 100. The decrypted message below is what the receiver reads.",
  goalText:
    "Make the receiver read PAY 900 instead. In ASCII, 1 is 31 and 9 is 39, so one bit is enough.",
  goalReached:
    "The receiver now reads PAY 900, and nothing shows that the message was changed.",
};

const randomBytes = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));

const modeName = (mode: OtpMode) =>
  mode === "encrypt" ? "Encrypt" : "Decrypt";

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

export default function OneTimePadPage() {
  const idBase = useId();
  const [input, setInput] = useState<OtpInput>(exampleInput);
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

  const { mode } = input;
  const check = useMemo(() => checkInput(input), [input]);
  const trace = useMemo(
    () =>
      check.ok
        ? buildOtpTrace({ mode, message: check.message, pad: check.pad })
        : null,
    [mode, check],
  );
  const ciphertext = check.ok
    ? mode === "encrypt"
      ? check.output
      : check.message
    : null;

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
    const applied = applyOtpPayload(read.payload);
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
    const lookup = resolveStep(
      buildOtpTrace({
        mode: state.input.mode,
        message: linked.message,
        pad: linked.pad,
      }),
      state.stepId,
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
      ? buildOtpPayload({
          input,
          stepId:
            stepRef.current || (mode === "encrypt" ? "enc/start" : "dec/start"),
          sectionId: sectionInView(),
        })
      : null;

  const { facts, notes, summary } = OTP_MANIFEST;
  const entry = findEntry(OTP_MANIFEST.slug);

  return (
    <div className="otp-page">
      <OtpInputPanel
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
            blockedReason="Fix the message or the pad first, then copy the link."
            warning="Anyone with this link can see the message and the pad."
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
          <p className="otp-text">
            Fix the message or the pad above to see the steps.
          </p>
        ) : (
          <>
            <Player
              key={playerNonce}
              trace={trace}
              listing={otpLines(mode)}
              modeLabel={modeName(mode)}
              keyLength={null}
              tapePaneIds={TAPE_PANE_IDS}
              outputPaneId="out"
              lineSize={16}
              keyRows={KEY_ROWS}
              header={(_step, index, lastIndex) => [
                `${modeName(mode)}, step ${index} of ${lastIndex}`,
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
                  <XorBits step={step} />
                </>
              )}
            />
            <p className="otp-text otp-output" data-testid="output">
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
        <p className="otp-text">
          {ciphertext === null
            ? "Fix the message or the pad above to see this part."
            : `The ciphertext shows that the message has ${plural(ciphertext.length, "byte")}, and nothing else about what it says. Encryption does not hide when a message was sent, or who sent it to whom.`}
        </p>
        {ciphertext === null ? null : (
          <AnyMessageFits
            ciphertext={ciphertext}
            typedPad={input.padSource === "typed"}
          />
        )}
      </section>

      <section
        id="how-it-breaks"
        className="page-section"
        aria-labelledby={`${idBase}-breaks`}
      >
        <h2 id={`${idBase}-breaks`} className="heading">
          How it breaks
        </h2>
        <p className="otp-text">
          A random pad that is used once cannot be broken by reading the
          ciphertext. The attacks that work need a mistake with the pad, or
          change the message without reading it.
        </p>
        <AttackMap
          rows={OTP_ATTACK_MAP}
          legend="Demo legend: Live means the page runs it with its own messages. Text only means the page explains the attack."
        />
        <DemoAnchor rowIds={["pad-reuse"]}>
          <ReusedPadDemos random={randomBytes} />
        </DemoAnchor>
        <DemoAnchor rowIds={["bit-flipping"]}>
          <BitFlipper
            ciphertext={FLIP_CIPHERTEXT}
            decrypt={decryptFlipped}
            goal={FLIP_DEMO.goal}
            copy={FLIP_COPY}
          />
        </DemoAnchor>
      </section>
    </div>
  );
}
