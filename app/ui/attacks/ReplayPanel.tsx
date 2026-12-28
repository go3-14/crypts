// The replay of a search's best restart, shared by every search page (plan 03-28, D-09, UI-SPEC "Replay the best
// restart"). It steps through the accepted swaps on the Phase 1 transport. The page draws each step through
// renderStep and passes its own copy as props, so this panel imports nothing from a page. Each replay has its own
// player store, so stepping it never moves another player on the page, and its keys reach it only while focus is
// inside it (the player checks the focused element).
import { useCallback, useId, useState, type ReactNode } from "react";
import { KeyboardMap } from "../player/KeyboardMap";
import { PlayerProvider, usePlayer } from "../player/PlayerProvider";
import { Transport } from "../player/Transport";
import "./replay.css";

const DEFAULT_HEADING = "Replay the best restart";

// The word for one step of the replay, for example "swap" and "swaps". The counter, the slider label and the key
// rows read the singular, so each page reads the same way as before the panel was shared.
export interface ReplayUnit {
  readonly one: string;
  readonly many: string;
}

export interface ReplayPanelProps {
  // The section heading. Defaults to "Replay the best restart".
  readonly heading?: string;
  // The paragraph under the heading, which says what one step does.
  readonly intro: string;
  // Lines of muted text under the intro, such as which restart is replayed.
  readonly notes?: readonly string[];
  // Notices above the player, such as a log cut at its cap.
  readonly notices?: readonly string[];
  readonly unit: ReplayUnit;
  // The index of the last step. The player runs from 0 to this, and the panel shows no player when it is 0.
  readonly lastIndex: number;
  // The text the polite step line reads for a step.
  readonly noteAt: (index: number) => string;
  // The page's own view of a step, such as its key and its text. It is drawn above the transport.
  readonly renderStep: (index: number) => ReactNode;
  // Shown instead of the player when there is nothing to step through.
  readonly emptyText?: string;
}

// The keys of the replay: the player's keys, with one unit as the step.
function replayKeyRows(
  unit: ReplayUnit,
): readonly (readonly [string, string])[] {
  return [
    ["Space", "Play or pause"],
    ["Right arrow", `Step forward one ${unit.one}`],
    ["Left arrow", `Step back one ${unit.one}`],
    ["Home", `Go to start (${unit.one} 0)`],
    ["End", `Go to end (last ${unit.one})`],
    ["Up arrow", "Faster (next speed preset)"],
    ["Down arrow", "Slower (previous speed preset)"],
    ["Escape", "Pause playback"],
    ["?", "Show the keyboard map"],
  ];
}

function capitalised(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function ReplayPanel({
  heading = DEFAULT_HEADING,
  intro,
  notes = [],
  notices = [],
  unit,
  lastIndex,
  noteAt,
  renderStep,
  emptyText,
}: ReplayPanelProps) {
  const idBase = useId();
  const [keysOpen, setKeysOpen] = useState(false);
  const openKeys = useCallback(() => setKeysOpen(true), []);
  const headingId = `${idBase}-heading`;
  const hasSteps = lastIndex > 0;

  return (
    <section className="replay" aria-labelledby={headingId}>
      <h3 id={headingId} className="leak-part__heading">
        {heading}
      </h3>
      <p>{intro}</p>
      {notes.map((note) => (
        <p key={note} className="label-muted">
          {note}
        </p>
      ))}
      {notices.map((notice) => (
        <p key={notice} className="replay__notice">
          {notice}
        </p>
      ))}
      {hasSteps ? (
        <>
          <PlayerProvider lastIndex={lastIndex} lineSize={1} onHelp={openKeys}>
            <ReplayPlayer
              lastIndex={lastIndex}
              unit={unit}
              noteAt={noteAt}
              renderStep={renderStep}
              onOpenKeys={openKeys}
            />
          </PlayerProvider>
          <KeyboardMap
            open={keysOpen}
            onOpenChange={setKeysOpen}
            rows={replayKeyRows(unit)}
            description="These shortcuts apply when focus is inside the replay."
          />
        </>
      ) : emptyText === undefined ? null : (
        <p className="label-muted">{emptyText}</p>
      )}
    </section>
  );
}

interface ReplayPlayerProps {
  readonly lastIndex: number;
  readonly unit: ReplayUnit;
  readonly noteAt: (index: number) => string;
  readonly renderStep: (index: number) => ReactNode;
  readonly onOpenKeys: () => void;
}

// The page's step view, the transport and the step text, read from the player store of this replay.
function ReplayPlayer({
  lastIndex,
  unit,
  noteAt,
  renderStep,
  onOpenKeys,
}: ReplayPlayerProps) {
  const stored = usePlayer((state) => state.index);
  const playing = usePlayer((state) => state.playing);
  // The player clamps the index to the steps, so a stale index never reads past the end.
  const index = Math.min(Math.max(stored, 0), lastIndex);
  const word = capitalised(unit.one);

  return (
    <div className="replay__player">
      {renderStep(index)}
      <Transport
        onOpenKeys={onOpenKeys}
        sliderLabel={word}
        counterText={(current, last) => `${word} ${current} of ${last}`}
      />
      {/* Polite while paused, so a manual step is announced. Off during playback. */}
      <p
        className="replay__step-text"
        aria-live={playing ? "off" : "polite"}
        aria-atomic="true"
      >
        {noteAt(index)}
      </p>
    </div>
  );
}
