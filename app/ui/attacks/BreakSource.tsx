// The shared break source toggle, with the ciphertext it selects for the monoalphabetic pages. The learner picks which ciphertext the break
// works on: the page's practice ciphertext, or the ciphertext from their own input. The component holds no
// page logic and no cipher wording. The page owns the state and resets its break when the value changes.
import { useId } from "react";
import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import "./attacks.css";

export type BreakSourceValue = "practice" | "input";

const LABEL = "Break this ciphertext";
const TEXT_LABEL = "Ciphertext to break";

const OPTIONS: readonly { value: BreakSourceValue; label: string }[] = [
  { value: "practice", label: "Practice ciphertext" },
  { value: "input", label: "Ciphertext from the input" },
];

type Props = {
  // The source the break uses now.
  value: BreakSourceValue;
  // The ciphertext the break works on, shown so the learner can see it. Null when there is none.
  text: string | null;
  // Called with the new source. Pressing the selected option again does nothing.
  onChange: (value: BreakSourceValue) => void;
};

export function BreakSource({ value, text, onChange }: Props) {
  const id = useId();
  const handleChange = (values: readonly unknown[]) => {
    const next = values[0];
    if (next === "practice" || next === "input") onChange(next);
  };

  return (
    <div className="break-source">
      <p id={`${id}-label`} className="field-label">
        {LABEL}
      </p>
      <ToggleGroup
        aria-labelledby={`${id}-label`}
        className="filter-group break-source__options"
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
      {text === null || text === "" ? null : (
        <>
          <p id={`${id}-text`} className="field-label">
            {TEXT_LABEL}
          </p>
          {/* The box scrolls, so it takes keyboard focus. */}
          <section
            aria-labelledby={`${id}-text`}
            className="break-source__text mono role-cipher-text"
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll box needs a tab stop
            tabIndex={0}
          >
            {text}
          </section>
        </>
      )}
    </div>
  );
}
