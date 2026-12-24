// The shared break source toggle for the monoalphabetic pages. The learner picks which ciphertext the break
// works on: the page's practice ciphertext, or the ciphertext from their own input. The component holds no
// page logic and no cipher wording. The page owns the state and resets its break when the value changes.
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import "./attacks.css";

export type BreakSourceValue = "practice" | "input";

const LABEL = "Break this ciphertext";

const OPTIONS: readonly { value: BreakSourceValue; label: string }[] = [
  { value: "practice", label: "Practice ciphertext" },
  { value: "input", label: "Ciphertext from the input" },
];

type Props = {
  // The source the break uses now.
  value: BreakSourceValue;
  // Called with the new source. Pressing the selected option again does nothing.
  onChange: (value: BreakSourceValue) => void;
};

export function BreakSource({ value, onChange }: Props) {
  const handleChange = (values: readonly unknown[]) => {
    const next = values[0];
    if (next === "practice" || next === "input") onChange(next);
  };

  return (
    <ToggleGroup
      aria-label={LABEL}
      className="filter-group break-source"
      value={[value]}
      onValueChange={handleChange}
    >
      {OPTIONS.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className="filter-group__item"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
