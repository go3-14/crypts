// The comparison block of the substitution results (plan 03-27, UI-SPEC "Your key and the search result"). It
// shows the copy that keyComparison() chose for the finished run. It is drawn only with the input source in
// Encrypt mode, by ResultsPanel, and it is absent while the search runs or after it stops.
import type { KeyComparison } from "../comparison";

export interface KeyComparisonProps {
  readonly comparison: KeyComparison;
}

export function KeyComparisonBlock({ comparison }: KeyComparisonProps) {
  return (
    <section
      className="search-results__comparison"
      data-kind={comparison.kind}
      aria-label={comparison.heading}
    >
      <h3 className="leak-part__heading">{comparison.heading}</h3>
      {comparison.lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </section>
  );
}
