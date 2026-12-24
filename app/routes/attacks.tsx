import { AttackIndex } from "../ui/attacks/AttackIndex";

export function meta() {
  return [{ title: "Attacks | Crypts" }];
}

// Shown in place of the route when rendering throws. The reload button is a React handler, so it works
// under the site's Content Security Policy.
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

// The attack index at /attacks. The page is pre-rendered with every entry, so it reads without scripts.
export default function AttacksRoute() {
  return <AttackIndex />;
}
