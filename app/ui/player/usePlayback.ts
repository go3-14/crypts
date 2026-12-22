import { useEffect } from "react";
import { INTERVAL_MS, SPEED_PRESETS } from "../../player/reducer";
import { usePlayer } from "./PlayerProvider";

// While playing, dispatches a tick on the interval for the current speed.
// The timer is cleared when playback stops, when the speed changes and on unmount.
// It never starts on mount: the store starts paused.
export function usePlayback(): void {
  const playing = usePlayer((state) => state.playing);
  const speedIndex = usePlayer((state) => state.speedIndex);
  const dispatch = usePlayer((state) => state.dispatch);

  useEffect(() => {
    if (!playing) {
      return;
    }
    const speed = SPEED_PRESETS[speedIndex] ?? 1;
    const interval = INTERVAL_MS[speed] ?? 800;
    const id = window.setInterval(() => dispatch({ type: "tick" }), interval);
    return () => window.clearInterval(id);
  }, [playing, speedIndex, dispatch]);
}
