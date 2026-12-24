import { lazy, Suspense } from "react";
import { HydrationGate } from "../ui/HydrationGate";
import "../lab/lab.css";

// The interactive lab is a lazy chunk, so the static header below is what the pre-rendered page shows
// first. Postbuild links the chunk's stylesheets into lab/index.html (postbuild.mjs).
const LabPage = lazy(() => import("../lab/LabPage"));

export function meta() {
  return [{ title: "Text analysis lab | Crypts" }];
}

// Shown in place of the route when rendering throws. The reload button is a React handler, so it
// works under the site's Content Security Policy.
export function ErrorBoundary() {
  return (
    <article className="narrow-page" role="alert">
      <h1 className="display">This page could not be shown</h1>
      <p>
        Something went wrong while drawing it. Reload this page to try again.
      </p>
      <button
        type="button"
        className="control-button"
        onClick={() => window.location.reload()}
      >
        Reload this page
      </button>
    </article>
  );
}

// The text analysis lab at /lab. One public page, so the address must stay stable (decision D-16).
// The text stays in the browser: it is never written to the address, storage or any request.
export default function LabRoute() {
  return (
    <div className="lab-page">
      <header className="lab-header">
        <h1 className="display">Text analysis lab</h1>
        <p className="lab-header__lead">
          Paste any text to see its letter statistics, digram counts, and the
          measures used in cipher analysis. Nothing you paste leaves this
          browser.
        </p>
        <p className="label-muted">
          No accounts, no analytics, no third-party requests.
        </p>
      </header>
      <Suspense fallback={<p className="label-muted">Loading this page</p>}>
        {/* Inside the Suspense boundary: the lazy lab hydrates after the route, so the gate must sit here. */}
        <HydrationGate>
          <LabPage />
        </HydrationGate>
      </Suspense>
    </div>
  );
}
