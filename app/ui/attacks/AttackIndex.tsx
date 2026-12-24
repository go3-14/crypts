// The attack index at /attacks (SITE-03). The entries come from the attack maps of the open pages, through
// the same word helpers the pages use, so a line here never reads stronger than its row on the page.
// The entries are pre-rendered; only the filters need the page to be interactive, and they wait for
// hydration (HydrationGate), as the other controls do.
import { useRef, useState, useId, type RefObject } from "react";
import { Link } from "react-router";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { ENTRIES } from "../../catalogue/catalogue";
import { HydrationGate } from "../HydrationGate";
import { causeText, feasibilityText, indexAnchor } from "./AttackMap";
import "./attacks.css";
import "./attack-index.css";
import {
  algorithmCount,
  attackIndexFrom,
  filterTechniques,
  type AffectedRow,
  type AttackMapModule,
  type CauseFilter,
  type FeasibilityFilter,
  type TechniqueEntry,
} from "../../attacks/techniques";
import type { DemoKind } from "../../attacks/types";

// Every algorithm folder's attack map, read at build time. A new page's map adds its entries here without an
// edit to this file (UI spec, Open Item 12).
const ATTACK_MAP_MODULES = import.meta.glob<AttackMapModule>(
  "../../algorithms/*/attack-map.ts",
  { eager: true },
);

const INDEX = attackIndexFrom(ATTACK_MAP_MODULES, ENTRIES);

const CAUSE_OPTIONS: readonly { value: CauseFilter; label: string }[] = [
  { value: "all", label: "All causes" },
  { value: "algorithm", label: "Algorithm" },
  { value: "parameters", label: "Parameters" },
  { value: "misuse", label: "Misuse" },
  { value: "implementation", label: "Implementation" },
];

const FEASIBILITY_OPTIONS: readonly {
  value: FeasibilityFilter;
  label: string;
}[] = [
  { value: "all", label: "All" },
  { value: "practical", label: "Practical" },
  { value: "toy-only", label: "Toy parameters only" },
  { value: "misuse-only", label: "Misuse only" },
];

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

// A sentence ends with one full stop. A word line that already ends with one keeps it alone.
function sentence(text: string): string {
  return text.endsWith(".") ? text : `${text}.`;
}

// How the page shows the attack. The page's own demo words say where on the page the demo sits ("Live, below"),
// which means nothing here, so the index uses the kind alone.
const DEMO_WORDS: Record<DemoKind, string> = {
  "live-above": "Live demo",
  "live-below": "Live demo",
  "live-below-limited": "Live demo, small keys only",
  "simulated-below": "Simulated demo",
  "text-only": "Explained in text",
};

// The words of one affected row, after the algorithm name: "cause. feasibility. demo."
function rowWords(row: AffectedRow["row"]): string {
  return `${sentence(causeText(row))} ${sentence(feasibilityText(row))} ${sentence(DEMO_WORDS[row.demo])}`;
}

function AffectedRows({ rows }: { rows: readonly AffectedRow[] }) {
  return (
    <ul className="attack-index__rows">
      {rows.map(({ slug, algorithm, row }) => (
        <li key={`${slug}-${row.id}`} className="attack-index__row">
          <Link
            to={`/ciphers/${slug}#${indexAnchor(row)}`}
            className="attack-index__link"
          >
            {algorithm}
          </Link>
          {/* Each page's own reason. One reason for the whole entry would be wrong for the other pages: the
              key has 26 values on the Caesar page and 312 on the affine page. */}
          <p className="attack-index__exploits">{sentence(row.exploits)}</p>
          <p className="attack-index__words label-muted">{rowWords(row)}</p>
        </li>
      ))}
    </ul>
  );
}

function Entries({
  techniques,
  headingLevel,
}: {
  techniques: readonly TechniqueEntry[];
  headingLevel: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="attack-index__list">
      {techniques.map((technique) => (
        <li key={technique.id} className="attack-index__entry">
          <div className="attack-index__head">
            <Heading className="attack-index__name">{technique.name}</Heading>
            <p className="label-muted">
              {plural(algorithmCount(technique), "algorithm", "algorithms")}
            </p>
          </div>
          <AffectedRows rows={technique.rows} />
        </li>
      ))}
    </ul>
  );
}

