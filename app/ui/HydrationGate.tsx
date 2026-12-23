import type { ReactNode } from "react";
import { useHydrated } from "./useHydrated";
import "./hydrationGate.css";

// Disables every button, input, textarea and select inside it until the page has hydrated. A native
// fieldset does this, so no early click or typed text is lost, and no control claims to be ready.
// Links are not form controls and stay usable. The fieldset has role none, so no group is announced.
export function HydrationGate({ children }: { children: ReactNode }) {
  const hydrated = useHydrated();
  return (
    <fieldset
      role="none"
      disabled={!hydrated}
      className="hydration-gate"
      data-hydrated={hydrated ? "true" : "false"}
    >
      {children}
    </fieldset>
  );
}
