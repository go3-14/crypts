import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
// zustand 5 exports createStore from the vanilla entry and the React hook useStore from the root.
import { createStore, type StoreApi } from "zustand/vanilla";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { actionForKey } from "../../player/keymap";
import {
  initialPlayerState,
  reduce,
  type PlayerAction,
  type PlayerState,
} from "../../player/reducer";
import "./player.css";

export interface PlayerStore extends PlayerState {
  lastIndex: number;
  lineSize: number;
  // The distinct segment starts of the trace, when it has segments (see segmentJump). Null otherwise.
  segmentStarts: readonly number[] | null;
  // True while the step slider is being dragged; data transitions stay off.
  scrubbing: boolean;
  dispatch: (action: PlayerAction) => void;
  setScrubbing: (scrubbing: boolean) => void;
}

const PlayerContext = createContext<StoreApi<PlayerStore> | null>(null);

// Controls that keep their own keys. The player shortcuts do not fire from these. Popups (Select,
// Dialog) render outside the player, so their keys never reach this listener and are not listed.
// An element marked data-keys-owner (the round strip) keeps its keys the same way.
const OWN_KEYS_SELECTOR = [
  "button",
  "input",
  "select",
  "textarea",
  "a[href]",
  '[role="slider"]',
  '[role="grid"]',
  "[data-keys-owner]",
].join(", ");

export interface PlayerProviderProps {
  // The highest step index: the number of displayed characters.
  lastIndex: number;
  lineSize?: number;
  // The segment starts of the trace, or null when it has none. Shift+arrow moves by segment when set.
  segmentStarts?: readonly number[] | null;
  // Called for the question mark key, which opens the keyboard map.
  onHelp?: () => void;
  children: ReactNode;
}

// One store per player instance, so two players on a page (for example ECB and CBC) never share state.
export function PlayerProvider({
  lastIndex,
  lineSize = 16,
  segmentStarts = null,
  onHelp,
  children,
}: PlayerProviderProps) {
  const [store] = useState(() =>
    createStore<PlayerStore>()((set) => ({
      ...initialPlayerState(),
      lastIndex,
      lineSize,
      segmentStarts,
      scrubbing: false,
      dispatch: (action) =>
        set((state) =>
          reduce(
            state,
            action,
            state.lastIndex,
            state.lineSize,
            state.segmentStarts,
          ),
        ),
      setScrubbing: (scrubbing) => set({ scrubbing }),
    })),
  );

  // A new text can change the last step. Clamp the index and stop playback if it ran past the end.
  useEffect(() => {
    store.setState((state) => {
      const top = Math.max(lastIndex, 0);
      return {
        lastIndex,
        lineSize,
        segmentStarts,
        index: Math.min(state.index, top),
        playing: state.index > top ? false : state.playing,
      };
    });
  }, [store, lastIndex, lineSize, segmentStarts]);

  const scrubbing = useStore(store, (state) => state.scrubbing);

  // The shortcuts apply only when focus is inside the player. The listener sits on the document,
  // not on the player root, because React runs its handlers on the root container, which is above
  // the player and below the document. A grid or the round strip therefore handles its keys first,
  // and a grid that consumes Escape stops it there. Only keys the component left alone reach here.
  // A control's own keys are left alone by the target check.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      const root = rootRef.current;
      const target = event.target;
      if (
        root === null ||
        !(target instanceof Node) ||
        !root.contains(target)
      ) {
        return;
      }
      const owner =
        target instanceof Element ? target.closest(OWN_KEYS_SELECTOR) : null;
      if (owner !== null) {
        // A grid that did not consume Escape (no pin to clear) passes it on, so it can pause playback.
        const escapeFromGrid =
          event.key === "Escape" &&
          owner.matches('[role="grid"]') &&
          !event.defaultPrevented;
        if (!escapeFromGrid) {
          return;
        }
      }
      if (event.key === "?") {
        if (onHelp) {
          event.preventDefault();
          onHelp();
        }
        return;
      }
      const action = actionForKey({
        key: event.key,
        shiftKey: event.shiftKey,
        ctrlKey: event.ctrlKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
      });
      if (action === null) {
        return;
      }
      event.preventDefault();
      store.getState().dispatch(action);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [store, onHelp]);

  return (
    <PlayerContext.Provider value={store}>
      <div
        ref={rootRef}
        className={scrubbing ? "player player--scrubbing" : "player"}
      >
        {children}
      </div>
    </PlayerContext.Provider>
  );
}

// Reads the player store through a selector. Throws outside a PlayerProvider.
export function usePlayer<T>(selector: (state: PlayerStore) => T): T {
  const store = useContext(PlayerContext);
  if (store === null) {
    throw new Error("usePlayer must be used inside a PlayerProvider");
  }
  return useStore(store, selector);
}

// The selector hook for views that read a slice of the player state, such as the round strip or
// the words view. The component re-renders only when the slice it picks changes. An object slice
// is compared shallowly, so picking two fields does not re-render on changes to other fields.
// Throws outside a PlayerProvider.
export function usePlayerSelector<T>(selector: (state: PlayerStore) => T): T {
  const shallowSelector = useShallow(selector);
  const store = useContext(PlayerContext);
  if (store === null) {
    throw new Error("usePlayerSelector must be used inside a PlayerProvider");
  }
  return useStore(store, shallowSelector);
}
