import { Suspense } from "react";
import { useParams } from "react-router";
import { findEntry } from "../catalogue/catalogue";
import { getPage } from "../algorithms/registry";
import { AlgorithmBody, AlgorithmHeader } from "../ui/algorithm/AlgorithmPage";
import { PlannedPage } from "../ui/planned/PlannedPage";
import { HydrationGate } from "../ui/HydrationGate";

// GitHub Pages answers /ciphers/<slug> with the file <slug>.html (postbuild writes those copies), so the
// router can receive "<slug>.html". One trailing ".html" is removed before every lookup. Anything else
// is left alone, so "<slug>.html.html" stays unknown.
function slugFromParam(raw: string): string {
  return raw.endsWith(".html") ? raw.slice(0, -".html".length) : raw;
}

// The title for each page. Unknown slugs keep the site name.
export function meta({ params }: { params: { slug?: string } }) {
  const entry = findEntry(slugFromParam(params.slug ?? ""));
  return [{ title: entry ? `${entry.name} | Crypts` : "Crypts" }];
}

// Shown in place of the route when rendering throws. The header and the rest of the site stay up,
// and the reload button is a React handler, so it works under the site's Content Security Policy.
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

// One route for every /ciphers/:slug. Unknown slugs show the not-found content, entries that are not
// available or have no page module show the planned page, and the rest show the lazy page.
// The root already renders the main landmark, so this route adds none.
export default function CipherRoute() {
  const { slug: rawSlug = "" } = useParams();
  const slug = slugFromParam(rawSlug);
  const entry = findEntry(slug);

  if (entry === undefined) {
    return (
      <article className="narrow-page">
        <h1 className="display">No page at this address</h1>
        <p>Check the address, or go back to the list of pages.</p>
      </article>
    );
  }

  const Page = getPage(slug);
  if (!entry.available || Page === undefined) {
    return <PlannedPage entry={entry} />;
  }

  return (
    <>
      <AlgorithmHeader entry={entry} subtitle={entry.subtitle} />
      <AlgorithmBody>
        <Suspense fallback={<p className="label-muted">Loading this page</p>}>
          {/* Inside the Suspense boundary: the lazy page hydrates after the route, so the gate must sit here. */}
          <HydrationGate>
            <Page />
          </HydrationGate>
        </Suspense>
      </AlgorithmBody>
    </>
  );
}
