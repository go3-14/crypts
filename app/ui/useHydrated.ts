import { useSyncExternalStore } from "react";

// Nothing outside React changes, so the subscription does nothing.
const subscribeNothing = () => () => undefined;

// False on the server and during hydration, true after it. A control that must not take input before
// the page is interactive reads this, so its server markup and its hydration render agree.
export function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNothing,
    () => true,
    () => false,
  );
}
