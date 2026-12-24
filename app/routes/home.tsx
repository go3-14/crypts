import { useState } from "react";
import { Link } from "react-router";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import {
  ENTRIES,
  filterByStatus,
  groupByFamily,
  summaryLine,
  type CatalogueEntry,
  type Status,
} from "../catalogue/catalogue";
import { Icon } from "../ui/Icon";
import { SiteLinks } from "../ui/SiteLinks";
import { StatusBadge } from "../ui/StatusBadge";
import { TeachingNotice } from "../ui/TeachingNotice";

export function meta() {
  return [{ title: "Crypts" }];
}

type Filter = "all" | Status;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "secure", label: "Secure" },
  { value: "legacy", label: "Legacy" },
  { value: "broken", label: "Broken" },
  { value: "topic", label: "Topic" },
];

function CatalogueRow({ entry }: { entry: CatalogueEntry }) {
  const href = `/ciphers/${entry.slug}`;
  return (
    <li
      className={entry.available ? "row row--open" : "row"}
      data-testid="catalogue-row"
    >
      <div className="row__name">
        {entry.available ? (
          <Link to={href} className="row__link">
            {entry.name}
          </Link>
        ) : (
          <span>{entry.name}</span>
        )}
      </div>
      <div className="row__status">
        <StatusBadge status={entry.status} quantum={entry.quantum} />
      </div>
      <div className="row__avail">
        {entry.available ? (
          <Link to={href}>Open</Link>
        ) : (
          <span className="availability availability--planned">
            <Icon name="more_horiz" size={16} />
            <span>Planned</span>
          </span>
        )}
      </div>
    </li>
  );
}

export default function HomeRoute() {
  // Filter state is local to this page and is never written to the URL.
  const [filter, setFilter] = useState<Filter>("all");
  const visible = filterByStatus(ENTRIES, filter);
  const groups = groupByFamily(visible);
  const summary =
    filter === "all"
      ? summaryLine()
      : `${visible.length} of ${ENTRIES.length} pages shown`;

  function handleFilterChange(values: Filter[]) {
    const next = values[0];
    if (next === undefined) return;
    setFilter(next);
  }

  return (
    <div className="home">
      <h1 className="display">Cryptography, step by step</h1>
      <p className="home-lead">
        Each page covers one algorithm: what it is, how it works, what it leaks,
        and how it breaks.
      </p>

      <div className="home-summary">
        <p className="home-summary__line label-muted">{summary}</p>
        <div className="home-summary__actions">
          <Link to="/ciphers/vigenere" className="button button--primary">
            Open Vigenère
          </Link>
          <SiteLinks variant="home" />
        </div>
      </div>

      <ToggleGroup
        aria-label="Security status"
        className="filter-group"
        value={[filter]}
        onValueChange={handleFilterChange}
      >
        {FILTERS.map((option) => (
          <Toggle
            key={option.value}
            value={option.value}
            className="filter-group__item"
          >
            {option.label}
          </Toggle>
        ))}
      </ToggleGroup>

      <div className="families">
        {groups.map(({ family, entries }) => (
          <section className="family" key={family}>
            <div className="family__head">
              <h2 className="heading">{family}</h2>
              <p className="label-muted">
                {entries.length === 1 ? "1 page" : `${entries.length} pages`}
              </p>
            </div>
            <ul className="family__rows">
              {entries.map((entry) => (
                <CatalogueRow key={entry.slug} entry={entry} />
              ))}
            </ul>
          </section>
        ))}
      </div>

      <footer className="home-footer">
        <TeachingNotice />
        <p className="label-muted">
          No accounts, no analytics, no third-party requests. Inputs never leave
          this browser.
        </p>
      </footer>
    </div>
  );
}
