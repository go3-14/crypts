// The counter is installed before React loads, so it is the first import.
import { renderedComponents, resetRenderCount } from "./renderCounter";
import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { rc4Fixture, type TrialFixture } from "../trials/traces/playerFixtures";
import { TrialPlayer } from "./trialPlayer";

// Bounded work per move. A move should re-render and rewrite the cells that changed, not every cell of the
// trace. This test counts, for the same kind of step on a 1100-byte and on a 3000-byte RC4 trace (69 and 188
// lines, both windowed), the function components React renders and the DOM writes a move makes. Neither count
// may grow with the trace length. (A tape of up to 64 lines draws every line, so it is not compared with a
// windowed one.) It fails on the views that re-rendered every line of the keystream tape on each move, and it
// passes once the rows that did not change are skipped and the lines off screen are not drawn. The timings are not asserted here (they depend on the machine);
// they are measured on a production build of React and recorded in the Freeze gate.

// Waits until the browser has drawn two frames. The tape measures its width with a ResizeObserver and follows
// its scroll position, and the browser reports both only when it draws. A timer alone can end before that, and
// the first full redraw of the tape is then counted as part of a move.
const settle = () =>
  new Promise<void>((resolve) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setTimeout(resolve, 0)),
    ),
  );

function button(label: string): HTMLButtonElement {
  const element = document.querySelector<HTMLButtonElement>(
    `button[aria-label="${label}"]`,
  );
  if (element === null) {
    throw new Error(`the ${label} button is not rendered`);
  }
  return element;
}

function playerRoot(): HTMLElement {
  const element = document.querySelector<HTMLElement>(".player");
  if (element === null) {
    throw new Error("the player is not rendered");
  }
  return element;
}

interface MoveWork {
  components: number;
  domWrites: number;
}

// One move backwards from the last step, with the components rendered and the DOM writes it made.
async function moveBack(): Promise<MoveWork> {
  let domWrites = 0;
  const observer = new MutationObserver((records) => {
    domWrites += records.length;
  });
  observer.observe(playerRoot(), {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  });
  resetRenderCount();
  button("Step back").click();
  await settle();
  await settle();
  observer.disconnect();
  return { components: renderedComponents(), domWrites };
}

// Mounts the fixture, goes to the last step (a keystream step, as the trace's end is), and measures moves
// back over several keystream steps. Reports the largest count of each over the moves.
async function workPerMove(fixture: TrialFixture): Promise<MoveWork> {
  const view = await render(<TrialPlayer fixture={fixture} />);
  button("Go to end").click();
  await settle();
  await settle();
  let worst: MoveWork = { components: 0, domWrites: 0 };
  for (let move = 0; move < 5; move++) {
    const work = await moveBack();
    worst = {
      components: Math.max(worst.components, work.components),
      domWrites: Math.max(worst.domWrites, work.domWrites),
    };
  }
  await view.unmount();
  return worst;
}

describe("step player: bounded work per move on the trial traces", () => {
  test("a move re-renders and rewrites the same amount on a 1100-byte and on a 3000-byte RC4 trace", async () => {
    const short = await workPerMove(rc4Fixture(1100));
    const long = await workPerMove(rc4Fixture(3000));
    console.log(
      `[bounded-work] short ${JSON.stringify(short)} long ${JSON.stringify(long)}`,
    );
    // The components a move renders do not grow with the trace length.
    expect(long.components).toBe(short.components);
    // The DOM a move writes does not grow with the trace length.
    expect(long.domWrites).toBe(short.domWrites);
    // And both are small in absolute terms (a bound, not a machine measure). A windowed tape draws the lines on
    // screen with 6 overscan lines each side (about 20 lines), and the rest of the player is fixed.
    expect(long.components).toBeLessThanOrEqual(100);
    expect(long.domWrites).toBeLessThanOrEqual(40);
  });
});
