// The learner's byte selection on the AES page (PLAY-04, D-11, UI spec Dependency highlighting). One
// provider holds the hover, focus, pin and trace back state, so the picture's After grid and the
// dependency card read the same state without the whole page re-rendering on each pointer move.
import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { sourcesOf, type TraceBackOption } from "../dependencies";
import type { Trace } from "../../../trace/types";

// What the picture's After grid reports and receives. The picture draws the grid; the provider owns the
// state. Every method takes a flat cell index (row + 4 * column).
export interface AfterGridControl {
  // The roving cell: the one that takes the tab stop and the arrow keys.
  current: number;
  onCurrentChange: (index: number) => void;
  // The cell under the pointer, or null.
  onHover: (index: number | null) => void;
  // The cell that has focus, or null when focus leaves the grid.
  onFocusCell: (index: number | null) => void;
  // A click, Enter or Space on a cell: pins it, or clears the pin when it is already pinned.
  onPick: (index: number) => void;
  // Escape. Clears the pin and returns true, or returns false when nothing is pinned, so the player
  // can pause.
  onEscape: () => boolean;
}

// How the active byte was chosen. The dependency card announces only a pin or a keyboard focus (review I-6),
// so a pointer hover never makes a screen reader speak.
export type SelectionSource = "pin" | "hover" | "focus" | null;

export interface ByteSelectionValue {
  // The byte the learner is on: a pin wins, then a hover, then focus. Null when there is none.
  active: number | null;
  // What the active byte came from, or null when there is none.
  source: SelectionSource;
  pinned: number | null;
  // The trace back option. It applies only while a byte is pinned.
  option: TraceBackOption;
  setOption: (option: TraceBackOption) => void;
  // The grid control for the After grid of the current picture.
  grid: AfterGridControl;
}

const ByteSelectionContext = createContext<ByteSelectionValue | null>(null);

// Holds the selection for everything below it. The page wraps the player in one provider.
export function ByteSelectionProvider({ children }: { children: ReactNode }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const [roving, setRoving] = useState(0);
  const [pinned, setPinned] = useState<number | null>(null);
  const [option, setOption] = useState<TraceBackOption>("one-step");

  const value = useMemo<ByteSelectionValue>(
    () => ({
      active: pinned ?? hovered ?? focused,
      source:
        pinned !== null
          ? "pin"
          : hovered !== null
            ? "hover"
            : focused !== null
              ? "focus"
              : null,
      pinned,
      option,
      setOption,
      grid: {
        current: roving,
        onCurrentChange: setRoving,
        onHover: setHovered,
        onFocusCell: (index) => {
          setFocused(index);
          if (index !== null) {
            setRoving(index);
          }
        },
        onPick: (index) => {
          setRoving(index);
          setPinned((previous) => (previous === index ? null : index));
        },
        onEscape: () => {
          if (pinned === null) {
            return false;
          }
          setPinned(null);
          return true;
        },
      },
    }),
    [hovered, focused, roving, pinned, option],
  );

  return (
    <ByteSelectionContext.Provider value={value}>
      {children}
    </ByteSelectionContext.Provider>
  );
}

// The selection state. Throws outside a ByteSelectionProvider, which is a wiring bug.
export function useByteSelection(): ByteSelectionValue {
  const value = useContext(ByteSelectionContext);
  if (value === null) {
    throw new Error(
      "useByteSelection must be used inside ByteSelectionProvider",
    );
  }
  return value;
}

// The highlight of one step for one byte: the option that applies, the cells it reaches and the count.
// Every could-affect cell comes from sourcesOf, so the picture and the card can never disagree.
export interface Highlight {
  reach: TraceBackOption;
  sources: number[];
}

// The highlight for the byte the learner is on. Hover, focus and a pin use One step, and only a pin can
// use another option. The start step has no earlier step, so its own bytes are the input.
export function highlightOf(
  trace: Trace,
  index: number,
  active: number | null,
  pinned: number | null,
  option: TraceBackOption,
): Highlight {
  if (active === null) {
    return { reach: "one-step", sources: [] };
  }
  const isStart = index === 0;
  const reach: TraceBackOption = isStart
    ? "input"
    : pinned === null
      ? "one-step"
      : option;
  return { reach, sources: sourcesOf(trace, index, active, reach) };
}
