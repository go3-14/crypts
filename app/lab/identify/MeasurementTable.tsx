import type { ReactNode } from "react";
import type { LabViewLink } from "../viewLinks";
import type { Measurements } from "./statistics";
import { MEASURES_IN_ORDER, textValue } from "./measureInfo";
import { NEEDS_LETTERS_COPY } from "../sections/viewStats";

// A link to a lab view. It sets the view in the lab's page state and scrolls to the section (the page does that),
// and writes no fragment, so a copied link to the section opens the default view.
export function ViewLink({
  link,
  onOpen,
  children,
}: {
  link: LabViewLink;
  onOpen: (link: LabViewLink) => void;
  children: ReactNode;
}) {
  return (
    <a
      className="ident-view-link"
      href={`#${link.section}`}
      onClick={(event) => {
        event.preventDefault();
        onOpen(link);
      }}
    >
      {children}
    </a>
  );
}

// The nine measurements of the text, always shown before the ranking (UI-SPEC section 7). Each row names its lab view,
// and the link sets that view.
export function MeasurementTable({
  measurements,
  peakPeriod,
  onOpenView,
}: {
  measurements: Measurements;
  peakPeriod: number | null;
  onOpenView: (link: LabViewLink) => void;
}) {
  return (
    <table className="leak-table ident-table">
      <caption className="ident-caption">
        All nine measurements are used by the ranking and named in the reasons.
        Each one has a view in an existing lab section, and each reason links to
        that view. The card sentences use these plain names, for example:
        "Neighbouring pair score is {"{value}"}, close to the typical{" "}
        {"{family}"} value."
      </caption>
      <thead>
        <tr>
          <th scope="col">Measurement</th>
          <th scope="col">Your text</th>
          <th scope="col">What it measures</th>
          <th scope="col">Lab view</th>
        </tr>
      </thead>
      <tbody>
        {MEASURES_IN_ORDER.map((info) => {
          const value = measurements[info.stat];
          return (
            <tr key={info.stat}>
              <th scope="row" data-label="Measurement">
                {info.name}
              </th>
              <td data-label="Your text">
                {value === null
                  ? NEEDS_LETTERS_COPY
                  : textValue(info, value, peakPeriod)}
              </td>
              <td data-label="What it measures">{info.measures}</td>
              <td data-label="Lab view">
                <ViewLink link={info.view} onOpen={onOpenView}>
                  {info.viewName}
                </ViewLink>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
