import { Link } from "react-router";

export default function NotFoundRoute() {
  return (
    <article className="narrow-page">
      <h1 className="display">No page at this address</h1>
      <p>Check the address, or go back to the list of pages.</p>
      <p>
        <Link to="/">Back to all pages</Link>
      </p>
    </article>
  );
}
