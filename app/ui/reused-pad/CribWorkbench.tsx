// The hands-on part of the reused-pad tool. The learner slides a crib along the XOR of two ciphertexts, locks the
// pieces that read well, and builds up both messages. The component gets the ciphertexts only, so it cannot show
// an answer the learner has not found.
import { useId, useMemo, useRef, useState, type RefObject } from "react";
import { Slider } from "@base-ui/react/slider";
import {
  addLock,
  applyLocks,
  placeCrib,
  rankPositions,
  swapLock,
  xorOverlap,
  type Lock,
  type LockChange,
} from "../../attacks/reusedPad";
import { cribReliability } from "../../attacks/reusedPadReliability";
import { ByteStrip } from "./ByteStrip";
import { RankedPositions } from "./RankedPositions";
import { RecoveredMessages } from "./RecoveredMessages";
import { byteRange, byteString, hexByte, isText } from "./byteText";
import type { WorkbenchCopy } from "./types";
import "../attacks/attacks.css";
import "./reused-pad.css";

// Page Up and Page Down move the crib by this many bytes.
const LARGE_STEP = 10;

export interface CribWorkbenchProps {
  first: Uint8Array;
  second: Uint8Array;
  copy: WorkbenchCopy;
  // Given, a New pair button is shown.
  onNewPair?: () => void;
  // Called once per pair, when every byte that can be compared is known. The page decides if the text is right.
  onSolved?: () => void;
}

export function CribWorkbench({
  first,
  second,
  copy,
  onNewPair,
  onSolved,
}: CribWorkbenchProps) {
  const headingId = useId();
  const fieldRef = useRef<HTMLInputElement>(null);
  // Other ciphertexts are another puzzle, so the bench starts again. The key reads the bytes, because a parent
  // may build equal arrays on every render.
  const pairKey = [first, second]
    .map((bytes) => Array.from(bytes, hexByte).join(""))
    .join(":");

  return (
    <section className="pad-tool" aria-labelledby={headingId}>
      <h3 id={headingId} className="heading pad-tool__heading">
        {copy.heading}
      </h3>
      <p className="pad-tool__text">{copy.intro}</p>
      {/* The button stays outside the keyed part, so it keeps the focus when the pair changes. */}
      {onNewPair !== undefined ? (
        <div className="pad-tool__actions">
          <button
            type="button"
            className="attack-btn attack-btn--secondary"
            onClick={onNewPair}
          >
            New pair
          </button>
        </div>
      ) : null}
      <Bench
        key={pairKey}
        first={first}
        second={second}
        copy={copy}
        fieldRef={fieldRef}
        onSolved={onSolved}
      />
    </section>
  );
}

const sameLock = (a: Lock, b: Lock) =>
  a.position === b.position &&
  a.owner === b.owner &&
  byteString(a.crib) === byteString(b.crib);

const isSolved = (xor: Uint8Array, locks: readonly Lock[]) =>
  applyLocks(xor, locks).first.every((byte) => byte !== null);

interface BenchProps extends Pick<
  CribWorkbenchProps,
  "first" | "second" | "copy" | "onSolved"
> {
  fieldRef: RefObject<HTMLInputElement | null>;
}

