import { NavLink } from "react-router";

// The two links to the attack index and the text analysis lab. The header (desktop row and phone row)
// and the home page use this one component, so every place names the same two pages by the same paths.
// The labels differ by place, as the UI-SPEC copy says: the header is short, the home page is longer.
// Paths are same-origin only, so the links never leave the site.
export const ATTACKS_PATH = "/attacks";
export const LAB_PATH = "/lab";

const LABELS = {
  header: { attacks: "Attacks", lab: "Lab" },
  home: { attacks: "Attack index", lab: "Text analysis lab" },
} as const;

export type SiteLinksVariant = keyof typeof LABELS;

// The list only. The caller decides the landmark, so the header can name its navigation and the
// home page need not add one.
export function SiteLinks({ variant }: { variant: SiteLinksVariant }) {
  const labels = LABELS[variant];
  return (
    <ul className={`site-links site-links--${variant}`}>
      <li>
        <NavLink to={ATTACKS_PATH} className="site-links__link">
          {labels.attacks}
        </NavLink>
      </li>
      <li>
        <NavLink to={LAB_PATH} className="site-links__link">
          {labels.lab}
        </NavLink>
      </li>
    </ul>
  );
}
