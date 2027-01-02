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
import { BitFlipper } from "../../ui/reused-pad/BitFlipper";
import { byteString } from "../../ui/reused-pad/byteText";
import { StatusBadge } from "../../ui/StatusBadge";
import { Tex } from "../../ui/Tex";
import { TapeWindow } from "../../ui/views/TapeWindow";
import type { Step, TapePane } from "../../trace/types";
import { chacha20Xor } from "../../engine/chacha20";
import { CHACHA_ATTACK_MAP } from "./attack-map";
import { CHACHA_FLIP, demoBytes } from "./examples";
import {
  blockCount,
  checkInput,
  exampleInput,
  type ChachaInput,
} from "./inputState";
import { CHACHA_LISTING } from "./listing";
import { CHACHA_MANIFEST } from "./manifest";
import { applyChachaPayload, buildChachaPayload } from "./share";
import {
  buildChachaTrace,
  quarterPlace,
  switchDetail,
  viewOfStepId,
} from "./trace";
import { BlockControls } from "./ui/BlockControls";
import { ChachaInputPanel } from "./ui/ChachaInputPanel";
import { KeystreamBytes } from "./ui/KeystreamBytes";
import { NonceReuse } from "./ui/NonceReuse";
import { StateWords } from "./ui/StateWords";
import "../../ui/algorithm/sections.css";
import "../../ui/attacks/attacks.css";
import "./page.css";

// The ChaCha20 page. The route draws the header around it. It is safe to render in Node: random bytes are read only
// when the learner acts.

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
  ...attackMapAnchorIds(CHACHA_ATTACK_MAP),
];
// Px from the top of the viewport at which a section counts as the one in view.
const SECTION_IN_VIEW_PX = 160;

// The tapes appear in the last two steps only, below the state, so the player shows none itself.
const NO_TAPES: readonly string[] = [];
const BYTE_STEPS = /\/(bytes|xor)$/;
const KEY_ROWS: readonly (readonly [string, string])[] = [
  ["Space", "Play or pause"],
  ["Right arrow", "Step forward"],
  ["Left arrow", "Step back"],
  ["Shift + Right arrow", "Next round"],
  ["Shift + Left arrow", "Previous round"],
  ["Home", "Go to start (step 0)"],
  ["End", "Go to end (last step)"],
  ["Up arrow", "Faster (next speed preset)"],
  ["Down arrow", "Slower (previous speed preset)"],
  ["Escape", "Pause playback"],
  ["?", "Show or hide the keyboard map"],
];

const FLIP_KEY = demoBytes(200, 32);
const FLIP_NONCE = demoBytes(201, 12);
const applyFlipKey = (data: Uint8Array) =>
  chacha20Xor(FLIP_KEY, 0, FLIP_NONCE, data);
const FLIP_CIPHERTEXT = applyFlipKey(
  new TextEncoder().encode(CHACHA_FLIP.message),
);
const FLIP_COPY = {
  heading: "Change a message you cannot read",
  intro:
    "You are between the sender and the receiver, and you do not have the key. You know that the message is MEET AT 1 PM. The decrypted message below is what the receiver reads.",
  goalText:
    "Make the receiver read 3 PM instead. In ASCII, 1 is 31 and 3 is 33, so one bit is enough.",
  goalReached:
    "The receiver now reads 3 PM. In practice ChaCha20 is paired with Poly1305, which adds a tag to each message. The changed message would fail that check and be thrown away.",
};

const randomBytes = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));

