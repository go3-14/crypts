// Pure key to action mapping for the step player. The component decides when the
// keys apply (focus inside the player, not on a control that keeps its own keys).
// The question mark is not mapped here; the component handles it.

import type { PlayerAction } from "./reducer";

export interface KeyInput {
  key: string;
  shiftKey: boolean;
}

export function actionForKey(input: KeyInput): PlayerAction | null {
  switch (input.key) {
    case " ":
      return { type: "toggle" };
    case "ArrowRight":
      return input.shiftKey
        ? { type: "line", delta: 1 }
        : { type: "step", delta: 1 };
    case "ArrowLeft":
      return input.shiftKey
        ? { type: "line", delta: -1 }
        : { type: "step", delta: -1 };
    case "Home":
      return { type: "home" };
    case "End":
      return { type: "end" };
    case "ArrowUp":
      return { type: "faster" };
    case "ArrowDown":
      return { type: "slower" };
    case "Escape":
      return { type: "pause" };
    default:
      return null;
  }
}