// One filter: a labelled toggle group with one value. Pressing the selected option again does nothing, as
// the break source does; "All" is the way back. The first option takes a ref so Clear filters can move focus.
function FilterGroup<T extends string>({
  label,
  options,
  value,
  onChange,
  firstRef,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  firstRef?: RefObject<HTMLButtonElement | null>;
}) {
  const id = useId();
  // The group may report the current value with the new one, so the new option is the one that differs.
  const handleChange = (values: readonly unknown[]) => {
    const next = options.find(
      (option) => option.value !== value && values.includes(option.value),
    );
    if (next !== undefined) onChange(next.value);
  };
  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      className="attack-index__filter"
    >
      <p id={`${id}-label`} className="attack-index__filter-label">
        {label}
      </p>
      <ToggleGroup
        aria-labelledby={`${id}-label`}
        className="attack-toggle"
        multiple={false}
        value={[value]}
        onValueChange={handleChange}
      >
        {options.map((option, index) => (
          <Toggle
            key={option.value}
            value={option.value}
            className="attack-toggle__item"
            ref={index === 0 ? firstRef : undefined}
          >
            {option.label}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function AttackIndex() {
  const [cause, setCause] = useState<CauseFilter>("all");
  const [feasibility, setFeasibility] = useState<FeasibilityFilter>("all");
  const causeFirst = useRef<HTMLButtonElement | null>(null);
  const headingId = useId();

  const filtersActive = cause !== "all" || feasibility !== "all";
  const mainShown = filterTechniques(INDEX.main, cause, feasibility);
  // The cause filter applies to the separate list, the feasibility filter does not (C52).
  const noneShown = filterTechniques(INDEX.noPractical, cause, "all");
  const shownCount = mainShown.length + noneShown.length;
  const total = INDEX.techniqueCount;

  const clearFilters = () => {
    setCause("all");
    setFeasibility("all");
    // The Clear filters button is removed by this change, so focus moves to the first filter.
    causeFirst.current?.focus();
  };

  return (
    <div className="attack-index">
      <header className="attack-index__header">
        <h1 className="display">Attacks</h1>
        <p className="attack-index__lead">
          One entry for each attack technique, with every page that uses it. The
          index is built from the attack maps of the pages that exist. More
          entries appear as pages are added.
        </p>
        <p className="label-muted">
          {`${plural(total, "technique", "techniques")} on ${plural(INDEX.pageCount, "page", "pages")}. More appear as pages are added.`}
        </p>
      </header>

      <HydrationGate>
        <div className="attack-index__filters">
          <FilterGroup
            label="Cause"
            options={CAUSE_OPTIONS}
            value={cause}
            onChange={setCause}
            firstRef={causeFirst}
          />
          <FilterGroup
            label="Feasibility"
            options={FEASIBILITY_OPTIONS}
            value={feasibility}
            onChange={setFeasibility}
          />
        </div>
      </HydrationGate>

      <output aria-live="polite" className="label-muted">
        {filtersActive
          ? `${shownCount} of ${plural(total, "technique", "techniques")} shown.`
          : `${plural(total, "technique", "techniques")} shown.`}
      </output>

      <section aria-label="Attack techniques" className="attack-index__main">
        {mainShown.length > 0 ? (
          <Entries techniques={mainShown} headingLevel={2} />
        ) : filtersActive ? (
          <div className="attack-index__empty">
            <h2 className="attack-index__section-heading">
              No attacks match these filters
            </h2>
            <p>Clear a filter to see more attacks.</p>
            <button
              type="button"
              className="attack-btn attack-btn--secondary"
              onClick={clearFilters}
            >
              Clear filters
            </button>
          </div>
        ) : null}
      </section>

      <section aria-labelledby={headingId} className="attack-index__none">
        <h2 id={headingId} className="attack-index__section-heading">
          No practical attack known
        </h2>
        <p className="attack-index__exploits">
          These attacks are listed here, separately, so the index never suggests
          a break where none is known. Full AES is not broken: no practical
          attack on the full cipher is known.
        </p>
        {noneShown.length > 0 ? (
          <Entries techniques={noneShown} headingLevel={3} />
        ) : null}
      </section>

      <p className="label-muted attack-index__footer">
        Built from the attack maps of the pages that exist. Each row records its
        cause and feasibility separately.
      </p>
    </div>
  );
}
