import { useEffect, useLayoutEffect, useRef } from "react";
import type { Step } from "../trace/types";
import { usePlayer } from "../ui/player/PlayerProvider";

// Sits inside a page's renderViews, so it shares the player's store. It does two jobs for
// the share link without changing the player:
//   - it moves the player once, when it mounts, to the step a link names (jumpTo), and
//     reports that the move happened through onJumped;
//   - it reports the step the player is on through onStep, so Copy link can name it and a
//     change of step can drop a link that is no longer the page's state.
// It renders nothing.
export function PlayerStepBridge({
  step,
  jumpTo,
  onJumped,
  onStep,
}: {
  step: Step;
  jumpTo: number | null;
  onJumped: () => void;
  onStep: (stepId: string) => void;
}) {
  const dispatch = usePlayer((state) => state.dispatch);
  const pendingJump = useRef(jumpTo);
  // The player starts at step 0. The first report after a mount that jumps is that
  // starting step, so it is skipped. The jump itself makes the next report.
  const skipFirstReport = useRef(jumpTo !== null);

  useLayoutEffect(() => {
    const index = pendingJump.current;
    if (index === null) return;
    pendingJump.current = null;
    dispatch({ type: "jump", index });
    onJumped();
  }, [dispatch, onJumped]);

  useEffect(() => {
    if (skipFirstReport.current) {
      skipFirstReport.current = false;
      return;
    }
    onStep(step.id);
  }, [step.id, onStep]);

  return null;
}
