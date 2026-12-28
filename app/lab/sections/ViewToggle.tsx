import { ToggleGroup } from "@base-ui/react/toggle-group";
import { Toggle } from "@base-ui/react/toggle";
import "./views.css";

export type ViewOption<T extends string> = { value: T; label: string };

// A single-choice group for the lab views. The section keeps the choice (its view prop, or its own state
// when no prop is given). Clicking the chosen option again keeps it, so one option is always shown.
export function ViewToggle<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly ViewOption<T>[];
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      className="lab-view-toggle"
      value={[value]}
      onValueChange={(next: string[]) => {
        const picked = options.find((option) => option.value === next[0]);
        if (picked !== undefined) {
          onChange(picked.value);
        }
      }}
    >
      {options.map((option) => (
        <Toggle
          key={option.value}
          value={option.value}
          className="lab-view-toggle__item"
        >
          {option.label}
        </Toggle>
      ))}
    </ToggleGroup>
  );
}
