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
  // True while the step slider is being dragged; data transitions stay off.
  scrubbing: boolean;
  dispatch: (action: PlayerAction) => void;
  setScrubbing: (scrubbing: boolean) => void;
}

const PlayerContext = createContext<StoreApi<PlayerStore> | null>(null);

// Controls that keep their own keys. The player shortcuts do not fire from these. Popups (Select,
// Dialog) render outside the player, so their keys never reach this listener and are not listed.
const OWN_KEYS_SELECTOR = [
  "button",
  "input",
  "select",
  "textarea",
  "a[href]",
  '[role="slider"]',
  '[role="grid"]',
].join(", ");

export interface PlayerProviderProps {
  // The highest step index: the number of displayed characters.
  lastIndex: number;
  lineSize?: number;
  // Called for the question mark key, which opens the keyboard map.
  onHelp?: () => void;
  children: ReactNode;
}

// One store per player instance, so two players on a page (for example ECB and CBC) never share state.
export function PlayerProvider({
  lastIndex,
  lineSize = 16,
  onHelp,
  children,
}: PlayerProviderProps) {
  const [store] = useState(() =>
    createStore<PlayerStore>()((set) => ({
      ...initialPlayerState(),
      lastIndex,
      lineSize,
      scrubbing: false,
      dispatch: (action) =>
        set((state) => reduce(state, action, state.lastIndex, state.lineSize)),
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
        index: Math.min(state.index, top),
        playing: state.index > top ? false : state.playing,
      };
    });
  }, [store, lastIndex, lineSize]);

  const scrubbing = useStore(store, (state) => state.scrubbing);

  // The shortcuts listen on the player root, so they apply only when focus is inside the player.
  // The listener is attached natively; a control's own keys are left alone by the target check.
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    if (root === null) {
      return;
    }
    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target;
      if (target instanceof Element && target.closest(OWN_KEYS_SELECTOR)) {
        return;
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
    root.addEventListener("keydown", handleKeyDown);
    return () => root.removeEventListener("keydown", handleKeyDown);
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
