import type { ReactNode } from "react";
import { Link } from "react-router";
import type { CatalogueEntry } from "../../catalogue/catalogue";
import { StatusBadge } from "../StatusBadge";
import { TeachingNotice } from "../TeachingNotice";
import "./algorithm.css";

// Header of an algorithm page. It is pre-rendered, so it uses no browser API.
// The teaching-only notice is always rendered here: it has no close control and
// no prop that hides it (PAGE-08).
export function AlgorithmHeader({
  entry,
  subtitle,
}: {
  entry: CatalogueEntry;
  subtitle?: string;
}) {
  return (
    <header className="algorithm-header">
      <p className="label-muted algorithm-header__crumb">
        <Link to="/">All pages</Link> / {entry.family}
      </p>
      <h1 className="display algorithm-header__title">{entry.name}</h1>
      {subtitle ? (
        <p className="algorithm-header__subtitle">{subtitle}</p>
      ) : null}
      <div className="algorithm-header__status">
        <StatusBadge
          status={entry.status}
          quantum={entry.quantum}
          asOf={entry.asOf}
        />
      </div>
      <TeachingNotice />
    </header>
  );
}

// The page frame shared by every algorithm page: 1200px maximum width and the
// page gutters.
export function AlgorithmBody({ children }: { children: ReactNode }) {
  return <div className="algorithm-body">{children}</div>;
}
