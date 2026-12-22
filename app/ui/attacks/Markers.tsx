// Shape markers for the data roles used by the attack results. Recovered values carry the star,
// intermediate values carry the hollow square, so the role never relies on colour alone.
// Decorative: the text beside each marker says the same thing.

export type RoleMarkerKind = "star" | "hollow-square";

export function RoleMarker({ kind }: { kind: RoleMarkerKind }) {
  if (kind === "star") {
    return (
      <svg
        className="attack-marker"
        viewBox="0 0 12 12"
        aria-hidden="true"
        focusable="false"
      >
        <polygon
          points="6,0.5 7.6,4.1 11.5,4.4 8.5,6.9 9.4,10.8 6,8.8 2.6,10.8 3.5,6.9 0.5,4.4 4.4,4.1"
          fill="currentColor"
        />
      </svg>
    );
  }
  return (
    <svg
      className="attack-marker"
      viewBox="0 0 12 12"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        x="1.5"
        y="1.5"
        width="9"
        height="9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}