// Where the step is: the block, then the part of it.
function placeOf(step: Step, blocks: number): string {
  const place = quarterPlace(step.id);
  const part =
    place === null
      ? step.id.endsWith("/start")
        ? "setup"
        : "finish"
      : `round ${place.round} of 20 (${place.round % 2 === 1 ? "columns" : "diagonals"}), quarter round ${place.quarter} of 4`;
  return `Block ${viewOfStepId(step.id).block + 1} of ${blocks}, ${part}`;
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

export default function ChachaPage() {
  const idBase = useId();
  const [input, setInput] = useState<ChachaInput>(exampleInput);
  // The block on screen, from 0, and whether each operation has its own step.
  const [block, setBlock] = useState(0);
  const [detail, setDetail] = useState(false);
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
  const blocks = check.ok ? blockCount(check.message.length) : 1;
  // A shorter message can have fewer blocks than the one on screen.
  const shownBlock = Math.min(block, blocks - 1);
  const trace = useMemo(
    () =>
      check.ok
        ? buildChachaTrace({ ...check, mode, block: shownBlock, detail })
        : null,
    [mode, check, shownBlock, detail],
  );

  // Moves to another view of the block and keeps the learner's place in it.
  function showView(nextBlock: number, nextDetail: boolean) {
    if (!check.ok) return;
    learnerChanged();
    const next = buildChachaTrace({
      ...check,
      mode,
      block: nextBlock,
      detail: nextDetail,
    });
    const id = switchDetail(stepRef.current, nextDetail).replace(
      /^b\d+/,
      `b${nextBlock + 1}`,
    );
    setBlock(nextBlock);
    setDetail(nextDetail);
    setJumpTo(Math.max(0, next.find(id)));
    setPlayerNonce((nonce) => nonce + 1);
  }

  const resetToExample = () => {
    setInput(exampleInput());
    setBlock(0);
    setDetail(false);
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
    const applied = applyChachaPayload(read.payload);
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
    const view = viewOfStepId(state.stepId);
    const linkedBlock = Math.min(
      view.block,
      blockCount(linked.message.length) - 1,
    );
    const lookup = resolveStep(
      buildChachaTrace({
        ...linked,
        mode: state.input.mode,
        block: linkedBlock,
        detail: view.detail,
      }),
      state.stepId,
    );
    setInput(state.input);
    setBlock(linkedBlock);
    setDetail(view.detail);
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
      ? buildChachaPayload({
          input,
          stepId: stepRef.current || `b${shownBlock + 1}/start`,
          sectionId: sectionInView(),
        })
      : null;

  const { facts, notes, summary } = CHACHA_MANIFEST;
  const entry = findEntry(CHACHA_MANIFEST.slug);

  return (
    <div className="chacha-page">
      <ChachaInputPanel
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
          <p className="chacha-text">Fix the input above to see the steps.</p>
        ) : (
          <>
            <BlockControls
              blocks={blocks}
              block={shownBlock}
              detail={detail}
              onChange={showView}
            />
            <Player
              key={playerNonce}
              trace={trace}
              listing={CHACHA_LISTING}
              modeLabel={mode === "encrypt" ? "Encrypt" : "Decrypt"}
              keyLength={null}
              tapePaneIds={NO_TAPES}
              outputPaneId="out"
              shiftBySegment
              keyRows={KEY_ROWS}
              header={(step, index, lastIndex) => [
                `${mode === "encrypt" ? "Encrypt" : "Decrypt"}, step ${index} of ${lastIndex}`,
                placeOf(step, blocks),
              ]}
              renderViews={(step) => (
                <>
                  <PlayerStepBridge
                    step={step}
                    jumpTo={jumpTo}
                    onJumped={onJumped}
                    onStep={onStep}
                  />
                  <StateWords step={step} />
                  {BYTE_STEPS.test(step.id) ? (
                    <TapeWindow
                      panes={step.panes.filter(
                        (pane): pane is TapePane => pane.kind === "tape",
                      )}
                      currentCell={null}
                    />
                  ) : null}
                </>
              )}
            />
            <p className="chacha-text chacha-output" data-testid="output">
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
        <p className="chacha-text">
          The ciphertext is as long as the message, so it shows the length. The
          same key and nonce would also give the same keystream again, which is
          the mistake under How it breaks.
        </p>
        {check.ok ? (
          <KeystreamBytes keyBytes={check.key} nonce={check.nonce} />
        ) : (
          <p className="chacha-text">Fix the input above to see the chart.</p>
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
        <p className="chacha-text">
          No practical attack is known on ChaCha20 with all 20 rounds. The
          attacks that work need a mistake in how it is used.
        </p>
        <AttackMap
          rows={CHACHA_ATTACK_MAP}
          legend="Demo legend: Live means the page runs it with its own messages. Text only means the page explains the attack."
        />
        <DemoAnchor rowIds={["nonce-reuse"]}>
          <NonceReuse random={randomBytes} />
        </DemoAnchor>
        <DemoAnchor rowIds={["bit-flipping"]}>
          <BitFlipper
            ciphertext={FLIP_CIPHERTEXT}
            decrypt={applyFlipKey}
            goal={CHACHA_FLIP.goal}
            copy={FLIP_COPY}
          />
        </DemoAnchor>
      </section>
    </div>
  );
}