function Bench({ first, second, copy, fieldRef, onSolved }: BenchProps) {
  const fieldId = useId();
  const helpId = useId();
  const xor = useMemo(() => xorOverlap(first, second), [first, second]);
  const [cribText, setCribText] = useState(copy.defaultCrib);
  const [wantedPosition, setPosition] = useState(0);
  const [locks, setLocks] = useState<readonly Lock[]>([]);
  const [ranked, setRanked] = useState(false);
  const [message, setMessage] = useState("");
  const solved = useRef(false);
  const removeButtons = useRef<(HTMLButtonElement | null)[]>([]);

  const crib = useMemo(() => new TextEncoder().encode(cribText), [cribText]);
  const lastPosition = Math.max(0, xor.length - crib.length);
  const position = Math.min(wantedPosition, lastPosition);
  const placed = placeCrib(xor, crib, position);
  const ranking = useMemo(
    () => (ranked ? rankPositions(xor, crib) : null),
    [ranked, xor, crib],
  );

  const nameOf = (owner: Lock["owner"]) =>
    owner === "first" ? copy.firstName : copy.secondName;

  function apply(change: LockChange, done: string) {
    if (change.status === "clash") {
      setMessage(
        `This piece disagrees with a locked piece at byte ${change.index + 1}. Remove or swap that piece first, or try another position.`,
      );
      return;
    }
    if (change.status === "refused") return;
    setLocks(change.locks);
    const complete = isSolved(xor, change.locks);
    setMessage(
      complete ? `${done} Every byte that can be compared is known.` : done,
    );
    if (complete && !solved.current) {
      solved.current = true;
      onSolved?.();
    }
  }

  function lockIn(owner: Lock["owner"]) {
    const lock: Lock = { position, crib, owner };
    if (locks.some((held) => sameLock(held, lock))) {
      setMessage("That piece is already locked.");
      return;
    }
    apply(addLock(xor, locks, lock), `Locked in ${nameOf(owner)}.`);
  }

  function remove(index: number) {
    setLocks(locks.filter((_, i) => i !== index));
    setMessage("Removed.");
    // The button that was pressed is about to go. The next piece takes its place, or the one before the end.
    const next = removeButtons.current[index + 1] ?? null;
    const previous = removeButtons.current[index - 1] ?? null;
    (next ?? previous ?? fieldRef.current)?.focus();
  }

  const step = (by: number) =>
    setPosition(Math.min(Math.max(position + by, 0), lastPosition));

  return (
    <>
      {first.length !== second.length ? (
        <p className="pad-tool__note">
          {`The messages have different lengths, so only the first ${xor.length} bytes can be compared.`}
        </p>
      ) : null}

      <div className="pad-tool__field">
        <label htmlFor={fieldId} className="pad-tool__label">
          Crib
        </label>
        <input
          ref={fieldRef}
          id={fieldId}
          className="pad-tool__input mono"
          type="text"
          value={cribText}
          onChange={(event) => {
            setCribText(event.target.value);
            setRanked(false);
            setMessage("");
          }}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          aria-describedby={helpId}
        />
        <p id={helpId} className="pad-tool__note">
          {copy.cribHelp}
        </p>
      </div>

      {placed.status === "refused" ? (
        <p className="pad-tool__text">
          {placed.reason === "empty-crib"
            ? "Type a crib to start."
            : `The crib is longer than the ${xor.length} bytes that can be compared. Shorten it.`}
        </p>
      ) : (
        <>
          <Slider.Root
            className="pad-tool__slider"
            min={0}
            max={Math.max(lastPosition, 1)}
            step={1}
            largeStep={LARGE_STEP}
            value={position}
            disabled={lastPosition === 0}
            onValueChange={(value) =>
              setPosition(typeof value === "number" ? value : (value[0] ?? 0))
            }
          >
            <Slider.Label className="pad-tool__label">
              Crib position
            </Slider.Label>
            <Slider.Control className="pad-tool__control">
              <Slider.Track className="pad-tool__track">
                <Slider.Indicator className="pad-tool__indicator" />
                <Slider.Thumb
                  className="pad-tool__thumb"
                  getAriaValueText={(_formatted, value) =>
                    byteRange(value, crib.length)
                  }
                />
              </Slider.Track>
            </Slider.Control>
          </Slider.Root>
          {/* The buttons stay enabled at the ends, so the one in use never loses the focus. */}
          <div className="pad-tool__actions">
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              aria-disabled={position === 0}
              onClick={() => step(-1)}
            >
              Previous position
            </button>
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              aria-disabled={position === lastPosition}
              onClick={() => step(1)}
            >
              Next position
            </button>
          </div>

          <ByteStrip
            xor={xor}
            crib={crib}
            revealed={placed.revealed}
            position={position}
          />
          <p className="pad-tool__text pad-tool__reading" data-testid="reading">
            {placed.revealed.every(isText)
              ? `${byteRange(position, crib.length)}: the other message would say “${byteString(placed.revealed)}”.`
              : `${byteRange(position, crib.length)}: this gives bytes that are not text.`}
          </p>

          <p className="pad-tool__note">
            If the result reads well, lock it. The XOR does not show which
            message the crib is in, so you choose, and you can swap it later.
          </p>
          <div className="pad-tool__actions">
            <button
              type="button"
              className="attack-btn"
              onClick={() => lockIn("first")}
            >
              {`Lock in ${copy.firstName}`}
            </button>
            <button
              type="button"
              className="attack-btn"
              onClick={() => lockIn("second")}
            >
              {`Lock in ${copy.secondName}`}
            </button>
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={() => setRanked(true)}
            >
              Rank the positions
            </button>
          </div>
        </>
      )}

      <p className="pad-tool__status" role="status">
        {message}
      </p>

      {ranking !== null ? (
        <RankedPositions
          ranking={ranking}
          reliability={cribReliability(xor.length, crib.length)}
          onChoose={setPosition}
        />
      ) : null}

      <RecoveredMessages
        known={applyLocks(xor, locks)}
        firstName={copy.firstName}
        secondName={copy.secondName}
        cribFrom={placed.status === "ok" ? position : 0}
        cribTo={placed.status === "ok" ? position + crib.length : 0}
      />

      {locks.length > 0 ? (
        <ul className="pad-locks" aria-label="Locked pieces">
          {locks.map((lock, index) => {
            const piece = `“${byteString(lock.crib)}”`;
            const where = `${byteRange(lock.position, lock.crib.length)}, in ${nameOf(lock.owner)}`;
            return (
              <li
                key={`${lock.position}:${lock.owner}:${byteString(lock.crib)}`}
                className="pad-locks__item"
              >
                <span className="pad-locks__name">
                  <span className="mono">{piece}</span>
                  {` ${where}`}
                </span>
                <span className="pad-tool__actions">
                  <button
                    type="button"
                    className="attack-btn attack-btn--secondary"
                    aria-label={`Swap ${piece} to the other message`}
                    onClick={() =>
                      apply(swapLock(xor, locks, index), "Swapped.")
                    }
                  >
                    Swap
                  </button>
                  <button
                    ref={(element) => {
                      removeButtons.current[index] = element;
                    }}
                    type="button"
                    className="attack-btn attack-btn--secondary"
                    aria-label={`Remove ${piece}, ${where}`}
                    onClick={() => remove(index)}
                  >
                    Remove
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
    </>
  );
}
