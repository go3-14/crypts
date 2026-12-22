import { Link } from "react-router";
import type { CatalogueEntry } from "../../catalogue/types";
import { Icon } from "../Icon";
import { StatusBadge } from "../StatusBadge";

export function PlannedPage({ entry }: { entry: CatalogueEntry }) {
  return (
    <article className="narrow-page">
      <h1 className="display">{entry.name}</h1>
      <p className="label-muted">{entry.family}</p>
      <div className="planned-page__badges">
        <StatusBadge
          status={entry.status}
          quantum={entry.quantum}
          asOf={entry.asOf}
        />
        <span className="availability availability--planned">
          <Icon name="more_horiz" size={16} />
          <span>Planned</span>
        </span>
      </div>
      <p>
        This page is planned and not built yet. It will follow the same four
        sections: Overview, How it works, What it leaks, How it breaks.
      </p>
      <p>
        <Link to="/">Back to all pages</Link>
      </p>
    </article>
  );
}
