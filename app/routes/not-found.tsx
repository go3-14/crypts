import { Link } from "react-router";

export default function NotFoundRoute() {
  return (
    <main>
      <h1>No page at this address</h1>
      <Link to="/">Back to all pages</Link>
    </main>
  );
}
