// Test-only. Counts the function components that React renders, without a machine-speed measure.
//
// React reports every commit to a DevTools global hook when one is present. This file installs such a hook.
// It must be imported before React loads (the first import of a test file that counts renders). On each
// commit the hook walks the committed tree and counts the function components whose fiber has the
// PerformedWork flag (the components that ran in that commit). A component that a memo skipped has no
// flag, so it is not counted. The flags are cleared before a measured move (resetRenderCount), because a
// bailed-out subtree keeps the flags of an earlier commit.

const PERFORMED_WORK = 1;
const FUNCTION_COMPONENT = 0;
const SIMPLE_MEMO_COMPONENT = 15;

interface FiberLike {
  tag: number;
  flags: number;
  child: FiberLike | null;
  sibling: FiberLike | null;
  alternate: FiberLike | null;
}

interface RootLike {
  current: FiberLike;
}

let committedRoot: RootLike | null = null;
let rendered = 0;

// Calls visit on every fiber of the committed tree, once each. The alternates are not walked.
function forEachFiber(root: FiberLike, visit: (fiber: FiberLike) => void) {
  const stack: FiberLike[] = [root];
  while (stack.length > 0) {
    const fiber = stack.pop();
    if (fiber === undefined) break;
    visit(fiber);
    if (fiber.sibling !== null) stack.push(fiber.sibling);
    if (fiber.child !== null) stack.push(fiber.child);
  }
}

const hook = {
  supportsFiber: true,
  isDisabled: false,
  renderers: new Map(),
  inject() {
    return 1;
  },
  checkDCE() {},
  onCommitFiberRoot(_id: number, root: RootLike) {
    committedRoot = root;
    forEachFiber(root.current, (fiber) => {
      if (
        (fiber.tag === FUNCTION_COMPONENT ||
          fiber.tag === SIMPLE_MEMO_COMPONENT) &&
        (fiber.flags & PERFORMED_WORK) !== 0
      ) {
        rendered += 1;
      }
    });
  },
  onCommitFiberUnmount() {},
  onPostCommitFiberRoot() {},
  onScheduleFiberRoot() {},
  setErrorHandler() {},
};

(
  globalThis as { __REACT_DEVTOOLS_GLOBAL_HOOK__?: unknown }
).__REACT_DEVTOOLS_GLOBAL_HOOK__ = hook;

// Starts a count: clears the flags left by earlier commits and sets the count to zero.
export function resetRenderCount(): void {
  rendered = 0;
  if (committedRoot === null) return;
  forEachFiber(committedRoot.current, (fiber) => {
    fiber.flags &= ~PERFORMED_WORK;
    if (fiber.alternate !== null) fiber.alternate.flags &= ~PERFORMED_WORK;
  });
}

// The number of function components rendered since the last reset.
export function renderedComponents(): number {
  return rendered;
}
